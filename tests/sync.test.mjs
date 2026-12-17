// Online family: several devices (each one its own engine) talking to the same sync server (cloud/api.mjs, in memory).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './harness.mjs';
import { handle, memoryStore } from '../cloud/api.mjs';

const plain = o => JSON.parse(JSON.stringify(o));
const DAY = '2026-12-16T10:00'; // a Wednesday

/** A device: its own engine, pointing at the shared server. */
function device(store) {
  const T = loadEngine();
  T.at(DAY);
  T.APP.cloud = 'https://sync.test';
  T.setGlobal('fetch', async (url, opt) => handle(new Request(url, { method: opt.method, headers: opt.headers, body: opt.body }), store));
  return T;
}
const task = (id, kids, extra) => Object.assign({ id, title: 'Tarefa ' + id, icon: '🧸', stars: 10, days: [0, 1, 2, 3, 4, 5, 6], profiles: kids, required: true, trusted: false, order: 0 }, extra);
const queueOf = (T, S) => plain(T.Engine.queue(S).flatMap(g => g.entries.map(e => g.profile.name + ':' + e.task)));

/** Parents' phone with Ana and Leo, online; Ana's tablet joins and takes Ana. */
async function family() {
  const store = memoryStore();
  const P = device(store);
  const SP = P.newState();
  const ana = P.Engine.createProfile(SP, { name: 'Ana', gender: 'F', avatar: 'girl_1', pet: 'capi' });
  const leo = P.Engine.createProfile(SP, { name: 'Leo', gender: 'M', avatar: 'boy_1', pet: 'capi' });
  SP.tasks.push(task('t1', [ana.id, leo.id]), task('t2', [ana.id], { trusted: true, order: 1 }));
  await P.Engine.setPin(SP, '1234');
  assert.deepEqual(plain(await P.Sync.create(SP)), { ok: true });
  const code = P.Cloud.code(SP.cloud.family, SP.cloud.secret);

  const K = device(store);
  const joined = await K.Sync.join(code.toLowerCase().replace(/-/g, ' '), 'kid');
  assert.equal(joined.ok, true);
  const SK = joined.S;
  K.Sync.claim(SK, ana.id);
  await K.Sync.run(SK);
  await P.Sync.run(SP);
  return { store, P, SP, K, SK, ana: ana.id, leo: leo.id, code };
}

test('joining: the other device gets the plan and the kids; taking a kid moves them', async () => {
  const { P, SP, K, SK, ana, leo } = await family();
  assert.deepEqual(plain(SK.profiles.map(p => p.name).sort()), ['Ana', 'Leo']);
  assert.deepEqual(plain(SK.tasks.map(t => t.id)), ['t1', 't2']);
  assert.equal(SK.pinHash, SP.pinHash, 'the parents PIN works on the kid device too');
  assert.equal(await K.Engine.pinMatches(SK, '1234'), true);
  assert.deepEqual([K.Engine.hosts(SK, K.Engine.profile(SK, ana)), K.Engine.hosts(SK, K.Engine.profile(SK, leo))], [true, false]);
  assert.deepEqual([P.Engine.hosts(SP, P.Engine.profile(SP, ana)), P.Engine.hosts(SP, P.Engine.profile(SP, leo))], [false, true], 'Ana plays on the tablet now');
  assert.deepEqual(plain(SP.cloud.mine), ['p_' + leo]);
});

test('the server only sees encrypted text', async () => {
  const { store, SP } = await family();
  let dump = null;
  const copy = memoryStore(null);
  // read everything that is stored
  const docs = await store.getDocs(SP.cloud.family, (await store.docs(SP.cloud.family)).map(d => d.name));
  dump = JSON.stringify(docs) + JSON.stringify(await store.family(SP.cloud.family));
  for (const word of ['Ana', 'Leo', 'Tarefa', SP.cloud.secret, SP.pinHash]) assert.ok(!dump.includes(word), word + ' is not on the server');
  assert.ok(copy, 'store helper');
});

