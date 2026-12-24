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
  // read everything that is stored
  const docs = await store.getDocs(SP.cloud.family, (await store.docs(SP.cloud.family)).map(d => d.name));
  const dump = JSON.stringify(docs) + JSON.stringify(await store.family(SP.cloud.family));
  // the names are looked for between quotes, as they would be in open data: encrypted text has no quotes, but 3 letters in a row come up in it by chance
  const names = /"(Ana|Leo)\\*"/;
  assert.match(JSON.stringify({ data: JSON.stringify({ name: 'Ana' }) }), names, 'open data would be caught');
  assert.doesNotMatch(dump, names, 'no names on the server');
  for (const word of ['Tarefa', SP.cloud.secret, SP.pinHash]) assert.ok(!dump.includes(word), word + ' is not on the server');
});

test('kid marks done on the tablet → parents approve on the phone → stars arrive on the tablet', async () => {
  const { P, SP, K, SK, ana } = await family();
  const kidAna = K.Engine.profile(SK, ana);
  assert.equal(K.Sync.waiting(SK), false);
  K.Engine.markDone(SK, kidAna, 't1');
  assert.equal(K.Sync.waiting(SK), true, 'the tablet looks for the answer more often');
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
  assert.equal(P.Sync.waiting(SP), true, 'and the phone waits for the stars');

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
  assert.deepEqual([K.Sync.waiting(SK), P.Sync.waiting(SP)], [false, false]);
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

test('RN-21: a long name waits for the kid’s device to have the app that takes it', async () => {
  const { P, SP, K, SK, ana } = await family();
  // the tablet still on 1.9.0: up to 12 letters, and its documents do not say the version
  const { profileDoc } = K.Sync, nameMax = K.RULES.nameMax;
  K.RULES.nameMax = 12;
  K.Sync.profileDoc = (S, X) => { const d = profileDoc.call(K.Sync, S, X); delete d.build; return d; };
  K.Engine.earnCoins(K.Engine.profile(SK, ana), 1);
  await K.Sync.run(SK);
  await P.Sync.run(SP);
  const long = P.Sync.rename(SP, ana, 'Maria Eduarda');
  assert.deepEqual([long.ok, long.code, SP.cloud.commands.length], [false, 'old', 0], 'it would be refused there, without a word');
  assert.equal(P.Engine.profile(SP, ana).name, 'Ana');
  assert.equal(P.Sync.rename(SP, ana, 'Aninha').ok, true, 'a short one goes');
  await P.Sync.run(SP);
  await K.Sync.run(SK);
  await P.Sync.run(SP);
  // the tablet updates: its document says it at the next sync
  K.RULES.nameMax = nameMax;
  K.Sync.profileDoc = profileDoc;
  await K.Sync.run(SK);
  await P.Sync.run(SP);
  assert.equal(P.Sync.rename(SP, ana, 'Maria Eduarda').ok, true);
  await P.Sync.run(SP);
  await K.Sync.run(SK);
  assert.equal(K.Engine.profile(SK, ana).name, 'Maria Eduarda');
  await P.Sync.run(SP);
  assert.equal(P.Engine.profile(SP, ana).name, 'Maria Eduarda');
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

/* ---------- a device that already has kids enters the family (core/bring.js) ---------- */
/** Bia's tablet: her account was created there first, with its own PIN, tasks, stars, coins, pets and items. */
async function alone(store, name = 'Bia') {
  const K = device(store);
  const S = K.newState();
  const kid = K.Engine.createProfile(S, { name, gender: 'F', avatar: 'girl_2', pet: 'mingau' });
  await K.Engine.setPin(S, '9999');
  S.tasks.push(task('own1', [kid.id], { title: 'Regar as plantas', trusted: true }), task('own2', [kid.id], { title: ' tarefa T1 ', order: 1 }));
  S.rewards.push({ id: 'r9', text: 'Cinema', active: true });
  S.settings.sound = false;
  K.Engine.tick(S);
  K.Engine.markDone(S, kid, 'own1');
  Object.assign(kid, { coins: 90, streak: 4, bestStreak: 6, base: { date: '2026-12-15', streak: 4, shields: 1 } });
  kid.inventory = { bowtie: 1, carrot_treat: 2 }; kid.collected = { bowtie: true, carrot_treat: true };
  kid.pets.capi.friendship = 30;
  K.Engine.equip(kid, 'bowtie');
  K.Engine.recompute(kid);
  return { K, S, kid };
}

test('RF-PER-09: a kid created first enters the family as a new kid, with everything and with their tasks', async () => {
  const { store, P, SP, code } = await family();
  assert.equal(P.Engine.setFamilyName(SP, 'Família Silva'), 'Família Silva');
  await P.Sync.run(SP);
  const { K, S, kid } = await alone(store);
  const before = plain(S);
  const joined = await K.Sync.join(code, 'kid');
  assert.equal(joined.S.familyName, 'Família Silva');
  const as = K.Sync.guess(S, joined.S);
  assert.deepEqual(plain(as), { [kid.id]: 'new' });
  const r = await K.Sync.enter(S, code, 'kid', as);
  assert.equal(r.ok, true);
  assert.deepEqual(plain(S), before, 'the old state is not touched');
  const F = r.S, B = K.Engine.profile(F, kid.id);
  assert.deepEqual([B.name, B.starsTotal, B.coins, B.streak, B.shields, B.pets.capi.friendship, B.equipped.petNeck], ['Bia', kid.starsTotal, 90, 4, 1, 30, 'bowtie']);
  assert.deepEqual([F.familyName, F.settings.sound, F.pinHash === SP.pinHash, F.cloud.bringing], ['Família Silva', false, true, undefined]);
  assert.deepEqual(plain(F.profiles.map(p => [p.name, K.Engine.hosts(F, p)]).sort()), [['Ana', false], ['Bia', true], ['Leo', false]]);
  // the parents see her at once, with her tasks: the one with the same name is shared, the other was added
  await P.Sync.run(SP);
  const onPhone = P.Engine.profile(SP, kid.id);
  assert.deepEqual([onPhone.starsTotal, onPhone.coins, P.Engine.hosts(SP, onPhone)], [kid.starsTotal, 90, false]);
  assert.deepEqual(plain(SP.tasks.filter(t => t.profiles.includes(kid.id)).map(t => t.title)).sort(), ['Regar as plantas', 'Tarefa t1']);
  assert.deepEqual(plain(SP.rewards.map(x => x.text)), ['Cinema']);
  assert.equal(K.Engine.taskState(F, B, F.tasks.find(t => t.id === 'own1'), '2026-12-16').state, 'approved', 'what was done today is still done');
  // and she keeps playing: marks on the tablet, approved on the phone
  assert.ok(K.Engine.markDone(F, B, 't1'));
  await K.Sync.run(F);
  await P.Sync.run(SP);
  assert.deepEqual(queueOf(P, SP), ['Bia:t1']);
});

test('RF-PER-09: a kid the parents had already added becomes one with the kid of the tablet; trying again adds nothing twice', async () => {
  const { store, P, SP, leo, code } = await family();
  const old = P.Engine.profile(SP, leo);
  P.Engine.credit(SP, old, 40, 'task', 'x');
  Object.assign(old, { coins: 10, bestStreak: 9 });
  old.inventory.carrot_treat = 1; old.inventory.cap = 1;
  await P.Sync.run(SP);
  const { K, S, kid } = await alone(store, 'léo'); // the accent and the capitals are other: they are asked on the screen
  kid.name = 'leo';
  const as = K.Sync.guess(S, (await K.Sync.join(code, 'kid')).S);
  assert.deepEqual(plain(as), { [kid.id]: leo });
  // the internet falls after the kid was written and before the rest: nothing changes here
  const real = K.fetch;
  let puts = 0;
  K.setGlobal('fetch', (url, opt) => (/push$/.test(url) && ++puts > 1 ? Promise.reject(new Error('down')) : real(url, opt)));
  const run = K.Sync.run;
  K.Sync.run = async X => { const out = await run(X); return X.cloud.bringing ? { changed: true, offline: true } : out; };
  assert.deepEqual(plain(await K.Sync.enter(S, code, 'kid', as)), { error: 'offline' });
  K.Sync.run = run;
  K.setGlobal('fetch', real);
  const r = await K.Sync.enter(S, code, 'kid', as);
  assert.equal(r.ok, true);
  const L = K.Engine.profile(r.S, leo);
  assert.equal(K.Engine.profile(r.S, kid.id), null, 'one kid, with the id of the family');
  assert.deepEqual([L.starsTotal, L.coins, L.inventory.carrot_treat, L.inventory.cap, L.inventory.bowtie], [40 + kid.starsTotal, 100, 3, 1, 1]);
  assert.deepEqual([L.name, L.streak, L.bestStreak, L.avatar, L.activePet], ['Leo', 4, 9, 'girl_2', 'mingau']);
  assert.equal(r.S.credits.filter(c => c.profile === leo).length, 2, 'the history of both, once');
  await P.Sync.run(SP);
  assert.deepEqual([P.Engine.profile(SP, leo).starsTotal, P.Engine.hosts(SP, P.Engine.profile(SP, leo)), SP.profiles.length], [40 + kid.starsTotal, false, 2]);
});

test('RF-PER-09: someone writes the same kid at the same time: it starts again and loses nothing', async () => {
  const { store, P, SP, leo, code } = await family();
  const { K, S, kid } = await alone(store);
  const run = K.Sync.run;
  let once = true;
  K.Sync.run = async X => {
    if (X.cloud.bringing && once) { once = false; P.Engine.credit(SP, P.Engine.profile(SP, leo), 70, 'task', 'late'); await P.Sync.run(SP); }
    return run(X);
  };
  const r = await K.Sync.enter(S, code, 'kid', { [kid.id]: leo });
  assert.equal(r.ok, true);
  assert.equal(K.Engine.profile(r.S, leo).starsTotal, 70 + kid.starsTotal);
  await P.Sync.run(SP);
  assert.equal(P.Engine.profile(SP, leo).starsTotal, 70 + kid.starsTotal);
});

test('RF-PER-09: leaving and coming back is the same kid; the limits of the family are respected', async () => {
  const { store, P, SP, K, SK, ana, code } = await family();
  K.Sync.leave(SK);
  const A = K.Engine.profile(SK, ana);
  K.Engine.credit(SK, A, 30, 'task', 'z');
  A.coins += 5;
  const as = K.Sync.guess(SK, (await K.Sync.join(code, 'kid')).S);
  assert.deepEqual(plain(as), { [ana]: ana });
  const r = await K.Sync.enter(SK, code, 'kid', as);
  assert.equal(r.ok, true);
  assert.deepEqual([K.Engine.profile(r.S, ana).starsTotal, K.Engine.profile(r.S, ana).coins, r.S.profiles.length], [30, 55, 2], 'nothing is added twice');
  // 6 kids at most, and two kids cannot be the same one
  for (const name of ['Um', 'Dois', 'Tres', 'Quatro']) P.Engine.createProfile(SP, { name, gender: 'F', avatar: 'girl_1', pet: 'capi' });
  await P.Sync.run(SP);
  const other = await alone(store);
  assert.deepEqual(plain(await other.K.Sync.enter(other.S, code, 'kid', { [other.kid.id]: 'new' })), { error: 'full' });
  const twin = other.K.Engine.createProfile(other.S, { name: 'Lia', gender: 'F', avatar: 'girl_1', pet: 'capi' });
  assert.deepEqual(plain(await other.K.Sync.enter(other.S, code, 'kid', { [other.kid.id]: ana, [twin.id]: ana })), { error: 'twice' });
  assert.equal(other.S.cloud, null);
});

test('RF-PER-10: the name of the family reaches every device, and a device still on 1.6.0 neither erases it nor starts a loop', async () => {
  const { P, SP, K, SK } = await family();
  P.Engine.setFamilyName(SP, 'Família Silva');
  await P.Sync.run(SP);
  await K.Sync.run(SK);
  assert.equal(SK.familyName, 'Família Silva');
  // the tablet as it was in 1.6.0: its plan has no name
  const plan = K.Sync.plan, old = S => { const p = plan(S); delete p.familyName; return p; };
  K.Sync.plan = old;
  K.Engine.saveTask(SK, { title: 'Nova', stars: 5, days: [1], profiles: SK.profiles.map(p => p.id) });
  await K.Sync.run(SK);
  await P.Sync.run(SP);
  assert.deepEqual([SP.familyName, SP.tasks.length], ['Família Silva', 3], 'the change arrived and the name stayed');
  const version = SP.cloud.versions.plan;
  for (let i = 0; i < 3; i++) { await P.Sync.run(SP); await K.Sync.run(SK); }
  assert.equal(SP.cloud.versions.plan, version, 'nobody keeps writing');
  // the tablet updates: 1.6.0 kept no name, so it writes '' once; the phone answers with the name and they agree
  K.Sync.plan = plan;
  SK.familyName = '';
  for (let i = 0; i < 2; i++) { await K.Sync.run(SK); await P.Sync.run(SP); }
  await K.Sync.run(SK);
  assert.deepEqual([SP.familyName, SK.familyName], ['Família Silva', 'Família Silva']);
  const settled = SP.cloud.versions.plan;
  for (let i = 0; i < 3; i++) { await P.Sync.run(SP); await K.Sync.run(SK); }
  assert.equal(SP.cloud.versions.plan, settled);
  K.Engine.setFamilyName(SK, 'Os Silva');
  await K.Sync.run(SK);
  await P.Sync.run(SP);
  assert.equal(SP.familyName, 'Os Silva', 'any device can change it');
});

test('after an update of the app, the kids of other devices are read again: the older version left out the items it did not know', async () => {
  const { P, SP, K, SK, ana } = await family();
  const kid = K.Engine.profile(SK, ana);
  K.Engine.earnCoins(kid, 100);
  assert.equal(K.Engine.buy(kid, 'cowboy_hat').ok, true);
  await K.Sync.run(SK);
  await P.Sync.run(SP);
  // the phone as 1.6.0 kept it: nothing new to read, and no hat
  delete P.Engine.profile(SP, ana).inventory.cowboy_hat;
  delete SP.cloud.build;
  await P.Sync.run(SP);
  assert.equal(P.Engine.profile(SP, ana).inventory.cowboy_hat, undefined);
  // it updates, and Ana comes to play on it before anything else
  const S = P.normalizeState(P.clone(SP));
  P.Sync.claim(S, ana);
  await P.Sync.run(S);
  assert.deepEqual([P.Engine.profile(S, ana).inventory.cowboy_hat, P.Engine.profile(S, ana).coins], [1, kid.coins]);
  await K.Sync.run(SK);
  assert.equal(K.Engine.profile(SK, ana).inventory.cowboy_hat, 1, 'nothing is lost on the way back');
  const versions = plain(S.cloud.versions);
  assert.deepEqual(plain(P.normalizeState(S).cloud.versions), versions, 'only once for each version of the app');
});
