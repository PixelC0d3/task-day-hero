import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './harness.mjs';

const plain = o => JSON.parse(JSON.stringify(o));
function withProfile(T, extra) {
  const S = T.newState();
  const P = T.Engine.createProfile(S, Object.assign({ name: 'Ana', gender: 'F', avatar: 'girl_1', pet: 'capi' }, extra));
  return { S, P };
}

test('RF-DAD-01: state is saved and reloaded without differences', () => {
  const T = loadEngine();
  const S = T.newState();
  S.settings.restDays = [0, 6];
  assert.equal(T.Store.save(S), true);
  assert.deepEqual(plain(T.Store.load()), plain(S));
});

test('RF-DAD-06: migrates the GDD draft model (v0) without losing progress', () => {
  const T = loadEngine();
  const draft = {
    version: 0, pinHash: 'x', settings: { dayGoal: 'all', restDays: [0], starMultiplier: 1, sound: true },
    rewards: ['Escolher o filme da noite', 'Sobremesa especial'],
    profiles: [{ id: 'p1', name: 'Ana', gender: 'F', avatar: 'menina_1', activePet: 'capi',
      pets: { capi: { friendship: 52 }, bicudo: { friendship: 4 } }, starsTotal: 820, streak: 5, bestStreak: 9, shields: 0,
      reached7: true, equipped: ['palha'], inventory: { palha: 1, bone: 2 }, vouchers: [], lastBoxDate: '2026-12-15', lastSeenDate: '2026-12-16' }],
    tasks: [{ id: 't1', title: 'Guardar os brinquedos', icon: '🧸', stars: 10, days: [1, 2, 3, 4, 5, 6], profiles: ['p1'], required: true, trusted: false }],
    log: [{ date: '2026-12-16', profile: 'p1', task: 't1', status: 'approved' }],
  };
  const S = T.migrate(draft);
  const p = S.profiles[0];
  assert.equal(S.version, 1);
  assert.equal(S.lastSeenDate, '2026-12-16');
  assert.deepEqual(plain(S.rewards[0]), { id: 'r1', text: 'Escolher o filme da noite', active: true });
  assert.equal(p.avatar, 'girl_1');
  assert.equal(p.starsTotal, 820);
  assert.equal(p.streak, 5);
  assert.equal(p.bestStreak, 9);
  assert.equal(p.pets.capi.friendship, 52);
  assert.ok(p.pets.caramelo && p.pets.mingau, 'starter pets are guaranteed');
  assert.deepEqual(plain(p.inventory), { straw_hat: 1, cap: 2 });
  assert.equal(p.equipped.head, 'straw_hat');
  assert.equal(S.tasks[0].title, 'Guardar os brinquedos');
  assert.equal(S.log.length, 1);
});

test('RF-DAD-06: unreadable data is kept aside and does not crash', () => {
  const T = loadEngine();
  T.localStorage.setItem('patinhas_v1', '{broken');
  assert.equal(T.Store.load(), null);
  assert.ok([...T.localStorage._mem.keys()].some(k => k.startsWith('patinhas_v1_unreadable_')));
});

test('RNF-10: a storage error flags a warning for the parents', () => {
  const T = loadEngine();
  T.localStorage.setItem = () => { throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); };
  const S = T.newState();
  assert.equal(T.Store.save(S), false);
  assert.equal(S.storageError, true);
});

test('RF-PER-03: name validation', () => {
  const T = loadEngine();
  const S = T.newState();
  const v = n => T.Engine.validateName(S, n);
  assert.equal(v('').code, 'empty');
  assert.equal(v('   ').code, 'empty');
  assert.equal(v('Maria Eduarda Souza').code, 'long');
  assert.equal(v('Ana3').code, 'chars');
  assert.equal(v('Ana!').code, 'chars');
  assert.equal(v('João').ok, true);
  assert.equal(v('  Lívia   Sá ').value, 'Lívia Sá');
  T.Engine.createProfile(S, { name: 'Ana', gender: 'F', avatar: 'girl_1', pet: 'capi' });
  assert.equal(v('ana').duplicate, true);
  assert.equal(v('ana').ok, true, 'a repeated name is allowed with a warning');
});

test('RF-PER-02 / RN-21: profile with 3 starter pets, at most 6 profiles', () => {
  const T = loadEngine();
  const S = T.newState();
  const P = T.Engine.createProfile(S, { name: 'Bia', gender: 'F', avatar: 'girl_2', pet: 'mingau' });
  assert.equal(P.activePet, 'mingau');
  assert.deepEqual(Object.keys(P.pets).sort(), ['capi', 'caramelo', 'mingau']);
  assert.equal(P.starsTotal, 0);
  for (let i = 0; i < 5; i++) T.Engine.createProfile(S, { name: 'Kid', gender: 'M', avatar: 'boy_1', pet: 'capi' });
  assert.equal(S.profiles.length, 6);
  assert.throws(() => T.Engine.createProfile(S, { name: 'Sete', gender: 'M', avatar: 'boy_1', pet: 'capi' }));
});

