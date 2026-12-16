'use strict';
/* T15 · Backpack: tabs, rarity border, quantity, equipped mark, "?" for items not found yet, "X of 24" (RF-ITM-01..03, RF-ITM-06). */

const BAG_TABS = [
  ['acc', '🎀', it => it.type === 'avatar' || it.type === 'pet'],
  ['bg', '🖼️', it => it.type === 'background'],
  ['treat', '🦴', it => it.type === 'treat'],
  ['sticker', '⭐', it => it.type === 'sticker'],
  ['voucher', '🎟️', null],
];
function bagCell(P, it) {
  const owned = Engine.owns(P, it.id);
  const seen = owned || P.collected[it.id];
  const n = P.inventory[it.id] || 0;
  if (!seen) return '<div class="cell unknown r-' + it.rarity + '" aria-label="' + t('bag.unknown') + '"><span>?</span></div>';
  return '<button class="cell r-' + it.rarity + (owned ? '' : ' used') + (Engine.isEquipped(P, it.id) ? ' on' : '') + '" data-act="bag-item" data-i="' + it.id + '" aria-label="' + t('item.' + it.id) + '">' +
    itemIcon(it.id, 3) + (it.type === 'treat' ? '<span class="qty">×' + n + '</span>' : '') + (Engine.isEquipped(P, it.id) ? '<span class="eq">✓</span>' : '') + '</button>';
}
SCREENS.bag = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const tab = ui.bagTab || 'acc';
    const owned = CATALOG.filter(it => P.collected[it.id] || Engine.owns(P, it.id)).length;
    const tabs = BAG_TABS.map(([id, icon]) => '<button role="tab" data-act="bag-tab" data-t="' + id + '" aria-selected="' + (id === tab) + '"><span aria-hidden="true">' + icon + '</span> ' + t('bag.tab.' + id) + '</button>').join('');
    let body;
    if (tab === 'voucher') {
      body = P.vouchers.length ? '<div class="vlist">' + P.vouchers.slice().reverse().map(v => '<div class="voucher' + (v.used ? ' used' : '') + '">' + sprite('voucher', 3) +
        '<span class="grow"><b>' + esc(v.text) + '</b><br><small>' + t(v.used ? 'bag.voucher.used' : 'bag.voucher.ok', { day: formatDate(v.earnedOn) }) + '</small></span></div>').join('') + '</div>' :
        '<div class="empty">' + sprite('voucher', 4) + '<p>' + t('bag.voucher.empty') + '</p></div>';
    } else {
      const filter = BAG_TABS.find(x => x[0] === tab)[2];
      const season = Engine.season();
      // exclusives and seasonals owned, plus the item of the season on (RF-V1-07)
      const extra = ITEMS.filter(it => filter(it) && !CATALOG.includes(it) && (Engine.owns(P, it.id) || P.collected[it.id] || (season && season.item === it.id)));
      body = '<div class="bag-grid">' + CATALOG.filter(filter).concat(extra).map(it => bagCell(P, it)).join('') + '</div>';
    }
    return kidShell('bag', '<div class="page wide"><div class="topbar"><h1 class="pf t-l grow">' + t('nav.bag') + '</h1><span class="pill">' + t('bag.count', { a: owned, b: CATALOG.length }) + '</span></div>' +
      '<div class="tabs" role="tablist">' + tabs + '</div>' + body + '</div>');
  },
};
ACTIONS['bag-tab'] = d => { ui.bagTab = d.t; render(); };

/* Preview sheet: shows the item on the character, on the companion or in the house before equipping (RF-ITM-03). */
function itemPreview(P, it) {
  if (it.type === 'avatar') return avatarFigure(Object.assign({}, P, { equipped: Object.assign({}, P.equipped, { head: it.id }) }), 5);
  if (it.type === 'pet') return petFigure(it.pet || P.activePet, it.id, 5);
  if (it.type === 'background') return houseScene(Object.assign({}, P, { equipped: Object.assign({}, P.equipped, { background: it.id }) }), { id: 'pv', cls: 'preview' });
  return itemIcon(it.id, 6);
}
ACTIONS['bag-item'] = d => {
  const P = currentProfile();
  const it = ITEM[d.i];
  if (!it) return;
  const slot = Engine.slotOf(it.id);
  const on = Engine.isEquipped(P, it.id);
  const otherPet = it.pet && it.pet !== P.activePet;
  let btns = '';
  if (slot && Engine.owns(P, it.id)) btns = on ? '<button class="btn" data-act="bag-unequip" data-s="' + slot + '">' + t('bag.remove') + '</button>' :
    otherPet ? '<p class="sub">' + t('bag.onlyFor', { Pet: petWithArticle(it.pet, false) }) + '</p>' : '<button class="btn gold" data-act="bag-equip" data-i="' + it.id + '" autofocus>' + t('bag.equip') + '</button>';
  if (it.type === 'treat') btns = typeof treatButton === 'function' ? treatButton(P, it) : '';
  openModal('<div class="preview-box">' + itemPreview(P, it) + '</div><h2 class="pf t-m">' + t('item.' + it.id) + '</h2><p>' + rarityChip(it.rarity) + ' <span class="sub">' + t('itemtype.' + it.type) + '</span></p>' +
    (it.type === 'treat' ? '<p class="b">' + t('bag.treat', { n: P.inventory[it.id] || 0, f: it.friendship }) + '</p>' : '') +
    '<div class="row ctr gap mt">' + btns + '<button class="btn ghost" data-act="modal-close">' + t('common.close') + '</button></div>');
};
ACTIONS['bag-equip'] = d => { if (Engine.equip(currentProfile(), d.i)) { closeModal(); commit(); toast(t('box.used', { item: t('item.' + d.i) })); } };
ACTIONS['bag-unequip'] = d => { Engine.unequip(currentProfile(), d.s); closeModal(); commit(); };
