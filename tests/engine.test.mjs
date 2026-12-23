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

/* ---------- progress: day goal, streak, boxes, pets, celebrations ---------- */
function setup(T, now, streak, opts) {
  opts = opts || {};
  T.at(now);
  const { S, P } = withProfile(T);
  T.Engine.importPack(S, 'kids', [P.id]);
  S.tasks = S.tasks.slice(0, opts.tasks || 4);
  P.base = { date: T.Dates.add(T.Dates.today(), -1), streak, shields: opts.shields || 0 };
  P.bestStreak = Math.max(streak, opts.best || 0);
  T.Engine.recompute(P);
  T.Engine.tick(S);
  return { S, P };
}
/** Marks every task of the day (at the current clock) and returns the entries. */
const markAll = (T, S, P) => S.tasks.map(tk => T.Engine.markDone(S, P, tk.id));

test('UC-02 / RF-SEQ-02 / RF-CX-01: the approval that closes the goal gives streak, bonus and a box', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T17:00', 5);
  const es = markAll(T, S, P);
  for (const e of es.slice(0, 3)) T.Engine.approve(S, e);
  assert.equal(P.streak, 5, 'not yet');
  assert.equal(T.Engine.pending(S).length, 1, 'RF-APR-05: the badge matches the queue');
  T.Engine.approve(S, es[3]);
  assert.equal(P.streak, 6);
  const sum = S.tasks.reduce((n, tk) => n + tk.stars, 0);
  assert.equal(P.starsTotal, sum + 10, 'task stars + 10 bonus');
  assert.deepEqual(plain(P.pendingBoxes.map(b => [b.earnedOn, b.tier, b.streakAt])), [['2026-12-16', 'wood', 6]]);
  assert.deepEqual(plain(S.credits.map(c => c.source)), ['task', 'task', 'task', 'task', 'day']);
  const cs = T.Engine.takeCelebrations(P);
  assert.deepEqual(plain(cs.map(c => c.type)), ['tasks', 'day', 'trophy'], 'more than 3 tasks are grouped, then the box, then the trophies');
  assert.equal(cs[0].count, 4);
  assert.equal(cs[0].stars, sum);
  assert.equal(P.celebrations.length, 0);
  assert.equal(P.pets.capi.friendship, 8, 'RN-16: +2 per task for the companion');
});

test('RF-APR-02: try again goes back to "to do"; approve all', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T17:00', 0);
  const es = markAll(T, S, P);
  assert.equal(T.Engine.retry(S, es[0], 'Faltou a meia'), true);
  assert.equal(T.Engine.taskState(S, P, S.tasks[0], '2026-12-16').state, 'retry');
  assert.ok(T.Engine.markDone(S, P, S.tasks[0].id), 'can be marked again');
  assert.equal(T.Engine.queue(S)[0].entries.length, 4);
  const r = T.Engine.approveAll(S, P.id);
  assert.deepEqual(plain(r), { stars: S.tasks.reduce((n, tk) => n + tk.stars, 0), count: 4 });
  assert.equal(P.streak, 1);
  assert.equal(P.pendingBoxes[0].tier, 'cardboard');
  const cs = T.Engine.takeCelebrations(P);
  assert.equal(cs[0].type, 'tasks');
});

test('UC-03 / RF-APR-04: approved until 12:00 of D+1 counts for D; after it only stars', () => {
  for (const [when, streak, boxes] of [['2026-12-17T08:00', 3, 1], ['2026-12-17T13:00', 0, 0]]) {
    const T = loadEngine();
    const { S, P } = setup(T, '2026-12-16T21:00', 2);
    const es = markAll(T, S, P);
    T.at(when);
    T.Engine.tick(S);
    for (const e of es) T.Engine.approve(S, e);
    T.Engine.tick(S);
    assert.ok(P.starsTotal >= S.tasks.reduce((n, tk) => n + tk.stars, 0), 'stars always');
    assert.equal(P.streak, streak, when);
    assert.equal(P.pendingBoxes.length, boxes, when);
    assert.equal(P.days['2026-12-16'], boxes ? 'done' : 'missed');
  }
});

test('UC-05 / RF-SEQ-04: missed day without shield → 0, record kept, positive notice', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 9);
  T.at('2026-12-17T12:30');
  T.Engine.tick(S);
  assert.deepEqual([P.streak, P.bestStreak], [0, 9]);
  assert.deepEqual(plain(T.Engine.notices(P).map(n => [n.type, n.was])), [['reset', 9]]);
  T.Engine.dismissNotice(P, T.Engine.notices(P)[0].id);
  assert.equal(T.Engine.notices(P).length, 0);
});

test('UC-04 / RN-07: a shield saves a missed day; shields come at 7, 14… (max 2)', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 9, { shields: 1 });
  T.at('2026-12-17T12:30');
  T.Engine.tick(S);
  assert.deepEqual([P.streak, P.shields, P.days['2026-12-16']], [9, 0, 'shield']);
  assert.equal(T.Engine.notices(P)[0].type, 'shield');
  const U = loadEngine();
  const x = setup(U, '2026-12-16T17:00', 6, { shields: 2 });
  for (const e of markAll(U, x.S, x.P)) U.Engine.approve(x.S, e);
  assert.deepEqual([x.P.streak, x.P.shields], [7, 2], 'max 2');
  assert.equal(x.P.pendingBoxes[0].tier, 'silver');
  assert.equal(x.P.pendingBoxes[0].voucher, true, 'RN-14: 7 is a voucher milestone');
});

test('RF-SEQ-03 / RF-SEQ-06: neutral days keep the streak; days closed are processed in order', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-19T10:00', 4, { shields: 1 }); // Saturday
  T.at('2026-12-21T12:30'); // Monday: Saturday missed (shield), Sunday is a rest day
  T.Engine.tick(S);
  assert.deepEqual([P.streak, P.days['2026-12-19'], P.days['2026-12-20']], [4, 'shield', 'rest']);
  T.at('2026-12-25T09:00'); // Friday: Mon, Tue, Wed missed; Thu still inside the window
  T.Engine.tick(S);
  assert.deepEqual(['2026-12-21', '2026-12-22', '2026-12-23'].map(d => P.days[d]), ['missed', 'missed', 'missed']);
  assert.equal(P.days['2026-12-24'], undefined, 'Thursday can still be approved until noon');
  assert.equal(P.base.date, '2026-12-23');
  assert.deepEqual([P.streak, P.bestStreak], [0, 4]);
  assert.equal(T.Engine.notices(P).filter(n => n.type === 'reset').length, 1, 'only one reset message');
});

test('UC-06 / RN-15: pets unlock at the threshold; the legendary also needs record 7', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T17:00', 0, { tasks: 1 });
  P.starsTotal = 590;
  P.pets.bolinha = { friendship: 0, unlockedAt: '2026-12-01', exclusiveGiven: false };
  T.Engine.approve(S, markAll(T, S, P)[0]);
  assert.ok(P.pets.bicudo, 'Bicudo at 600');
  const cs = T.Engine.takeCelebrations(P);
  assert.deepEqual(plain(cs.map(c => c.type + ':' + (c.pet || ''))), ['task:capi', 'day:', 'pet:bicudo', 'trophy:'], 'tasks → box → new pet → trophies');
  T.Engine.credit(S, P, 5000, 'test');
  assert.equal(!!P.pets.pintada, false, 'legendary waits for record 7');
  P.bestStreak = 7;
  T.Engine.credit(S, P, 1, 'test');
  assert.ok(P.pets.pintada);
  const names = T.Engine.takeCelebrations(P).filter(c => c.type === 'pet').map(c => c.pet);
  assert.deepEqual(plain(names), ['soneca', 'dourado', 'rosinha', 'guara', 'pintada'], 'one scene each, in order');
});

