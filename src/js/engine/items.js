'use strict';
/* Boxes and items: opening (RF-CX-03..06, RN-10..RN-13, RN-18), vouchers (RF-CX-07, RN-14) and equipping (RF-ITM-03, RF-ITM-04). */

const EQUIP_SLOT = { avatar: 'head', pet: 'pet', background: 'background' };
Engine.owns = (P, id) => (P.inventory[id] || 0) > 0;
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

/** Opens the oldest saved box: stars in the tier range + 1 item by the tier odds; a repeated item becomes stars. */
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
  const rarity = seasonal ? 'seasonal' : forced && DUPLICATE_STARS[forced] ? forced : weightedPick(tier.odds);
  const res = { box, tier: tier.id, season: season ? season.id : null, stars: 0, item: null, rarity, duplicate: false, dupStars: 0, voucher: null };
  // RN-03: the multiplier does not change boxes nor duplicates
  res.stars = Engine.credit(S, P, randInt(tier.stars[0], tier.stars[1]), 'box', box.id);
  const pool = seasonal ? [ITEM[seasonal]] : Engine.boxPool(P, res.rarity);
  if (pool.length) {
    res.item = pick(pool).id;
    P.inventory[res.item] = (P.inventory[res.item] || 0) + 1;
    P.collected[res.item] = true;
  } else {
    res.duplicate = true;
    res.item = pick(CATALOG.filter(it => it.rarity === res.rarity)).id;
    res.dupStars = Engine.credit(S, P, DUPLICATE_STARS[res.rarity], 'duplicate', res.item);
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
Engine.slotOf = id => (ITEM[id] ? EQUIP_SLOT[ITEM[id].type] || null : null);
/** 1 accessory on the character, 1 on the companion and 1 background. Replaces what was in the slot. */
Engine.equip = (P, id) => {
  const slot = Engine.slotOf(id);
  if (!slot || !Engine.owns(P, id)) return false;
  P.equipped[slot] = id;
  return true;
};
Engine.unequip = (P, slot) => { if (slot in P.equipped) P.equipped[slot] = null; };
Engine.isEquipped = (P, id) => Object.values(P.equipped).includes(id);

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
/** The multiplier changes only future credits (tasks and day bonus; never boxes nor duplicates, RN-03). */
Engine.setMultiplier = (S, m) => {
  if (!RULES.multipliers.includes(Number(m))) return false;
  S.settings.starMultiplier = Number(m);
  return true;
};