test('RN-20: own SHA-256 equals Node; salted PIN and security answer', async () => {
  const T = loadEngine();
  const { createHash } = await import('node:crypto');
  for (const s of ['', 'abc', '1234', 'a'.repeat(200), 'ção:çã']) {
    assert.equal(T.Crypto.sha256Sync(new TextEncoder().encode(s)), createHash('sha256').update(s).digest('hex'));
  }
  const S = T.newState();
  await T.Engine.setPin(S, '2580');
  assert.match(S.pinHash, /^[0-9a-f]{64}$/);
  assert.notEqual(S.pinHash, createHash('sha256').update('2580').digest('hex'), 'uses a salt');
  assert.equal(await T.Engine.pinMatches(S, '2580'), true);
  assert.equal(await T.Engine.pinMatches(S, '0000'), false);
  await T.Engine.setSecurityQuestion(S, 'security.q1', '  Tótó ');
  assert.equal(await T.Engine.answerMatches(S, 'toto'), true);
  assert.equal(await T.Engine.answerMatches(S, 'rex'), false);
});

test('RF-TAR-02: importing a pack creates its 7 tasks for the chosen profiles', () => {
  const T = loadEngine();
  const { S, P } = withProfile(T);
  const made = T.Engine.importPack(S, 'kids', [P.id]);
  assert.equal(made.length, 7);
  assert.equal(S.tasks[0].title, 'Arrumar a cama');
  assert.ok(S.tasks.every(tk => tk.required && !tk.trusted && tk.profiles[0] === P.id && tk.days.join() === '1,2,3,4,5,6'));
  T.Engine.importPack(S, 'tweens', [P.id]);
  assert.throws(() => T.Engine.importPack(S, 'kids', [P.id]), /limit/, 'RN-21: up to 20 per day');
});

test('RF-TAR-03..06: today list, Done!, undo, once a day, trusted task', () => {
  const T = loadEngine();
  T.at('2026-12-16T10:00'); // Wednesday
  const { S, P } = withProfile(T);
  T.Engine.importPack(S, 'kids', [P.id]);
  S.tasks[1].trusted = true;
  assert.equal(T.Engine.tasksFor(S, P, '2026-12-16').length, 7);
  assert.equal(T.Engine.tasksFor(S, P, '2026-12-20').length, 0, 'Sunday is not scheduled');
  const e = T.Engine.markDone(S, P, S.tasks[0].id);
  assert.equal(e.status, 'done');
  assert.equal(T.Engine.markDone(S, P, S.tasks[0].id), null, 'cannot mark twice');
  assert.equal(T.Engine.undoDone(S, P, S.tasks[0].id), true);
  assert.equal(T.Engine.taskState(S, P, S.tasks[0], '2026-12-16').state, 'todo');
  const tr = T.Engine.markDone(S, P, S.tasks[1].id);
  assert.equal(tr.status, 'approved', 'trusted task is approved right away');
  assert.equal(P.starsTotal, 10);
  assert.equal(T.Engine.undoDone(S, P, S.tasks[1].id), false, 'approved cannot be undone');
  const info = T.Engine.dayInfo(S, P, '2026-12-16');
  assert.deepEqual([info.approved, info.goal, info.complete], [1, 7, false]);
});

test('Look: invalid or missing choices fall back to the avatar preset', () => {
  const T = loadEngine();
  const L = T.normalizeLook({ hair: 'mohawk', hairColor: 'pink', eyes: 'blue', extra: 1 }, 'boy_3');
  assert.deepEqual(plain(L), { hair: 'curly', hairColor: 'pink', skin: 's6', eyes: 'blue', outfit: 'pants', top: 'green', bottom: 'denim', shoes: 'brown' });
  const { P } = withProfile(T, { look: { hair: 'long', top: 'red' } });
  assert.equal(P.look.hair, 'long');
  assert.equal(P.look.top, 'red');
  assert.equal(P.look.outfit, 'dress', 'rest comes from girl_1');
});

test('RF-PAI-01: 3 wrong PINs in a row lock for 60 s', async () => {
  const T = loadEngine();
  const S = T.newState();
  await T.Engine.setPin(S, '1234');
  assert.deepEqual(plain(await T.Engine.tryPin(S, '0000')), { ok: false, locked: false, left: 2 });
  assert.equal((await T.Engine.tryPin(S, '1111')).left, 1);
  assert.equal((await T.Engine.tryPin(S, '2222')).locked, true);
  assert.ok(T.Engine.pinLockSeconds(S) > 55);
  assert.equal((await T.Engine.tryPin(S, '1234')).ok, false, 'even the right PIN waits');
  S.pinLockUntil = Date.now() - 1;
  assert.equal((await T.Engine.tryPin(S, '1234')).ok, true);
  assert.equal(S.pinFails, 0);
});