test('UC-08 / RN-19: clock moved back → nothing processed, no box, parents warned', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 5);
  T.at('2026-12-10T17:00');
  assert.equal(T.Engine.tick(S), false);
  assert.deepEqual(plain(S.clockWarning), { seen: '2026-12-16', found: '2026-12-10', over: false });
  for (const e of markAll(T, S, P)) T.Engine.approve(S, e);
  assert.equal(P.pendingBoxes.length, 0);
  assert.equal(P.streak, 5);
  T.at('2026-12-16T18:00');
  assert.equal(T.Engine.tick(S), true);
  assert.equal(S.clockWarning.over, true, 'stays for the parents to read');
  assert.equal(P.pendingBoxes.length, 0, 'the 10th was never a valid day');
});

/* ---------- boxes and items ---------- */
test('RF-CX-04 / RN-10..13 / RF-MOE-01: box coins inside the range, item by the odds, duplicates become coins, never stars', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0);
  S.settings.starMultiplier = 2; // RN-03: does not change coins
  const stars = P.starsTotal, credits = S.credits.length;
  for (const tier of T.TIERS) {
    for (let i = 0; i < 60; i++) {
      P.pendingBoxes.push({ id: 'b' + i, earnedOn: '2026-11-01', tier: tier.id, streakAt: tier.minStreak, voucher: false });
      const before = P.coins;
      const r = T.Engine.openBox(S, P);
      assert.ok(r.coins >= tier.coins[0] && r.coins <= tier.coins[1], tier.id + ' coins ' + r.coins);
      assert.ok(tier.odds[r.rarity] > 0, tier.id + ' rarity ' + r.rarity);
      assert.equal(T.ITEM[r.item].rarity, r.rarity);
      assert.ok(!T.ITEM[r.item].shop, 'what is only in the shop never comes in a box');
      assert.equal(P.coins - before, r.coins + r.dupCoins);
      if (r.duplicate) assert.equal(r.dupCoins, T.DUPLICATE_COINS[r.rarity]);
    }
  }
  const epics = T.CATALOG.filter(i => i.rarity === 'epic');
  assert.ok(epics.every(i => P.inventory[i.id] === 1), 'unique items are never given twice');
  P.pendingBoxes.push({ id: 'x', earnedOn: '2026-11-02', tier: 'crystal', streakAt: 30, voucher: false });
  const r = T.Engine.openBox(S, P);
  assert.deepEqual([r.duplicate, r.dupCoins], [true, 40], 'RF-CX-06: all epics owned → +40');
  assert.deepEqual([P.starsTotal, S.credits.length], [stars, credits], 'stars come only from tasks');
  assert.equal(T.Engine.openBox(S, P), null);
});

test('RN-18 / RN-14 / RF-ITM-03/04: oldest box first, voucher on milestones, equip one per slot', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0);
  P.pendingBoxes.push({ id: 'new', earnedOn: '2026-12-15', tier: 'wood', streakAt: 3, voucher: false });
  P.pendingBoxes.push({ id: 'old', earnedOn: '2026-12-14', tier: 'silver', streakAt: 7, voucher: true });
  let r = T.Engine.openBox(S, P);
  assert.equal(r.box.id, 'old');
  assert.equal(r.voucher, null, 'empty list → no voucher');
  S.rewards.push({ id: 'r1', text: 'Escolher o filme', active: true });
  P.pendingBoxes.push({ id: 'v', earnedOn: '2026-12-15', tier: 'silver', streakAt: 7, voucher: true });
  r = T.Engine.openBox(S, P); // 'new' (12-15) and 'v' (12-15): same day, either
  r = r.voucher ? r : T.Engine.openBox(S, P);
  assert.equal(r.voucher.text, 'Escolher o filme');
  assert.equal(P.vouchers.length, 1);
  P.inventory.bow = 1; P.inventory.cap = 1; P.inventory.bg_beach = 1;
  delete P.inventory.royal_tiara; // a box may have given it
  assert.equal(T.Engine.equip(P, 'bow'), true);
  assert.equal(T.Engine.equip(P, 'cap'), true);
  assert.equal(P.equipped.head, 'cap', 'replaces the item of the same slot');
  assert.equal(T.Engine.equip(P, 'bg_beach'), true);
  assert.equal(T.Engine.equip(P, 'royal_tiara'), false, 'not owned');
  assert.equal(T.Engine.equip(P, 'bone_treat'), false, 'treats are not equipped');
  assert.deepEqual(plain(P.equipped), { head: 'cap', background: 'bg_beach', petBack: null, petNeck: null, petHead: null });
  // the companion wears one thing in each place, together
  for (const id of ['party_hat', 'bowtie', 'red_collar', 'flying_cape', 'golden_bell']) P.inventory[id] = 1;
  for (const id of ['party_hat', 'bowtie', 'red_collar', 'flying_cape']) assert.equal(T.Engine.equip(P, id), true);
  assert.deepEqual(plain(T.Engine.petWear(P)), ['flying_cape', 'red_collar', 'party_hat'], 'in drawing order; the collar took the place of the bow tie');
  T.Engine.unequip(P, T.Engine.slotOf('flying_cape'));
  T.Engine.equip(P, 'golden_bell'); // only Mingau wears it
  assert.deepEqual(plain(T.Engine.petWear(P)), P.activePet === 'mingau' ? ['golden_bell', 'party_hat'] : ['party_hat']);
});

test('RF-TAR-01: create, validate, edit, reorder and delete tasks (stars stay)', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0, { tasks: 2 });
  const bad = T.Engine.saveTask(S, { title: '  ', stars: 60, days: [], profiles: [] });
  assert.deepEqual(Object.keys(bad.errors).sort(), ['days', 'profiles', 'stars', 'title']);
  const named = title => T.Engine.validateTask(S, { title, stars: 5, days: [1], profiles: [P.id] }).errors.title;
  assert.deepEqual([named('x'.repeat(60)), named('x'.repeat(61))], [undefined, 'long'], 'RN-21: up to 60 letters');
  // every ready-made name can be opened in the editor and saved again, in both languages
  for (const lang of T.APP.languages) { T.setLanguage(lang); for (const x of T.TASK_TEMPLATES) assert.equal(named(T.t('tpl.' + x.id)), undefined, lang + ' ' + x.id); }
  T.setLanguage('pt-BR');
  const ok = T.Engine.saveTask(S, { title: ' Regar  as plantas ', icon: '🪴', stars: 7, days: [3, 1, 3], profiles: [P.id, 'ghost'], required: false, trusted: true });
  assert.equal(ok.ok, true);
  assert.deepEqual(plain(T.Engine.validateTask(S, ok.task).value.days), [1, 3]);
  assert.equal(ok.task.title, 'Regar as plantas');
  assert.deepEqual(plain(ok.task.profiles), [P.id]);
  assert.equal(S.tasks.length, 3);
  const e = T.Engine.markDone(S, P, S.tasks[0].id);
  T.Engine.approve(S, e);
  const stars = P.starsTotal;
  T.Engine.saveTask(S, Object.assign({}, S.tasks[0], { title: 'Novo nome' }));
  assert.equal(S.tasks[0].title, 'Novo nome');
  assert.equal(T.Engine.moveTask(S, ok.task.id, -1), true);
  assert.deepEqual(plain(S.tasks.slice().sort((a, b) => a.order - b.order).map(x => x.title))[1], 'Regar as plantas');
  assert.equal(T.Engine.moveTask(S, S.tasks.slice().sort((a, b) => a.order - b.order)[0].id, -1), false);
  T.Engine.deleteTask(S, S.tasks[0].id);
  assert.equal(P.starsTotal, stars, 'stars earned stay');
  assert.equal(S.log.length, 1, 'history stays');
  for (let i = S.tasks.length; i < 20; i++) S.tasks.push({ id: 'x' + i, title: 'x', icon: '⭐', stars: 5, days: [1], profiles: [P.id], required: true, order: 99 + i });
  assert.ok(T.Engine.validateTask(S, { title: 'mais uma', stars: 5, days: [1], profiles: [P.id] }).errors.limit, 'RN-21');
});

