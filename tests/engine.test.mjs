import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './harness.mjs';

test('RF-DAD-01: estado salvo e recarregado sem diferenças', () => {
  const T = loadEngine();
  const S = T.newState();
  S.settings.restDays = [0, 6];
  assert.equal(T.Store.save(S), true);
  const L = T.Store.load();
  assert.deepEqual(JSON.parse(JSON.stringify(L)), JSON.parse(JSON.stringify(S)));
});

test('RF-DAD-06: migra o modelo de rascunho do GDD (v0) sem perder progresso', () => {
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
  assert.equal(S.rewards[0].text, 'Escolher o filme da noite');
  assert.equal(S.rewards[0].active, true);
  assert.equal(p.starsTotal, 820);
  assert.equal(p.streak, 5);
  assert.equal(p.bestStreak, 9);
  assert.equal(p.pets.capi.friendship, 52);
  assert.ok(p.pets.caramelo && p.pets.mingau, 'pets iniciais garantidos');
  assert.equal(p.equipped.head, 'palha');
  assert.equal(S.tasks[0].title, 'Guardar os brinquedos');
  assert.equal(S.log.length, 1);
});

test('RF-DAD-06: dado ilegível é guardado à parte e não derruba o app', () => {
  const T = loadEngine();
  T.localStorage.setItem('patinhas_v1', '{quebrado');
  assert.equal(T.Store.load(), null);
  assert.ok([...T.localStorage._mem.keys()].some(k => k.startsWith('patinhas_v1_ilegivel_')));
});

test('RNF-10: erro de espaço marca aviso para os pais', () => {
  const T = loadEngine();
  T.localStorage.setItem = () => { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; };
  const S = T.newState();
  assert.equal(T.Store.save(S), false);
  assert.equal(S.storageError, true);
});

test('RF-PER-03: validação do nome', () => {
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
  T.Engine.createProfile(S, { name: 'Ana', gender: 'F', avatar: 'menina_1', pet: 'capi' });
  assert.equal(v('ana').dup, true);
  assert.equal(v('ana').ok, true, 'nome repetido é permitido com aviso');
});

test('RF-PER-02 / RN-21: cria perfil com 3 pets iniciais e no máximo 6 perfis', () => {
  const T = loadEngine();
  const S = T.newState();
  const P = T.Engine.createProfile(S, { name: 'Bia', gender: 'F', avatar: 'menina_2', pet: 'mingau' });
  assert.equal(P.activePet, 'mingau');
  assert.deepEqual(Object.keys(P.pets).sort(), ['capi', 'caramelo', 'mingau']);
  assert.equal(P.starsTotal, 0);
  for (let i = 0; i < 5; i++) T.Engine.createProfile(S, { name: 'Kid', gender: 'M', avatar: 'menino_1', pet: 'capi' });
  assert.equal(S.profiles.length, 6);
  assert.throws(() => T.Engine.createProfile(S, { name: 'Sete', gender: 'M', avatar: 'menino_1', pet: 'capi' }));
});

test('RN-20: SHA-256 próprio igual ao do Node; PIN com sal confere', async () => {
  const T = loadEngine();
  const { createHash } = await import('node:crypto');
  for (const s of ['', 'abc', '1234', 'a'.repeat(200), 'ção:çã']) {
    assert.equal(T.Crypto.sha256Sync(new TextEncoder().encode(s)), createHash('sha256').update(s).digest('hex'));
  }
  const S = T.newState();
  await T.Engine.setPin(S, '2580');
  assert.match(S.pinHash, /^[0-9a-f]{64}$/);
  assert.notEqual(S.pinHash, createHash('sha256').update('2580').digest('hex'), 'usa sal');
  assert.equal(await T.Engine.checkPinHash(S, '2580'), true);
  assert.equal(await T.Engine.checkPinHash(S, '0000'), false);
  await T.Engine.setSecurity(S, 'sq.1', '  Tótó ');
  assert.equal(await T.Engine.checkAnswer(S, 'toto'), true);
  assert.equal(await T.Engine.checkAnswer(S, 'rex'), false);
});

test('RF-TAR-02: importar pacote cria as 7 tarefas para os perfis escolhidos', () => {
  const T = loadEngine();
  const S = T.newState();
  const P = T.Engine.createProfile(S, { name: 'Ana', gender: 'F', avatar: 'menina_1', pet: 'capi' });
  const made = T.Engine.importPack(S, 'kids', [P.id]);
  assert.equal(made.length, 7);
  assert.equal(S.tasks[0].title, 'Arrumar a cama');
  assert.ok(S.tasks.every(t => t.required && !t.trusted && t.profiles[0] === P.id && t.days.join() === '1,2,3,4,5,6'));
  T.Engine.importPack(S, 'tweens', [P.id]);
  assert.throws(() => T.Engine.importPack(S, 'kids', [P.id]), /limite/, 'RN-21: até 20 por dia');
});
