'use strict';
/* Saved state, normalization, migrations and localStorage (RF-DAD-01, RF-DAD-06, RNF-03, RNF-10).
 * Everything lives in this device's localStorage under one key (RNF-03); the optional online family (core/sync.js)
 * copies it, encrypted, to the family's other devices. */

function defaultSettings() {
  return { dayGoal: 'all', dayGoalPrev: 'all', dayGoalFrom: null, restDays: [0], starMultiplier: 1, sound: true, music: false, lang: null, games: 'on' };
}
function newState() {
  return {
    version: APP.version, createdAt: Dates.stamp(), pinHash: null, pinSalt: null, securityQuestion: null, securityAnswerHash: null,
    familyName: '', settings: defaultSettings(), rewards: [], lastSeenDate: null, lastBackupAt: null,
    profiles: [], tasks: [], log: [], credits: [],
    pot: { active: false, goal: 500, prize: '', progress: 0, round: 0, done: false, doneAt: null, by: {}, last: null },
    pinFails: 0, pinLockUntil: 0, clockWarning: null, storageError: false,
    cloud: null, // online family (Sync): code, versions, which kids play on other devices
  };
}
function profileDefaults() {
  return {
    id: makeId('p'), name: '', gender: 'F', avatar: 'girl_1', look: null, activePet: 'capi', pets: {},
    starsTotal: 0, coins: COINS.start, coinDay: null, streak: 0, bestStreak: 0, shields: 0, base: null, days: {},
    equipped: {}, inventory: {}, collected: {}, vouchers: [], pendingBoxes: [], celebrations: [],
    lastPetCareDate: null, petCare: {}, lastApprovedDate: null,
    stats: { tasksApproved: 0, boxesOpened: 0, daysCompleted: 0 }, achievements: {}, restDays: null, tutorialDone: false, games: {}, createdAt: Dates.stamp(),
    potRound: null, // the family pot round whose party this kid already had
  };
}

/** Fills missing fields and drops unknown ids, so old or hand-edited data still loads. */
function normalizeProfile(p) {
  const o = Object.assign(profileDefaults(), p);
  const created = String(o.createdAt || Dates.stamp()).slice(0, 10);
  // each item goes to its place: the early GDD draft had a list, and until 1.6.0 the pet had one place only ('pet')
  const worn = Object.values(o.equipped || {});
  o.equipped = Object.fromEntries(EQUIP_SLOTS.map(slot => [slot, null]));
  for (const id of worn) if (Engine.slotOf(id)) o.equipped[Engine.slotOf(id)] = id;
  o.pets = Object.assign({}, o.pets || {});
  const before = Object.values(o.pets), homes = before.some(x => x && x.home);
  for (const sp of PETS) if (sp.starter && !o.pets[sp.id]) o.pets[sp.id] = newPet(created);
  for (const k of Object.keys(o.pets)) {
    if (!PET[k]) { delete o.pets[k]; continue; }
    o.pets[k] = Object.assign(newPet(created), o.pets[k]);
    o.pets[k].friendship = clamp(Number(o.pets[k].friendship) || 0, 0, FRIENDSHIP.max);
    o.pets[k].xp = Math.max(0, Math.floor(Number(o.pets[k].xp) || 0));
    o.pets[k].home = normalizeHome(o.pets[k].home);
  }
  if (!o.pets[o.activePet]) o.activePet = Object.keys(o.pets)[0];
  if (!LOOK_PRESETS[o.avatar]) o.avatar = AVATARS[o.gender === 'M' ? 'M' : 'F'][0];
  o.look = normalizeLook(o.look, o.avatar);
  const inv = {};
  for (const [k, v] of Object.entries(o.inventory || {})) if (ITEM[k] && Number(v) > 0) inv[k] = Math.floor(Number(v));
  o.inventory = inv;
  o.collected = Object.assign({}, o.collected && typeof o.collected === 'object' ? o.collected : {});
  for (const k of Object.keys(inv)) o.collected[k] = true; // "X of 24" counts what was ever found
  // a version from before the homes drops their things from the backpack, but not from here: they come back (they are never spent)
  for (const k of Object.keys(o.collected)) if (ITEM[k] && ['decor', 'background'].includes(ITEM[k].type)) inv[k] = inv[k] || 1;
  for (const slot of EQUIP_SLOTS) if (!inv[o.equipped[slot]]) o.equipped[slot] = null;
  // RF-CAS-01: until 1.8.0 there was one house for all the pets. The companion keeps it, and the others go to the place where they
  // live. The two only differ when a version from before the homes changed the background of this kid: what was chosen there stays.
  // (It has no background when ours is one of the new ones, `shop`: that is not a choice, it does not know them)
  const home = o.pets[o.activePet].home, bg = o.equipped.background, ours = home.bg === 'house' ? null : home.bg;
  if (before.length && (!homes || (bg !== ours && (bg || !ITEM[ours].shop)))) home.bg = bg || 'house';
  if (before.length) Engine.syncHome(o);
  if (before.length && !homes) o.news = 'park'; // a card in the house tells what is new, once
  o.stats = Object.assign({ tasksApproved: 0, boxesOpened: 0, daysCompleted: 0 }, o.stats || {});
  for (const k of ['starsTotal', 'coins', 'streak', 'bestStreak', 'shields']) o[k] = Math.max(0, Math.floor(Number(o[k]) || 0));
  if (o.reached7 && o.bestStreak < RULES.legendaryStreak) o.bestStreak = RULES.legendaryStreak;
  delete o.reached7; delete o.lastBoxDate; delete o.lastSeenDate;
  if (!o.base || !o.base.date) o.base = { date: Dates.add(created, -1), streak: o.streak, shields: o.shields };
  if (!o.lastApprovedDate) o.lastApprovedDate = created;
  for (const k of ['vouchers', 'pendingBoxes', 'celebrations']) if (!Array.isArray(o[k])) o[k] = [];
  for (const k of ['days', 'petCare', 'achievements']) if (!o[k] || typeof o[k] !== 'object') o[k] = {};
  // RF-MOE-01: a kid from before the shop gets the first coins and the news
  if (p.coins == null && p.starsTotal != null) o.celebrations = o.celebrations.concat({ id: makeId('c'), at: Dates.stamp(), type: 'shop', coins: COINS.start });
  return o;
}
function normalizeState(s) {
  const out = Object.assign(newState(), s);
  out.settings = Object.assign(defaultSettings(), s.settings || {});
  if (!Array.isArray(out.settings.restDays)) out.settings.restDays = [0];
  out.rewards = (Array.isArray(s.rewards) ? s.rewards : []).map((r, i) =>
    typeof r === 'string' ? { id: 'r' + (i + 1), text: r, active: true } : Object.assign({ id: makeId('r'), text: '', active: true }, r));
  out.profiles = (Array.isArray(s.profiles) ? s.profiles : []).map(normalizeProfile);
  out.tasks = (Array.isArray(s.tasks) ? s.tasks : []).map((tk, i) => Object.assign(
    { id: makeId('t'), title: '', icon: '⭐', stars: 10, days: PACK_DAYS.slice(), profiles: [], required: true, trusted: false, order: i }, tk));
  out.log = (Array.isArray(s.log) ? s.log : []).filter(e => e && e.date && e.profile);
  out.credits = Array.isArray(s.credits) ? s.credits : [];
  out.pot = Object.assign(newState().pot, s.pot || {});
  if (!out.pot.by || typeof out.pot.by !== 'object') out.pot.by = {};
  Engine.setFamilyName(out, out.familyName);
  out.cloud = s.cloud && typeof s.cloud === 'object' && s.cloud.family ? s.cloud : null;
  if (out.cloud) Sync.updated(out.cloud);
  out.version = APP.version;
  return out;
}