test('RF-SEQ-01 / RF-PER-06: goal change valid from tomorrow; removing a profile erases its progress', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0, { tasks: 4 });
  assert.equal(T.Engine.setDayGoal(S, 2), true);
  assert.equal(T.Engine.dayInfo(S, P, '2026-12-16').goal, 4, 'today keeps "all"');
  assert.equal(T.Engine.dayInfo(S, P, '2026-12-17').goal, 2);
  assert.equal(T.Engine.setDayGoal(S, 2), false);
  const Q = T.Engine.createProfile(S, { name: 'Leo', gender: 'M', avatar: 'boy_1', pet: 'mingau' });
  S.tasks[0].profiles.push(Q.id);
  T.Engine.approve(S, T.Engine.markDone(S, Q, S.tasks[0].id));
  assert.equal(T.Engine.renameProfile(S, Q.id, 'ana').duplicate, true, 'repeated name warns');
  assert.equal(T.Engine.renameProfile(S, Q.id, 'Léo').ok, true);
  assert.equal(Q.name, 'Léo');
  assert.equal(T.Engine.removeProfile(S, Q.id), true);
  assert.equal(S.profiles.length, 1);
  assert.equal(S.log.some(e => e.profile === Q.id) || S.credits.some(c => c.profile === Q.id), false);
  assert.ok(S.tasks.every(tk => !tk.profiles.includes(Q.id)));
});

test('UC-07 / RF-DAD-02/03: backup file and code reimport without differences; invalid changes nothing', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T17:00', 5);
  T.Engine.createProfile(S, { name: 'Léo', gender: 'M', avatar: 'boy_2', pet: 'mingau' });
  for (const e of markAll(T, S, P)) T.Engine.approve(S, e);
  T.Engine.openBox(S, P);
  S.settings.restDays = [0, 6];
  const norm = x => { const c = plain(x); delete c.storageError; delete c.pinFails; delete c.pinLockUntil; return c; };
  const file = T.Backup.parse(T.Backup.pack(S));
  assert.equal(file.ok, true);
  assert.deepEqual(norm(file.state), norm(S));
  const code = T.Backup.toCode(S);
  assert.ok(code.startsWith('TDH1:'));
  const fromCode = T.Backup.parse(code.slice(0, 40) + '\n' + code.slice(40));
  assert.deepEqual(norm(fromCode.state), norm(S), 'line breaks in the code are ignored');
  assert.equal(fromCode.state.profiles[1].name, 'Léo', 'accents survive');
  for (const bad of ['', 'abc', '{"profiles":3}', 'TDH1:%%%', JSON.stringify({ app: 'task-day-hero', data: { profiles: [{}], tasks: [] } })]) {
    assert.deepEqual(plain(T.Backup.parse(bad)), { ok: false, error: 'invalid' }, bad);
  }
  assert.equal(T.Backup.parse(JSON.stringify({ version: 99, profiles: [], tasks: [] })).error, 'newer');
});

test('RF-TAR-02: the "try again" message stays until the kid marks it again', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T17:00', 0, { tasks: 1 });
  const e = T.Engine.markDone(S, P, S.tasks[0].id);
  T.Engine.retry(S, e, '  faltou   a meia  ' + 'x'.repeat(80));
  assert.equal(e.note.length, 60);
  assert.ok(e.note.startsWith('faltou a meia'));
  T.Engine.markDone(S, P, S.tasks[0].id);
  assert.equal(e.note, null);
});

test('RF-SEQ-07: week statuses and next boxes match the history', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-14T17:00', 5, { shields: 1 }); // Monday
  for (const e of markAll(T, S, P)) T.Engine.approve(S, e); // Mon done → 6
  T.at('2026-12-16T13:00'); T.Engine.tick(S); // Tue missed → shield
  for (const e of markAll(T, S, P)) T.Engine.approve(S, e); // Wed done → 7, new shield
  const st = d => T.Engine.dayStatus(S, P, d);
  assert.deepEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-20'].map(st), ['done', 'shield', 'done', 'future', 'future']);
  assert.deepEqual([P.streak, P.shields], [7, 1]);
  const cs = T.Engine.takeCelebrations(P).filter(c => c.type === 'day');
  assert.deepEqual(plain(cs.map(c => [c.streak, c.shield])), [[6, false], [7, true]]);
  const nb = T.Engine.nextBoxes(P, 7);
  assert.deepEqual(plain(nb.map(b => b.tier)), ['silver', 'silver', 'silver', 'silver', 'silver', 'silver', 'gold']);
  assert.deepEqual(plain(nb.filter(b => b.voucher || b.shield).map(b => b.streak)), [14]);
});

test('RF-PAI-03 / RF-ITM-06: multiplier only for future credits; rewards list and vouchers used by the parents', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T17:00', 0, { tasks: 2 });
  const [a, b] = markAll(T, S, P);
  T.Engine.approve(S, a);
  assert.equal(T.Engine.setMultiplier(S, 3), false);
  assert.equal(T.Engine.setMultiplier(S, 1.5), true);
  T.Engine.approve(S, b);
  assert.equal(a.stars, S.tasks[0].stars, 'already credited stays');
  assert.equal(b.stars, Math.ceil(S.tasks[1].stars * 1.5));
  assert.equal(T.Engine.takeCelebrations(P).find(c => c.type === 'day').bonus, 15, 'ceil(10 × 1.5)');
  assert.equal(T.Engine.addReward(S, '   '), null);
  const r = T.Engine.addReward(S, ' Sobremesa  especial ');
  assert.equal(r.text, 'Sobremesa especial');
  const v = T.Engine.grantVoucher(S, P, { earnedOn: '2026-12-16' });
  T.Engine.toggleReward(S, r.id);
  assert.equal(T.Engine.grantVoucher(S, P, { earnedOn: '2026-12-16' }), null, 'inactive rewards are not drawn');
  T.Engine.removeReward(S, r.id);
  assert.equal(P.vouchers[0].text, 'Sobremesa especial', 'earned voucher keeps its text');
  assert.equal(T.Engine.useVoucher(S, P.id, v.id), true);
  assert.equal(T.Engine.useVoucher(S, P.id, v.id), false);
  assert.ok(P.vouchers[0].usedAt);
});

test('RF-PET-06/07 / RF-ITM-05: cuddle once a day, treats, levels and the exclusive at level 5', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0);
  assert.equal(T.Engine.cuddle(S, P, 'capi'), 1);
  assert.equal(T.Engine.cuddle(S, P, 'capi'), 0, 'once a day per pet');
  assert.equal(T.Engine.cuddle(S, P, 'caramelo'), 1, 'each pet has its own');
  assert.equal(T.Engine.cuddle(S, P, 'pintada'), 0, 'locked pet');
  P.inventory.special_treat = 6; P.inventory.bone_treat = 1;
  assert.equal(T.Engine.giveTreat(S, P, 'capi', 'bone_treat'), 5);
  assert.equal(T.Engine.owns(P, 'bone_treat'), false, 'consumed');
  assert.equal(T.Engine.giveTreat(S, P, 'capi', 'bone_treat'), null);
  for (let i = 0; i < 6; i++) T.Engine.giveTreat(S, P, 'capi', 'special_treat');
  assert.equal(P.pets.capi.friendship, 96);
  assert.equal(P.inventory.special_treat, undefined);
  assert.equal(P.inventory.capi_kerchief, 1, 'exclusive at level 5');
  assert.equal(P.pets.capi.exclusiveGiven, true);
  const cs = T.Engine.takeCelebrations(P);
  assert.deepEqual(plain(cs.filter(c => c.type === 'level').map(c => c.level)), [2, 3, 4, 5]);
  assert.equal(cs.filter(c => c.type === 'exclusive').length, 1);
  P.inventory.special_treat = 2;
  T.Engine.giveTreat(S, P, 'capi', 'special_treat'); T.Engine.giveTreat(S, P, 'capi', 'special_treat');
  assert.equal(P.pets.capi.friendship, 100, 'max 100');
  assert.equal(P.inventory.capi_kerchief, 1, 'given only once');
});

