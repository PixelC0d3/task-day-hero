'use strict';
/* Boxes and items: opening (RF-CX-03..06, RN-10..RN-13, RN-18), vouchers (RF-CX-07, RN-14) and equipping (RF-ITM-03, RF-ITM-04). */

/* What the kid wears, the scenery of the house, and the companion's three places (in drawing order). */
const PET_SLOTS = { back: 'petBack', neck: 'petNeck', head: 'petHead' };
const EQUIP_SLOTS = ['head', 'background', ...Object.values(PET_SLOTS)];
Engine.owns = (P, id) => (P.inventory[id] || 0) > 0 || !!(ITEM[id] && ITEM[id].free);
/** Puts one in the backpack; `collected` remembers what was ever had. */
Engine.give = (P, id) => { P.inventory[id] = (P.inventory[id] || 0) + 1; P.collected[id] = true; };
/** RN-12: within the rarity drawn, the unique items not owned yet plus the treats (consumables). */
Engine.boxPool = (P, rarity) => CATALOG.filter(it => it.rarity === rarity && (it.type === 'treat' || !Engine.owns(P, it.id)));
Engine.tier = id => TIERS.find(x => x.id === id) || TIERS[0];

/* ---------- seasonal events (RF-V1-07) ---------- */
/** The season on at a date ('YYYY-MM-DD'), or null. */
Engine.season = (ymd = Dates.today()) => {
  const md = String(ymd || '').slice(5, 10);
  return SEASONS.find(s => md >= s.from && md <= s.to) || null;
};
/** The season of a saved box: the one on the day it was earned (it keeps its theme when opened later). */
Engine.boxSeason = box => (box ? Engine.season(box.earnedOn) : null);

/** Opens the oldest saved box: coins in the tier range + 1 item by the tier odds; a repeated item becomes coins. */
Engine.openBox = (S, P) => {
  if (!P.pendingBoxes.length) return null;
  P.pendingBoxes.sort((a, b) => (a.earnedOn < b.earnedOn ? -1 : a.earnedOn > b.earnedOn ? 1 : 0)); // RN-18
  const box = P.pendingBoxes.shift();
  const tier = Engine.tier(box.tier);
  // the test mode can force the rarity of the next box (RF-DEV-02)
  const forced = Engine.forcedRarity;
  Engine.forcedRarity = null;
  // RF-V1-07: a themed box may bring the season item, once per kid
  const season = Engine.boxSeason(box);
  const seasonal = season && !Engine.owns(P, season.item) && (forced === 'seasonal' || (!forced && RNG.random() < RULES.seasonChance)) ? season.item : null;
  const rarity = seasonal ? 'seasonal' : forced && DUPLICATE_COINS[forced] ? forced : weightedPick(tier.odds);
  const res = { box, tier: tier.id, season: season ? season.id : null, coins: 0, item: null, rarity, duplicate: false, dupCoins: 0, voucher: null };
  res.coins = Engine.earnCoins(P, randInt(tier.coins[0], tier.coins[1])); // RF-MOE-01: stars come only from tasks
  const pool = seasonal ? [ITEM[seasonal]] : Engine.boxPool(P, res.rarity);
  if (pool.length) {
    res.item = pick(pool).id;
    Engine.give(P, res.item);
  } else {
    res.duplicate = true;
    res.item = pick(CATALOG.filter(it => it.rarity === res.rarity)).id;
    res.dupCoins = Engine.earnCoins(P, DUPLICATE_COINS[res.rarity]);
  }
  if (box.voucher) res.voucher = Engine.grantVoucher(S, P, box);
  P.stats.boxesOpened++;
  P.lastBox = { at: Dates.stamp(), tier: res.tier, item: res.item, duplicate: res.duplicate };
  Engine.checkAchievements(P);
  return res;
};

/** RN-14: a voucher drawn among the parents' active rewards. Empty list → no voucher. */
Engine.grantVoucher = (S, P, box) => {
  const active = S.rewards.filter(r => r.active && String(r.text || '').trim());
  if (!active.length) return null;
  const r = pick(active);
  const v = { id: makeId('v'), text: r.text, reward: r.id, earnedOn: box.earnedOn, used: false, usedAt: null };
  P.vouchers.push(v);
  return v;
};

/* ---------- equipping (RF-ITM-03, RF-ITM-04) ---------- */
Engine.slotOf = id => {
  const it = ITEM[id];
  return (it && { avatar: 'head', background: 'background', pet: PET_SLOTS[it.slot] }[it.type]) || null;
};
/** 1 accessory on the character, 1 background in the home of the companion and, on it, 1 in each place: back, neck and head. Replaces what was there. */
Engine.equip = (P, id) => {
  const slot = Engine.slotOf(id);
  if (!slot || !Engine.owns(P, id)) return false;
  if (slot === 'background') return Engine.setHome(P, P.activePet, id);
  P.equipped[slot] = id;
  return true;
};
Engine.unequip = (P, slot) => { if (slot === 'background') Engine.setHome(P, P.activePet, null); else if (slot in P.equipped) P.equipped[slot] = null; };
Engine.isEquipped = (P, id) => Object.values(P.equipped).includes(id);
/** What the companion wears now, in drawing order, without what belongs to another pet. */
Engine.petWear = P => Object.values(PET_SLOTS).map(slot => (P.equipped || {})[slot]).filter(id => ITEM[id] && (!ITEM[id].pet || ITEM[id].pet === P.activePet));

/* ---------- rewards list, vouchers and multiplier (RF-PAI-03, RF-ITM-06) ---------- */
Engine.addReward = (S, text) => {
  const v = String(text || '').replace(/\s+/g, ' ').trim();
  if (!v || v.length > RULES.rewardTextMax) return null;
  const r = { id: makeId('r'), text: v, active: true };
  S.rewards.push(r);
  return r;
};
Engine.toggleReward = (S, id) => { const r = S.rewards.find(x => x.id === id); if (r) r.active = !r.active; return r; };
/** Vouchers already earned keep their own text. */
Engine.removeReward = (S, id) => { S.rewards = S.rewards.filter(x => x.id !== id); };
/** Only the parents mark a voucher as used. */
Engine.useVoucher = (S, profileId, voucherId) => {
  const P = Engine.profile(S, profileId);
  const v = P && P.vouchers.find(x => x.id === voucherId);
  if (!v || v.used) return false;
  v.used = true;
  v.usedAt = Dates.stamp();
  return true;
};
/** The multiplier changes only future stars (tasks and day bonus); coins do not change (RN-03). */
Engine.setMultiplier = (S, m) => {
  if (!RULES.multipliers.includes(Number(m))) return false;
  S.settings.starMultiplier = Number(m);
  return true;
};