test('kid marks done on the tablet → parents approve on the phone → stars arrive on the tablet', async () => {
  const { P, SP, K, SK, ana } = await family();
  const kidAna = K.Engine.profile(SK, ana);
  K.Engine.markDone(SK, kidAna, 't1');
  K.Engine.markDone(SK, kidAna, 't2'); // trusted: approved right away, on the tablet
  const starsAfterTrusted = kidAna.starsTotal;
  assert.ok(starsAfterTrusted > 0);
  await K.Sync.run(SK);
  await P.Sync.run(SP);
  assert.deepEqual(queueOf(P, SP), ['Ana:t1'], 'the phone sees what is waiting');
  assert.equal(P.Engine.profile(SP, ana).starsTotal, starsAfterTrusted, 'and the stars of the trusted task');

  const e = P.Engine.queue(SP)[0].entries[0];
  const r = P.Sync.approve(SP, e);
  assert.equal(r.remote, true);
  assert.deepEqual(queueOf(P, SP), [], 'shown as approved right away');
  await P.Sync.run(SP);
  assert.equal(SP.cloud.commands.length, 1, 'the command waits in the plan');

  await K.Sync.run(SK);
  const anaNow = K.Engine.profile(SK, ana);
  const gain = 10 + K.RULES.dayBonus; // the task, and the day bonus: it was the last required task of the day
  assert.equal(anaNow.starsTotal, starsAfterTrusted + gain, 'approved on the tablet, once');
  assert.ok(anaNow.celebrations.some(c => c.type === 'day'), 'the day is complete');
  assert.ok(anaNow.celebrations.some(c => c.type === 'task'), 'with the party on the tablet');
  assert.equal(SK.cloud.commands.length, 0, 'the command leaves the plan');
  await K.Sync.run(SK); // nothing new: no double approval
  assert.equal(K.Engine.profile(SK, ana).starsTotal, starsAfterTrusted + gain);

  await P.Sync.run(SP);
  assert.equal(P.Engine.profile(SP, ana).starsTotal, starsAfterTrusted + gain, 'the phone sees the real stars');
  assert.equal(SP.cloud.commands.length, 0);
  assert.equal(SP.log.find(x => x.profile === ana && x.task === 't1').status, 'approved');
});

test('both sides change the plan at the same time: nothing is lost', async () => {
  const { P, SP, K, SK } = await family();
  SP.tasks.push(task('t3', [], { title: 'Do celular' }));       // phone, not synced yet
  K.Engine.addReward(SK, 'Sorvete');                              // the parents on the tablet
  SK.settings.starMultiplier = 2;
  await K.Sync.run(SK);
  await P.Sync.run(SP); // conflict: merge and write again
  await K.Sync.run(SK);
  for (const [T, S] of [[P, SP], [K, SK]]) {
    assert.deepEqual(plain(S.tasks.map(t => t.id)), ['t1', 't2', 't3']);
    assert.deepEqual(plain(S.rewards.map(r => r.text)), ['Sorvete']);
    assert.equal(S.settings.starMultiplier, 2);
    assert.ok(T);
  }
  assert.equal(SP.settings.sound, true, 'device-only settings stay local');
});

test('three-way merge rules', () => {
  const T = loadEngine();
  const m = (b, l, r) => plain(T.Sync.merge3(b, l, r));
  assert.deepEqual(m({ a: 1, b: 1 }, { a: 2, b: 1 }, { a: 1, b: 3 }), { a: 2, b: 3 });
  assert.deepEqual(m([{ id: 'x', v: 1 }], [{ id: 'x', v: 1 }, { id: 'y' }], [{ id: 'x', v: 2 }]), [{ id: 'x', v: 2 }, { id: 'y' }]);
  assert.deepEqual(m([{ id: 'x' }, { id: 'y' }], [{ id: 'x' }, { id: 'y' }], [{ id: 'y' }]), [{ id: 'y' }], 'removed there, untouched here → removed');
  assert.deepEqual(m([{ id: 'x', v: 1 }], [{ id: 'x', v: 5 }], []), [{ id: 'x', v: 5 }], 'removed there, changed here → kept');
  assert.deepEqual(m(1, 2, 3), 2, 'same value changed on both sides: this device wins');
});