test('RF-PET-08: missing after 3 days without approval; the next approval throws a party', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0, { tasks: 1 });
  assert.equal(T.Engine.isMissing(S, P), false);
  T.at('2026-12-19T10:00');
  assert.equal(T.Engine.isMissing(S, P), true);
  T.Engine.approve(S, markAll(T, S, P)[0]);
  assert.equal(T.Engine.isMissing(S, P), false);
  assert.ok(T.Engine.takeCelebrations(P).some(c => c.type === 'party'));
});

test('RF-PAI-04 / RF-DAD-07: week summary matches the history; history keeps 120 days, totals stay', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-14T17:00', 0, { shields: 1 }); // Monday
  for (const e of markAll(T, S, P)) T.Engine.approve(S, e);
  T.at('2026-12-16T13:00'); T.Engine.tick(S); // Tue: shield
  for (const e of markAll(T, S, P)) T.Engine.approve(S, e);
  T.at('2026-12-21T13:00'); T.Engine.tick(S); // Thu, Fri, Sat missed; Sun rest
  const w = T.Engine.weekSummary(S, P, '2026-12-14');
  const sum = S.tasks.reduce((n, tk) => n + tk.stars, 0);
  assert.deepEqual(plain(w), { start: '2026-12-14', end: '2026-12-20', done: 2, shield: 1, rest: 1, missed: 3, tasks: 8, stars: 2 * sum + 20 });
  const stars = P.starsTotal, best = P.bestStreak;
  T.at('2027-04-20T10:00'); T.Engine.tick(S);
  assert.equal(S.log.length, 0);
  assert.equal(S.credits.length, 0);
  assert.equal(Object.keys(P.days).some(d => d < '2026-12-21'), false);
  assert.deepEqual([P.starsTotal, P.bestStreak], [stars, best]);
  assert.equal(T.Engine.backupAge(S), null);
  S.lastBackupAt = '2027-04-10T10:00:00';
  assert.equal(T.Engine.backupAge(S), 10);
});

test('RF-PER-07: gender and look change without touching progress', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 4);
  P.starsTotal = 321; P.inventory.bow = 1;
  const before = plain({ stars: P.starsTotal, inv: P.inventory, pets: P.pets, streak: P.streak });
  assert.equal(T.Engine.setLook(S, P.id, { gender: 'X' }), false);
  assert.equal(T.Engine.setLook(S, P.id, { gender: 'M', avatar: 'boy_2', look: Object.assign({}, P.look, { hair: 'short', eyes: 'green', top: 'nope' }) }), true);
  assert.deepEqual([P.gender, P.avatar, P.look.hair, P.look.eyes, P.look.top], ['M', 'boy_2', 'short', 'green', T.LOOK_PRESETS.boy_2.top]);
  assert.deepEqual(plain({ stars: P.starsTotal, inv: P.inventory, pets: P.pets, streak: P.streak }), before);
});

test('RF-V1-05: rest days per profile override the family ones', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 3); // Wednesday
  const Q = T.Engine.createProfile(S, { name: 'Leo', gender: 'M', avatar: 'boy_1', pet: 'mingau' });
  S.tasks.forEach(tk => tk.profiles.push(Q.id));
  T.Engine.setProfileRestDays(S, P, [3]);
  assert.equal(T.Engine.dayInfo(S, P, '2026-12-16').rest, true);
  assert.equal(T.Engine.dayInfo(S, Q, '2026-12-16').rest, false);
  assert.equal(T.Engine.dayInfo(S, P, '2026-12-20').rest, false, 'own list replaces the family Sunday');
  T.at('2026-12-17T12:30'); T.Engine.tick(S);
  assert.deepEqual([P.days['2026-12-16'], P.streak], ['rest', 3]);
  assert.equal(Q.days['2026-12-16'], 'missed');
  T.Engine.setProfileRestDays(S, P, null);
  assert.equal(T.Engine.dayInfo(S, P, '2026-12-20').rest, true, 'back to the family days');
});

test('RF-V1-07: seasons by date; a themed box brings the season item once, then the normal odds', () => {
  const T = loadEngine();
  const id = d => (T.Engine.season(d) || {}).id || null;
  assert.deepEqual(['2026-12-16', '2026-06-01', '2026-10-12', '2026-10-13', '2026-11-30', '2027-01-01'].map(id),
    ['christmas', 'junina', 'kids', null, null, null]);
  assert.ok(T.SEASONS.every(s => T.ITEM[s.item] && T.ITEM[s.item].rarity === 'seasonal' && !T.CATALOG.includes(T.ITEM[s.item])));
  const { S, P } = setup(T, '2026-12-16T10:00', 0);
  const box = (d, i) => P.pendingBoxes.push({ id: 'b' + i, earnedOn: d, tier: 'gold', streakAt: 14, voucher: false });
  // a box earned out of season never brings a seasonal item, even when forced
  box('2026-11-30', 0);
  T.Engine.forcedRarity = 'seasonal';
  let r = T.Engine.openBox(S, P);
  assert.equal(r.season, null);
  assert.notEqual(r.rarity, 'seasonal');
  // a box earned at Christmas keeps its theme when opened later (2027-01-02)
  T.at('2027-01-02T10:00');
  box('2026-12-20', 1);
  T.RNG.random = () => 0; // inside the season chance
  r = T.Engine.openBox(S, P);
  assert.deepEqual([r.season, r.rarity, r.item, r.duplicate], ['christmas', 'seasonal', 'santa_hat', false]);
  assert.equal(P.inventory.santa_hat, 1);
  assert.equal(P.collected.santa_hat, true);
  assert.equal(T.Engine.slotOf('santa_hat'), 'head');
  // owned → the next themed boxes use the normal odds and never repeat it
  for (let i = 2; i < 30; i++) box('2026-12-2' + (i % 10), i);
  T.RNG.random = Math.random;
  while (P.pendingBoxes.length) {
    r = T.Engine.openBox(S, P);
    assert.notEqual(r.rarity, 'seasonal');
    assert.equal(P.inventory.santa_hat, 1);
  }
});

test('RF-V1-03: achievements are earned once, when reached, in one trophy card', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0, { tasks: 2 });
  assert.deepEqual(plain(P.achievements), {});
  assert.equal(T.Engine.checkAchievements(P).length, 0);
  for (const tk of S.tasks) T.Engine.markDone(S, P, tk.id);
  T.Engine.approveAll(S, P.id);
  assert.deepEqual(plain(Object.keys(P.achievements).sort()), ['first_day', 'first_task']);
  assert.equal(P.achievements.first_task, '2026-12-16');
  const cards = T.Engine.takeCelebrations(P).filter(c => c.type === 'trophy');
  assert.equal(cards.length, 1, 'one card for the achievements earned together');
  assert.deepEqual(plain(cards[0].ids.slice().sort()), ['first_day', 'first_task']);
  // progress values and goals
  P.bestStreak = 7;
  P.stats.boxesOpened = 30;
  T.Engine.checkAchievements(P);
  assert.ok(['streak_3', 'streak_7', 'first_box', 'boxes_30'].every(id => P.achievements[id]));
  assert.equal(P.achievements.streak_30, undefined);
  for (const sp of T.PETS) P.pets[sp.id] = P.pets[sp.id] || { friendship: 0, unlockedAt: '2026-12-16', exclusiveGiven: false };
  T.Engine.addFriendship(S, P, 'capi', 80);
  assert.ok(P.achievements.all_pets && P.achievements.best_friend);
  // never twice
  const n = P.celebrations.length;
  assert.equal(T.Engine.checkAchievements(P).length, 0);
  assert.equal(P.celebrations.length, n);
});

