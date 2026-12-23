'use strict';
/* The life of the pets outside the tasks: levels (RF-NIV), the home of each one (RF-CAS) and the park (RF-PAR). */

/** A pet that just arrived. */
const newPet = day => ({ friendship: 0, xp: 0, unlockedAt: day, exclusiveGiven: false, home: { bg: null, items: [] } });

/* ---------- levels ---------- */
/** { level, into, need }: the level that some XP makes, how much of the next one is done and how much it takes (0 on the last level). */
Engine.petLevel = xp => {
  let level = 1, into = Math.max(0, Math.floor(xp) || 0);
  while (level < PET_LEVELS.max && into >= PET_LEVELS.step(level)) into -= PET_LEVELS.step(level++);
  return level < PET_LEVELS.max ? { level, into, need: PET_LEVELS.step(level) } : { level, into: 0, need: 0 };
};
Engine.levelOf = (P, petId) => Engine.petLevel((P.pets[petId] || {}).xp).level;
/** The highest level among the pets of the kid: it opens the toys of the park, whoever the companion is. */
Engine.bestLevel = P => Math.max(1, ...Object.values(P.pets).map(p => Engine.petLevel(p.xp).level));
/** Gives XP to a pet, and the coins of each level it reaches. up = the new level, or 0; toys = the ones of the park that it opens. */
Engine.addXp = (P, petId, n) => {
  const ps = P.pets[petId], xp = ps ? Math.max(0, Math.round(n) || 0) : 0, before = Engine.levelOf(P, petId), best = Engine.bestLevel(P);
  if (xp) ps.xp = (ps.xp || 0) + xp;
  const level = Engine.levelOf(P, petId), coins = Engine.earnCoins(P, (level - before) * PET_LEVELS.coins);
  if (xp) Engine.checkAchievements(P);
  return { xp, level, up: level > before ? level : 0, coins, toys: PARK_TOYS.filter(x => x.level > best && x.level <= level).map(x => x.id) };
};
/** The end of a game: as much XP as the game is worth in coins, up to the limit of the day. */
Engine.gameXp = (P, petId, id, result) => {
  const day = coinDay(P), got = Engine.addXp(P, petId, Math.min(Engine.gameWorth(id, result), XP.gamesPerDay - (day.xp || 0)));
  P.coinDay = Object.assign({}, coinDay(P), { xp: (day.xp || 0) + got.xp });
  if (!got.xp) Engine.checkAchievements(P); // the trophies of the games come also after the limit of the day
  return got;
};

/* ---------- the home of each pet ---------- */
/* P.pets[id].home = { bg, items }. bg: null = the place where the animal lives, 'house', or a background of the kid.
 * items: [item, x, y, flip]: the middle in % of the width and the base in pixels of the art, so it fits any screen. */
const homeNumber = (v, [lo, hi], to) => clamp(Math.round(Number.isFinite(parseFloat(v)) ? +v : to), lo, hi);
const homeItem = (id, x, y, flip) => {
  const range = HOME_RULES[ITEM[id].place];
  return [id, homeNumber(x, [0, 100], 50), homeNumber(y, range, Math.round((range[0] + range[1]) / 2)), flip ? 1 : 0];
};
/** Keeps only what makes sense. */
function normalizeHome(h) {
  const seen = {}, bg = h && (h.bg === 'house' || (ITEM[h.bg] && ITEM[h.bg].type === 'background')) ? h.bg : null;
  const items = (h && Array.isArray(h.items) ? h.items : []).filter(x => Array.isArray(x) && ITEM[x[0]] && ITEM[x[0]].type === 'decor' && !seen[x[0]] && (seen[x[0]] = 1));
  return { bg, items: items.slice(0, HOME_RULES.max).map(x => homeItem(...x)) };
}
/** { bg, scene, items } of a pet, without what the kid does not have. P may be a kid still being created, with no pets. */
Engine.homeOf = (P, petId) => {
  const h = ((P.pets || {})[petId] || {}).home || { bg: null, items: [] }, own = h.bg === 'house' || (h.bg && Engine.owns(P, h.bg)) ? h.bg : null;
  return { bg: own, scene: own === 'house' ? 'house' : own ? ITEM[own].scene : PET[petId].habitat, items: h.items.filter(x => Engine.owns(P, x[0])) };
};
/** The versions before the homes had one background only, P.equipped.background: it stays as the one of the companion. */
Engine.syncHome = P => { const bg = Engine.homeOf(P, P.activePet).bg; P.equipped.background = bg === 'house' ? null : bg; };
/** The scenery of a home: null = where the animal lives, 'house', or a background that the kid has. */
Engine.setHome = (P, petId, bg) => {
  if (!P.pets[petId] || (bg && bg !== 'house' && !(ITEM[bg] && ITEM[bg].type === 'background' && Engine.owns(P, bg)))) return false;
  P.pets[petId].home.bg = bg || null;
  Engine.syncHome(P);
  return true;
};
/** Puts something in a home, or moves it. One purchase is enough for all the homes; each home takes one of each thing. */
Engine.placeItem = (P, petId, id, x, y, flip) => {
  const ps = P.pets[petId], it = ITEM[id];
  if (!ps || !it || it.type !== 'decor' || !Engine.owns(P, id)) return false;
  const list = ps.home.items, at = list.findIndex(i => i[0] === id);
  if (at < 0 && list.length >= HOME_RULES.max) return false;
  const old = at < 0 ? [] : list.splice(at, 1)[0];
  list.push(homeItem(id, x == null ? old[1] : x, y == null ? old[2] : y, flip == null ? old[3] : flip)); // the last one touched goes in front
  Engine.checkAchievements(P);
  return true;
};
Engine.takeItem = (P, petId, id) => { const h = P.pets[petId] && P.pets[petId].home; if (h) h.items = h.items.filter(i => i[0] !== id); };

/* ---------- the park ---------- */
/** The toys the kid already played with today. */
Engine.parkToday = P => (P.parkDay && P.parkDay.date === Dates.today() ? P.parkDay.toys : []);
Engine.toyOpen = (P, id) => Engine.bestLevel(P) >= PARK_TOYS.find(x => x.id === id).level;
/** A toy, the first time in the day: XP for the pet and 1 coin. null = nothing more today (playing goes on). */
Engine.playToy = (P, petId, id) => {
  const done = Engine.parkToday(P);
  if (done.includes(id) || !Engine.toyOpen(P, id)) return null;
  P.parkDay = { date: Dates.today(), toys: done.concat(id) };
  const coin = Engine.earnCoins(P, 1);
  return Object.assign(Engine.addXp(P, petId, XP.perToy), { coin });
};
