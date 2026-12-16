'use strict';
/* Boxes and items: opening (RF-CX-03..06, RN-10..RN-13, RN-18), vouchers (RF-CX-07, RN-14) and equipping (RF-ITM-03, RF-ITM-04). */

const EQUIP_SLOT = { avatar: 'head', pet: 'pet', background: 'background' };
Engine.owns = (P, id) => (P.inventory[id] || 0) > 0;
/** Items a box can give. Seasonal items join while their season is on (RF-V1-07). */
Engine.boxItems = () => CATALOG.concat(Engine.seasonItems ? Engine.seasonItems() : []);
/** RN-12: within the rarity drawn, the unique items not owned yet plus the treats (consumables). */
Engine.boxPool = (P, rarity) => Engine.boxItems().filter(it => it.rarity === rarity && (it.type === 'treat' || !Engine.owns(P, it.id)));
Engine.tier = id => TIERS.find(x => x.id === id) || TIERS[0];

/** Opens the oldest saved box: stars in the tier range + 1 item by the tier odds; a repeated item becomes stars. */
Engine.openBox = (S, P) => {
  if (!P.pendingBoxes.length) return null;
  P.pendingBoxes.sort((a, b) => (a.earnedOn < b.earnedOn ? -1 : a.earnedOn > b.earnedOn ? 1 : 0)); // RN-18
  const box = P.pendingBoxes.shift();
  const tier = Engine.tier(box.tier);
  // the test mode can force the rarity of the next box (RF-DEV-02)
  const rarity = Engine.forcedRarity && DUPLICATE_STARS[Engine.forcedRarity] ? Engine.forcedRarity : weightedPick(tier.odds);
  Engine.forcedRarity = null;
  const res = { box, tier: tier.id, stars: 0, item: null, rarity, duplicate: false, dupStars: 0, voucher: null };
  // RN-03: the multiplier does not change boxes nor duplicates
  res.stars = Engine.credit(S, P, randInt(tier.stars[0], tier.stars[1]), 'box', box.id);
  const pool = Engine.boxPool(P, res.rarity);
  if (pool.length) {
    res.item = pick(pool).id;
    P.inventory[res.item] = (P.inventory[res.item] || 0) + 1;
    P.collected[res.item] = true;
  } else {
    res.duplicate = true;
    res.item = pick(Engine.boxItems().filter(it => it.rarity === res.rarity)).id;
    res.dupStars = Engine.credit(S, P, DUPLICATE_STARS[res.rarity], 'duplicate', res.item);
  }
  if (box.voucher) res.voucher = Engine.grantVoucher(S, P, box);
  P.stats.boxesOpened++;
  P.lastBox = { at: Dates.stamp(), tier: res.tier, item: res.item, duplicate: res.duplicate };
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