test('RF-V1-02: the family pot fills with task and day stars of every kid, then the prize for all', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0, { tasks: 2 });
  const Q = T.Engine.createProfile(S, { name: 'Leo', gender: 'M', avatar: 'boy_1', pet: 'capi' });
  assert.equal(T.Engine.startPot(S, 123, 'Pizza'), false, 'goal must be one of the options');
  assert.equal(T.Engine.startPot(S, 300, '   '), false, 'prize is required');
  assert.equal(T.Engine.startPot(S, 300, '  Pizza   no sábado '), true);
  assert.deepEqual([S.pot.active, S.pot.goal, S.pot.prize, S.pot.progress, S.pot.round], [true, 300, 'Pizza no sábado', 0, 1]);
  T.Engine.credit(S, P, 50, 'box', 'b1');
  T.Engine.credit(S, Q, 10, 'duplicate', 'cap');
  assert.equal(S.pot.progress, 0, 'boxes and duplicates do not fill the pot');
  T.Engine.credit(S, P, 100, 'task', 't1');
  T.Engine.credit(S, Q, 120, 'task', 't2');
  T.Engine.credit(S, Q, 20, 'day', '2026-12-16');
  assert.deepEqual(plain(S.pot.by), { [P.id]: 100, [Q.id]: 140 });
  assert.equal(S.pot.done, false);
  const before = P.starsTotal;
  T.Engine.credit(S, P, 90, 'task', 't1'); // only 60 fit
  assert.equal(P.starsTotal - before, 90, 'the kid keeps every star');
  assert.deepEqual([S.pot.progress, S.pot.done, S.pot.by[P.id]], [300, true, 160]);
  for (const X of [P, Q]) assert.equal(X.celebrations.filter(c => c.type === 'pot').length, 1, 'a party for each kid');
  T.Engine.credit(S, Q, 50, 'task', 't2');
  assert.equal(S.pot.progress, 300, 'a full pot waits for the prize');
  assert.equal(T.Engine.startPot(S, 500, 'Zoo'), true, 'starting again is the parents choice');
  assert.equal(T.Engine.cancelPot(S), true);
  assert.equal(S.pot.active, false);
  T.Engine.startPot(S, 300, 'Cinema');
  T.Engine.credit(S, P, 300, 'task', 't1');
  assert.equal(T.Engine.deliverPot(S), true);
  assert.deepEqual([S.pot.active, S.pot.progress, S.pot.last.prize, S.pot.round], [false, 0, 'Cinema', 3]);
  assert.equal(T.Engine.deliverPot(S), false);
});

test('RF-PAI-06: the report counts done and planned tasks, days, weekdays and tasks; rates skip today', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-14T17:00', 0); // Monday, 4 tasks
  for (const e of markAll(T, S, P)) T.Engine.approve(S, e);
  T.at('2026-12-15T17:00');
  const tue = markAll(T, S, P);
  T.Engine.approve(S, tue[0]); T.Engine.approve(S, tue[1]);
  T.Engine.retry(S, tue[2], 'again');
  T.at('2026-12-17T13:00'); T.Engine.tick(S); // Wed: nothing; today Thursday
  const R = T.Engine.report(S, [P.id], '2026-12-14', '2026-12-31');
  assert.equal(R.to, '2026-12-17', 'never past today');
  assert.deepEqual(plain(R.days.map(d => [d.done, d.planned])), [[4, 4], [2, 4], [0, 4], [0, 4]]);
  const k = R.totals;
  assert.deepEqual([k.done, k.waiting, k.retry, k.closedDone, k.closedPlanned, k.rate, k.daysDone, k.daysMissed], [6, 1, 1, 6, 12, 0.5, 1, 2]);
  assert.equal(k.stars, P.starsTotal);
  assert.deepEqual(plain(R.weekdays.slice(1, 5).map(w => w.rate)), [1, 0.5, 0, null]);
  assert.deepEqual(plain(R.tasks.map(r => [r.done, r.planned])), [[2, 3], [2, 3], [1, 3], [1, 3]]);
  assert.deepEqual(plain(R.kids[0].status), { '2026-12-14': 'done', '2026-12-15': 'missed', '2026-12-16': 'missed', '2026-12-17': 'today' });
  // a task deleted later still counts on the days it has entries
  const gone = S.tasks[3].id;
  S.tasks = S.tasks.filter(tk => tk.id !== gone);
  const R2 = T.Engine.report(S, [P.id], '2026-12-14', '2026-12-17');
  assert.deepEqual(plain(R2.tasks.find(r => r.id === gone)), { id: gone, title: tue[3].title, icon: tue[3].icon, done: 1, planned: 2, rate: 0.5 });
  assert.equal(R2.totals.closedPlanned, 11);
});

test('RF-TAR-02: templates add ticked tasks, never twice, and respect 20 tasks a day', () => {
  const T = loadEngine();
  T.at('2026-12-14T10:00');
  const { S, P } = withProfile(T);
  const Q = T.Engine.createProfile(S, { name: 'Leo', gender: 'M', avatar: 'boy_1', pet: 'capi' });
  assert.equal(T.Engine.addTemplates(S, { [P.id]: ['a6.bed', 'a6.homework'] }), 2);
  const hw = S.tasks.find(tk => tk.title === T.t('tpl.a6.homework'));
  assert.deepEqual(plain(hw.days), [1, 2, 3, 4, 5], 'school tasks are Monday to Friday');
  assert.equal(T.Engine.templateAdded(S, 'a6.bed', [P.id]), true);
  assert.equal(T.Engine.templateAdded(S, 'a6.bed', [P.id, Q.id]), false);
  // the same template for both: Leo joins the existing task, no copy
  assert.equal(T.Engine.addTemplates(S, { [P.id]: ['a6.bed', 'a6.read'], [Q.id]: ['a6.bed', 'a6.read'] }), 2);
  assert.equal(S.tasks.filter(tk => tk.title === T.t('tpl.a6.bed')).length, 1);
  assert.deepEqual(plain(S.tasks.find(tk => tk.title === T.t('tpl.a6.bed')).profiles), [P.id, Q.id]);
  assert.equal(T.Engine.addTemplates(S, { [P.id]: ['a6.bed'], [Q.id]: ['a6.bed'] }), 0, 'nothing left to add');
  // RN-21: 20 a day at most
  const many = T.TASK_TEMPLATES.filter(x => x.days.includes(3)).map(x => x.id);
  const before = S.tasks.length;
  assert.throws(() => T.Engine.addTemplates(S, { [Q.id]: ['a6.shower'], [P.id]: many }), e => e.limit && e.limit.pid === P.id);
  assert.equal(S.tasks.length, before, 'nothing added when it would go over');
});

test('RF-TAR-02/09: each kid gets their own templates in one go, and a task is given or taken kid by kid', () => {
  const T = loadEngine();
  T.at('2026-12-14T10:00');
  const { S, P } = withProfile(T);
  const kid = name => T.Engine.createProfile(S, { name, gender: 'M', avatar: 'boy_1', pet: 'capi' });
  const Q = kid('Leo'), R = kid('Rui');
  const who = id => plain(S.tasks.find(tk => tk.title === T.t('tpl.' + id)).profiles);
  // three kids, three lists: two share one task, and each has one alone
  assert.equal(T.Engine.addTemplates(S, { [P.id]: ['a6.bed', 'a6.read'], [Q.id]: ['a6.bed', 'a9.dishes'], [R.id]: ['a3.teeth'], ghost: ['a6.teeth'] }), 4);
  assert.deepEqual([who('a6.bed'), who('a6.read'), who('a9.dishes'), who('a3.teeth')], [[P.id, Q.id], [P.id], [Q.id], [R.id]]);
  assert.equal(S.tasks.length, 4, 'nothing for a kid who does not exist');
  // one tap gives the task to a kid, another takes it away; the others keep it, in the order of the family
  const bed = S.tasks.find(tk => tk.title === T.t('tpl.a6.bed'));
  assert.equal(T.Engine.giveTask(S, bed.id, P.id, false), null);
  assert.equal(T.Engine.giveTask(S, bed.id, R.id, true), null);
  assert.deepEqual(plain(bed.profiles), [Q.id, R.id]);
  assert.equal(T.Engine.giveTask(S, bed.id, P.id, true), null);
  assert.equal(T.Engine.giveTask(S, bed.id, P.id, true), null, 'giving twice changes nothing');
  assert.deepEqual(plain(bed.profiles), [P.id, Q.id, R.id]);
  // RN-21: a kid with 20 tasks on a day does not get one more
  for (let i = 0; i < 20; i++) S.tasks.push({ id: 'x' + i, title: 'x' + i, icon: '⭐', stars: 5, days: [1], profiles: [R.id], required: true, trusted: false, order: 90 + i });
  const read = S.tasks.find(tk => tk.title === T.t('tpl.a6.read'));
  assert.deepEqual(plain(T.Engine.giveTask(S, read.id, R.id, true)), { pid: R.id, day: 1 });
  assert.deepEqual(plain(read.profiles), [P.id]);
  // a new task starts for the kid whose list is open, or for everyone
  assert.deepEqual(plain(T.Engine.blankTask(S, Q.id).profiles), [Q.id]);
  assert.equal(T.Engine.blankTask(S).profiles.length, 3);
});