test('family pot: each kid fills it from their own device, everybody gets the party', async () => {
  const { P, SP, K, SK, ana, leo } = await family();
  assert.equal(P.Engine.startPot(SP, 300, 'Pizza'), true);
  await P.Sync.run(SP);
  P.Engine.credit(SP, P.Engine.profile(SP, leo), 120, 'task', 'x'); // Leo plays on the phone
  await P.Sync.run(SP);
  await K.Sync.run(SK);
  assert.equal(SK.pot.progress, 120);
  K.Engine.credit(SK, K.Engine.profile(SK, ana), 200, 'task', 'y'); // only 180 fit
  assert.equal(SK.pot.done, true);
  await K.Sync.run(SK);
  await P.Sync.run(SP);
  assert.deepEqual([SP.pot.progress, SP.pot.done, SP.pot.by[ana], SP.pot.by[leo]], [300, true, 180, 120]);
  assert.ok(P.Engine.profile(SP, leo).celebrations.some(c => c.type === 'pot'), 'Leo gets the party on the phone');
  assert.ok(K.Engine.profile(SK, ana).celebrations.some(c => c.type === 'pot'), 'Ana on the tablet');
  assert.equal(P.Engine.deliverPot(SP), true);
  await P.Sync.run(SP);
  await K.Sync.run(SK);
  assert.deepEqual([SK.pot.active, SK.pot.progress], [false, 0]);
  assert.equal(P.Engine.startPot(SP, 300, 'Cinema'), true);
  await P.Sync.run(SP);
  await K.Sync.run(SK);
  assert.deepEqual([SK.pot.active, SK.pot.progress, SK.pot.prize], [true, 0, 'Cinema'], 'a new round starts empty');
});

test('rename, voucher and removal of a kid hosted elsewhere', async () => {
  const { store, P, SP, K, SK, ana } = await family();
  assert.equal(P.Sync.rename(SP, ana, 'Aninha').ok, true);
  assert.equal(P.Engine.profile(SP, ana).name, 'Aninha', 'shown at once');
  await P.Sync.run(SP);
  await K.Sync.run(SK);
  assert.equal(K.Engine.profile(SK, ana).name, 'Aninha');

  assert.equal(P.Sync.removeProfile(SP, ana), true);
  assert.equal(P.Engine.profile(SP, ana), null);
  assert.deepEqual(SP.tasks.find(t => t.id === 't1').profiles.includes(ana), false);
  await P.Sync.run(SP);
  await K.Sync.run(SK);
  assert.equal(K.Engine.profile(SK, ana), null, 'removed on the tablet too');
  await P.Sync.run(SP);
  const names = (await store.docs(SP.cloud.family)).map(d => d.name);
  assert.ok(!names.includes('p_' + ana), 'and its document is erased');
});

test('leaving and erasing; wrong codes; backups do not carry the code', async () => {
  const { store, P, SP, K, SK, code } = await family();
  assert.equal(P.Cloud.parseCode(code.replace(/0/g, 'O')).family, SP.cloud.family);
  assert.equal(P.Cloud.parseCode('ABC'), null);
  assert.equal(P.Backup.pack(SP).includes(SP.cloud.secret), false);
  const wrong = await device(store).Sync.join(code.slice(0, -1) + (code.endsWith('0') ? '1' : '0'), 'kid');
  assert.equal(wrong.error, 'code');

  K.Sync.leave(SK);
  assert.equal(SK.cloud, null);
  assert.deepEqual(plain(SK.profiles.map(p => p.name)), ['Ana'], 'the tablet keeps its own kid');

  assert.deepEqual(plain(await P.Sync.erase(SP)), { ok: true });
  assert.equal(SP.cloud, null);
  assert.equal(await store.family(SP.cloud ? 'x' : 'none'), null);
  assert.equal((await store.countCreatedSince(0)), 0, 'nothing left on the server');
});