/* RF-DAD-06: migrations run in order, from the saved version up to APP.version. */
const LEGACY_ITEM_IDS = { // Portuguese ids of the GDD draft → current ids
  laco: 'bow', bone: 'cap', osso: 'bone_treat', petisco_fruta: 'fruit_treat', lenco_amarelo: 'yellow_kerchief', fundo_quarto: 'bg_bedroom',
  fig_capi: 'sticker_capi', fig_estrela: 'sticker_star', palha: 'straw_hat', oculos: 'sunglasses', coleira: 'red_collar', gravatinha: 'bowtie',
  fundo_quintal: 'bg_backyard', fundo_praia: 'bg_beach', petisco_especial: 'special_treat', fig_tucano: 'sticker_toucan', coroa: 'flower_crown',
  capa: 'hero_cape', chapeu_festa: 'party_hat', fundo_amazonia: 'bg_amazon', fig_dourada: 'sticker_gold', tiara: 'royal_tiara', asas: 'butterfly_wings', fundo_noite: 'bg_night',
};
const LEGACY_AVATARS = { menina_1: 'girl_1', menina_2: 'girl_2', menina_3: 'girl_3', menino_1: 'boy_1', menino_2: 'boy_2', menino_3: 'boy_3' };
const MIGRATIONS = {
  0(s) { // GDD v0.2 draft model → v1
    const mapId = id => LEGACY_ITEM_IDS[id] || id;
    for (const p of s.profiles || []) {
      if (p.lastSeenDate && (!s.lastSeenDate || p.lastSeenDate > s.lastSeenDate)) s.lastSeenDate = p.lastSeenDate;
      if (LEGACY_AVATARS[p.avatar]) p.avatar = LEGACY_AVATARS[p.avatar];
      if (Array.isArray(p.equipped)) p.equipped = p.equipped.map(mapId);
      if (p.inventory) p.inventory = Object.fromEntries(Object.entries(p.inventory).map(([k, v]) => [mapId(k), v]));
    }
    s.version = 1;
    return s;
  },
};
function migrate(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('invalid structure');
  let s = clone(raw);
  let v = Number(s.version) || 0;
  if (v > APP.version) throw new Error('backup from a newer app version');
  while (v < APP.version) { s = MIGRATIONS[v](s); v = Number(s.version); }
  return normalizeState(s);
}

const Store = {
  available: true,
  load() {
    let raw = null;
    try { raw = localStorage.getItem(APP.storageKey); } catch (e) { this.available = false; return null; }
    if (!raw) return null;
    try { return migrate(JSON.parse(raw)); }
    catch (e) { // keep the unreadable copy aside before anything overwrites it
      try { localStorage.setItem(APP.storageKey + '_unreadable_' + Date.now(), raw); } catch (_) { /* no space */ }
      return null;
    }
  },
  /** RNF-10: saves the whole state; a storage error becomes a warning for the parents. */
  save(S) {
    try { localStorage.setItem(APP.storageKey, JSON.stringify(S)); S.storageError = false; return true; }
    catch (e) { S.storageError = true; return false; }
  },
  clear() { try { localStorage.removeItem(APP.storageKey); } catch (e) { /* nothing to clear */ } },
};