test('RF-JOG-02: tic-tac-toe finds the winner, and the pet takes a win and never loses on hard', () => {
  const T = loadEngine();
  const R = T.GameRules.ttt;
  assert.deepEqual(plain(R.result(['x', 'x', 'x', 'o', 'o', '', '', '', ''])), { winner: 'x', line: [0, 1, 2] });
  assert.equal(R.result(['x', 'o', 'x', 'x', 'o', 'o', 'o', 'x', 'x']).winner, 'draw');
  assert.equal(R.result(['x', '', '', '', 'o', '', '', '', '']), null);
  assert.equal(R.move(['o', 'o', '', 'x', 'x', '', '', '', 'x'], 'o', false, () => 0.99), 2, 'easy still takes the win');
  assert.equal(R.move(['x', 'x', '', '', 'o', '', '', '', ''], 'o', true), 2, 'hard blocks');
  // the pet on hard against every answer of the kid: the kid never wins
  const play = (b, turn) => {
    const r = R.result(b);
    if (r) return r.winner !== 'x';
    if (turn === 'o') { const c = b.slice(); c[R.move(b, 'o', true)] = 'o'; return play(c, 'x'); }
    return b.every((v, i) => v || (() => { const c = b.slice(); c[i] = 'x'; return play(c, 'o'); })());
  };
  assert.equal(play(Array(9).fill(''), 'x'), true);
});

test('RF-JOG-03: checkers with Brazilian rules: compulsory and longest capture, backwards capture, flying king', () => {
  const T = loadEngine();
  const R = T.GameRules.checkers;
  const at = (r, c) => r * 8 + c;
  const start = R.start();
  assert.equal(start.filter(p => p === 'a').length, 12);
  assert.equal(start.filter(p => p === 'b').length, 12);
  assert.equal(R.moves(start, 'a').length, 7, 'seven opening moves');
  // a man captures backwards, and capturing is compulsory
  let b = Array(64).fill('');
  b[at(4, 3)] = 'a'; b[at(5, 4)] = 'b'; b[at(0, 1)] = 'b';
  let ms = R.moves(b, 'a');
  assert.equal(ms.length, 1);
  assert.deepEqual(plain(ms[0]), { from: at(4, 3), to: at(6, 5), path: [at(4, 3), at(6, 5)], caps: [at(5, 4)] });
  // the move that captures more pieces must be played
  b = Array(64).fill('');
  b[at(7, 0)] = 'a'; b[at(6, 1)] = 'b'; b[at(4, 3)] = 'b'; b[at(7, 6)] = 'a'; b[at(6, 7)] = 'b';
  ms = R.moves(b, 'a');
  assert.equal(ms.length, 1);
  assert.deepEqual(plain(ms[0].caps), [at(6, 1), at(4, 3)]);
  assert.equal(R.apply(b, ms[0])[at(3, 4)], 'a');
  // a man on the far row becomes a king, and a king captures from a distance
  b = Array(64).fill('');
  b[at(1, 2)] = 'a';
  assert.equal(R.apply(b, R.moves(b, 'a')[0])[R.moves(b, 'a')[0].to], 'A');
  b = Array(64).fill('');
  b[at(7, 0)] = 'A'; b[at(3, 4)] = 'b';
  ms = R.moves(b, 'a');
  assert.deepEqual(plain(ms.map(m => m.to).sort((x, y) => x - y)), [at(0, 7), at(1, 6), at(2, 5)], 'the king lands on any square after the piece');
  // the pet takes a free piece
  b = Array(64).fill('');
  b[at(2, 1)] = 'b'; b[at(3, 2)] = 'a'; b[at(7, 6)] = 'a';
  assert.deepEqual(plain(R.pick(b, 'b', true).caps), [at(3, 2)]);
});

test('RF-JOG-04: falling blocks turn near walls, lock and clear full rows', () => {
  const T = loadEngine();
  const R = T.GameRules.blocks;
  assert.deepEqual(plain(R.bag(() => 0.5).sort()), ['I', 'J', 'L', 'O', 'S', 'T', 'Z']);
  let board = R.empty(10, 18);
  const p = R.piece('T', 10);
  assert.equal(R.fits(board, p), true);
  assert.equal(R.fits(board, Object.assign({}, p, { x: -1 })), false);
  const t = R.turn(board, Object.assign({}, R.piece('I', 10), { x: -1, y: 4, m: R.rotate(R.piece('I', 10).m) }));
  assert.ok(t && R.fits(board, t), 'a vertical I at the wall still turns');
  board[17] = Array(10).fill(3);
  board[16] = [1, 1, 0, 1, 1, 1, 1, 1, 1, 1];
  const c = R.clear(board);
  assert.equal(c.lines, 1);
  assert.deepEqual(plain(c.board[17]), [1, 1, 0, 1, 1, 1, 1, 1, 1, 1]);
  assert.equal(R.points(4, 2), 1600);
  assert.ok(R.speed(1) > R.speed(5) && R.speed(99) === 120);
});

test('RF-JOG-06: the parents decide when the games open; records keep the best result', () => {
  const T = loadEngine();
  T.at('2026-12-14T10:00');
  const { S, P } = withProfile(T);
  T.Engine.addTemplates(S, { [P.id]: ['a6.bed', 'a6.teeth'] });
  assert.equal(T.Engine.gamesOpen(S, P, '2026-12-14').open, true, 'open by default');
  S.settings.games = 'after';
  assert.deepEqual(plain(T.Engine.gamesOpen(S, P, '2026-12-14')), { open: false, mode: 'after', marked: 0, goal: 2 });
  for (const tk of S.tasks) T.Engine.markDone(S, P, tk.id);
  assert.equal(T.Engine.gamesOpen(S, P, '2026-12-14').open, true, 'marked tasks open the games, before the approval');
  S.settings.games = 'off';
  assert.equal(T.Engine.gamesOpen(S, P, '2026-12-14').open, false);
  assert.equal(T.Engine.recordGame(P, 'blocks', 300, 'high'), true);
  assert.equal(T.Engine.recordGame(P, 'blocks', 200, 'high'), false);
  assert.equal(T.Engine.recordGame(P, 'memory6', 14, 'low'), true);
  assert.equal(T.Engine.recordGame(P, 'memory6', 12, 'low'), true);
  T.Engine.recordGame(P, 'ttt', 'w', 'win');
  T.Engine.recordGame(P, 'ttt', 'd', 'win');
  assert.deepEqual(plain(P.games), { blocks: 300, memory6: 12, ttt: { w: 1, l: 0, d: 1 } });
  assert.equal(T.GameRules.memory.deck(['a', 'b', 'c'], 2, Math.random).length, 4);
});

/* ---------- coins and the shop ---------- */
test('RF-MOE-01/02: playing gives coins and never stars; the games stop giving at the limit of the day', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0);
  const stars = P.starsTotal, E = T.Engine;
  assert.equal(P.coins, T.COINS.start, 'every kid starts with a gift');
  assert.deepEqual(plain(E.gameCoins(P, 'ttt', { win: true })), { coins: 5, today: 5, max: 60 });
  assert.deepEqual([E.gameCoins(P, 'ttt', { win: null }).coins, E.gameCoins(P, 'ttt', { win: false }).coins], [3, 2], 'a draw and a defeat give something too');
  assert.equal(E.gameCoins(P, 'memory', { win: true, value: { pairs: 10, moves: 20 } }).coins, 12);
  assert.equal(E.gameCoins(P, 'bubbles', { win: true, value: 30 }).coins, 8);
  assert.equal(E.gameCoins(P, 'blocks', { win: true, value: 90000 }).coins, T.GAME_COINS_MAX);
  assert.deepEqual(plain(E.gameCoins(P, 'checkers', { win: true })), { coins: 10, today: 60, max: 60 }, 'only what is left of the day');
  assert.equal(E.gameCoins(P, 'checkers', { win: true }).coins, 0);
  assert.equal(P.coins, T.COINS.start + 60);
  let pokes = 0;
  for (let i = 0; i < 9; i++) pokes += E.pokePet(P);
  assert.equal(pokes, T.COINS.pokesPerDay);
  const before = P.coins;
  assert.ok(E.cuddle(S, P, 'capi') > 0);
  assert.equal(E.cuddle(S, P, 'capi'), 0, 'one cuddle a day');
  assert.equal(P.coins - before, T.COINS.cuddle);
  T.at('2026-12-17T09:00');
  assert.deepEqual(plain(E.coinsToday(P)), { today: 0, max: 60 }, 'a new day');
  assert.equal(E.pokePet(P), 1);
  assert.deepEqual([P.starsTotal, S.credits.length], [stars, 0], 'stars come only from tasks');
  for (const id of Object.keys(T.GAME_COINS)) assert.ok(E.gameCoins(Object.assign({}, P, { coinDay: null }), id, { win: false, value: { memory: { pairs: 6 }, boxes: { again: true }, race: 4 }[id] || 0 }).coins > 0, id + ' always gives something');
});

test('RF-MOE-03/04: the shop sells food again and again, the rest once, and never without coins', () => {
  const T = loadEngine();
  const { S, P } = setup(T, '2026-12-16T10:00', 0);
  const E = T.Engine;
  for (const type of ['treat', 'pet', 'avatar', 'decor', 'background']) {
    const shelf = E.shop(type), prices = shelf.map(it => E.price(it.id));
    assert.ok(shelf.length >= 5, type + ' ' + shelf.length);
    assert.deepEqual(prices, prices.slice().sort((a, b) => a - b), 'from the cheapest');
    for (const it of shelf) assert.ok(T.hasKey('item.' + it.id), 'item.' + it.id + ' has a name');
  }
  assert.ok(E.shop('pet').every(it => !it.pet && it.slot), 'nothing that belongs to one pet');
  assert.ok(['neck', 'head', 'back'].every(slot => E.shop('pet').some(it => it.slot === slot)));
  assert.deepEqual([E.price('sticker_gold'), E.price('golden_bell'), E.price('santa_hat'), E.price('nothing')], [null, null, null, null], 'stickers, exclusive and season items are not for sale');
  P.coins = 60;
  assert.deepEqual(plain(E.buy(P, 'carrot_treat')), { ok: true, price: 8 });
  assert.equal(E.buy(P, 'carrot_treat').ok, true);
  assert.deepEqual([P.inventory.carrot_treat, P.coins], [2, 44]);
  assert.equal(E.buy(P, 'hibiscus').ok, true);
  assert.deepEqual([P.coins, E.owns(P, 'hibiscus')], [4, true]);
  assert.deepEqual(plain(E.buy(P, 'hibiscus')), { ok: false, code: 'owned' });
  assert.deepEqual(plain(E.buy(P, 'rocket_pack')), { ok: false, code: 'poor', missing: 346 });
  assert.deepEqual(plain(E.buy(P, 'golden_bell')), { ok: false, code: 'none' });
  assert.equal(P.coins, 4, 'nothing is charged when it does not sell');
  assert.equal(E.giveTreat(S, P, 'capi', 'carrot_treat'), 3);
  assert.equal(T.CATALOG.length, 24, 'the collection is still the 24 of the boxes');
});

test('RF-DAD-06 / RF-MOE-01: data from 1.6.0 gets the first coins, the news of the shop once, and the pet keeps its accessory', () => {
  const T = loadEngine();
  T.at('2026-12-16T10:00');
  const { S, P } = withProfile(T);
  const old = plain(S), p = old.profiles[0];
  for (const k of ['coins', 'coinDay']) delete p[k];
  delete old.familyName;
  Object.assign(p, { starsTotal: 420, inventory: { bowtie: 1, cap: 1, bg_beach: 1 }, equipped: { head: 'cap', pet: 'bowtie', background: 'bg_beach' } });
  const now = T.migrate(old), q = now.profiles[0];
  assert.deepEqual([q.starsTotal, q.coins, now.familyName], [420, T.COINS.start, '']);
  assert.deepEqual(plain(q.equipped), { head: 'cap', background: 'bg_beach', petBack: null, petNeck: 'bowtie', petHead: null });
  assert.deepEqual(plain(T.Engine.notices(q).map(c => [c.type, c.coins])), [['shop', T.COINS.start]]);
  const again = T.migrate(plain(now)).profiles[0];
  assert.equal(T.Engine.notices(again).length, 1, 'the news is given once');
  assert.equal(T.Engine.notices(P).length, 0, 'a new kid sees the shop in the tour');
  assert.equal(T.Engine.setFamilyName(now, '  Família   Silva  '), 'Família Silva');
  assert.equal(T.Engine.setFamilyName(now, 'x'.repeat(80)).length, T.RULES.familyNameMax);
});

/* ---------- 1.9.0: levels, homes and the park (its games are in games.test.mjs) ---------- */
test('RF-NIV-01/02: XP makes levels with coins; the games give it up to the limit of the day; an approved task gives it too', () => {
  const T = loadEngine(), { S, P } = withProfile(T), lv = xp => plain(T.Engine.petLevel(xp));
  T.at('2026-12-16T10:00');
  assert.deepEqual([lv(0), lv(29), lv(30), lv(69), lv(70)], [{ level: 1, into: 0, need: 30 }, { level: 1, into: 29, need: 30 }, { level: 2, into: 0, need: 40 }, { level: 2, into: 39, need: 40 }, { level: 3, into: 0, need: 50 }]);
  assert.deepEqual(lv(999999), { level: 20, into: 0, need: 0 }, 'the last level');
  assert.deepEqual([lv(-5).level, lv('x').level, lv(undefined).level], [1, 1, 1]);
  const coins = P.coins;
  assert.deepEqual(plain(T.Engine.addXp(P, 'capi', 71)), { xp: 71, level: 3, up: 3, coins: 30, toys: ['trampoline', 'splash'] }, 'two levels at once, the coins and the toys of both');
  assert.equal(P.coins, coins + 30);
  assert.deepEqual(plain(T.Engine.addXp(P, 'pintada', 10)), { xp: 0, level: 1, up: 0, coins: 0, toys: [] }, 'a pet the kid does not have');
  assert.deepEqual(plain(T.Engine.addXp(P, 'caramelo', 30)).toys, [], 'a second pet that reaches level 2 opens nothing new');
  P.pets.caramelo.xp = 0;
  assert.equal(T.Engine.bestLevel(P), 3);
  // the games
  let total = 0;
  for (let i = 0; i < 9; i++) total += T.Engine.gameXp(P, 'mingau', 'volley', { win: true }).xp;
  assert.equal(total, T.XP.gamesPerDay);
  assert.equal(P.pets.mingau.xp, 60);
  assert.equal(T.Engine.gameCoins(P, 'volley', { win: true }).coins, 12, 'the coins have their own limit');
  assert.equal(P.coinDay.xp, 60, 'and one does not erase the other');
  T.at('2026-12-17T10:00');
  assert.equal(T.Engine.gameXp(P, 'mingau', 'race', 1).xp, 0, 'without a result there is nothing');
  assert.equal(T.Engine.gameXp(P, 'mingau', 'race', { value: 1 }).xp, 15, 'a new day');
  // the trophies of the games come also after the XP of the day is over
  T.Engine.gameXp(P, 'mingau', 'checkers', { win: true });
  P.coinDay.xp = 60;
  P.games = { race: { w: 5, l: 0, d: 0 } };
  assert.equal(T.Engine.gameXp(P, 'mingau', 'race', { value: 1 }).xp, 0);
  assert.ok(P.achievements.racer);
  // a task
  T.at('2026-12-16T10:00');
  P.activePet = 'caramelo';
  P.pets.caramelo.xp = 27;
  S.tasks.push({ id: 't1', title: 'Escovar', icon: '🪥', stars: 5, days: [0, 1, 2, 3, 4, 5, 6], profiles: [P.id], required: true, trusted: true, order: 0 });
  T.Engine.markDone(S, P, 't1');
  assert.equal(P.pets.caramelo.xp, 32);
  const card = P.celebrations.find(c => c.type === 'level');
  assert.deepEqual([card.pet, card.xp, card.coins], ['caramelo', 2, 15]);
  assert.ok(card.level >= 1 && card.level <= 5, 'an older version can show the card as the one of the friendship');
});

test('RF-CAS-01/02: each pet has its home; what is bought serves all of them; positions stay inside the picture', () => {
  const T = loadEngine(), { S, P } = withProfile(T), E = T.Engine;
  for (const sp of T.PETS) assert.ok(sp.habitat, sp.id);
  assert.equal(E.homeOf(P, 'capi').scene, 'lagoon');
  assert.equal(E.homeOf(P, 'mingau').scene, 'house');
  assert.deepEqual(plain(E.homeOf({ activePet: 'bolinha', equipped: {} }, 'bolinha')), { bg: null, scene: 'caatinga', items: [] }, 'a kid still being created');
  // what every kid has
  assert.equal(E.placeItem(P, 'capi', 'pet_bowl', 30, 12), true);
  assert.equal(E.placeItem(P, 'capi', 'sofa', 50, 12), false, 'not bought yet');
  P.coins = 1000;
  assert.equal(E.buy(P, 'sofa').ok, true);
  assert.equal(E.buy(P, 'sofa').code, 'owned');
  assert.equal(E.buy(P, 'pet_bowl').code, 'none', 'nobody sells what every kid has');
  assert.ok(E.placeItem(P, 'capi', 'sofa', 500, -9) && E.placeItem(P, 'mingau', 'sofa'));
  assert.deepEqual(plain(P.pets.capi.home.items), [['pet_bowl', 30, 12, 0], ['sofa', 100, 1, 0]]);
  assert.deepEqual(plain(P.pets.mingau.home.items), [['sofa', 50, 16, 0]], 'without a place, it goes to the middle');
  E.placeItem(P, 'capi', 'pet_bowl', 40, null, true);
  assert.deepEqual(plain(P.pets.capi.home.items), [['sofa', 100, 1, 0], ['pet_bowl', 40, 12, 1]], 'moved and turned, once each, in front of the others');
  E.takeItem(P, 'capi', 'sofa');
  assert.equal(P.pets.capi.home.items.length, 1);
  // the scenery
  assert.equal(E.setHome(P, 'capi', 'bg_beach'), false, 'the kid does not have it');
  E.give(P, 'bg_beach');
  assert.equal(E.equip(P, 'bg_beach'), true);
  assert.equal(E.homeOf(P, 'capi').scene, 'beach');
  assert.equal(P.equipped.background, 'bg_beach', 'older versions show the same');
  assert.ok(E.isEquipped(P, 'bg_beach'));
  E.setActivePet(P, 'mingau');
  assert.deepEqual([E.homeOf(P, 'mingau').scene, P.equipped.background], ['house', null]);
  E.setHome(P, 'mingau', 'bg_beach');
  E.unequip(P, 'background');
  assert.equal(E.homeOf(P, 'mingau').scene, 'house', 'back to its own place');
  E.setActivePet(P, 'capi');
  assert.equal(E.homeOf(P, 'capi').scene, 'beach');
  // the limit, and what comes from a file
  for (const it of T.ITEMS.filter(x => x.type === 'decor')) { E.give(P, it.id); E.placeItem(P, 'capi', it.id); }
  assert.equal(P.pets.capi.home.items.length, T.HOME_RULES.max);
  P.pets.capi.home = { bg: 'nada', items: [['sofa', 'x', null, 5], ['sofa', 1, 1], ['bow', 1, 1], 'lixo', null, ['kite', 20, 1]] };
  const Q = T.normalizeProfile(plain(P));
  assert.deepEqual(plain(Q.pets.capi.home), { bg: 'bg_beach', items: [['sofa', 50, 16, 1], ['kite', 20, 34, 0]] });
  assert.ok(S);
});

test('RF-CAS-01 / RF-DAD-06: data from 1.8.0 keeps the house of the companion; what an older version drops comes back', () => {
  const T = loadEngine(), { P } = withProfile(T), old = plain(P);
  for (const k of Object.keys(old.pets)) { delete old.pets[k].home; delete old.pets[k].xp; }
  old.pets.bicudo = { friendship: 30, unlockedAt: '2026-01-01', exclusiveGiven: false };
  const A = T.normalizeProfile(plain(old));
  assert.deepEqual([A.pets.capi.home.bg, A.pets.mingau.home.bg, A.pets.bicudo.home.bg], ['house', null, null], 'the kid finds the same house');
  assert.deepEqual([A.pets.bicudo.xp, A.pets.bicudo.friendship, A.news, P.news], [0, 30, 'park', undefined], 'the news are for who already played');
  assert.deepEqual(plain(T.normalizeProfile(plain(A))), plain(A), 'opening again changes nothing');
  const beach = Object.assign(plain(old), { activePet: 'bicudo', inventory: { bg_beach: 1 }, equipped: { background: 'bg_beach' } });
  const B = T.normalizeProfile(beach);
  assert.deepEqual([B.pets.bicudo.home.bg, B.pets.capi.home.bg, B.equipped.background], ['bg_beach', null, 'bg_beach']);
  // this kid played for a while on a device with 1.8.0: it drops the items it does not know, and changes the background its way
  B.coins = 500;
  T.Engine.buy(B, 'kite');
  T.Engine.buy(B, 'bg_lagoon');
  T.Engine.placeItem(B, 'bicudo', 'kite');
  T.Engine.setHome(B, 'capi', 'bg_lagoon');
  const back = plain(B);
  delete back.inventory.kite;
  delete back.inventory.bg_lagoon;
  back.equipped.background = null;
  const C = T.normalizeProfile(back);
  assert.deepEqual([C.inventory.kite, C.inventory.bg_lagoon, C.coins], [1, 1, B.coins]);
  assert.equal(C.pets.capi.home.bg, 'bg_lagoon');
  const D = T.normalizeProfile(Object.assign(plain(C), { activePet: 'capi', equipped: Object.assign(plain(C.equipped), { background: null }) }));
  assert.deepEqual([D.pets.capi.home.bg, D.equipped.background], ['bg_lagoon', 'bg_lagoon'], 'a scenery that the older version does not know stays');
  assert.equal(C.pets.bicudo.home.items.length, 1);
  assert.equal(C.pets.bicudo.home.bg, 'house');
});

test('RF-PAR-01/02: a toy gives XP and a coin once a day; the levels of the pets open the others', () => {
  const T = loadEngine(), { P } = withProfile(T), E = T.Engine;
  T.at('2026-12-16T10:00');
  const coins = P.coins;
  assert.deepEqual(plain(E.playToy(P, 'capi', 'swing')), { xp: 3, level: 1, up: 0, coins: 0, toys: [], coin: 1 });
  assert.equal(E.playToy(P, 'capi', 'swing'), null);
  assert.deepEqual([P.coins, P.pets.capi.xp, plain(E.parkToday(P))], [coins + 1, 3, ['swing']]);
  assert.equal(E.playToy(P, 'capi', 'carousel'), null, 'closed');
  P.pets.mingau.xp = 5000;
  for (const x of T.PARK_TOYS) assert.ok(E.toyOpen(P, x.id), x.id + ': any pet of the kid opens it');
  for (const x of T.PARK_TOYS) E.playToy(P, 'capi', x.id);
  assert.ok(P.achievements.park_day);
  T.at('2026-12-17T10:00');
  assert.equal(E.parkToday(P).length, 0);
  assert.ok(E.playToy(P, 'capi', 'swing'));
});
