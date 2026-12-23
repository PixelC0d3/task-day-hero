'use strict';
/* T15 · Backpack: tabs, rarity border, quantity, equipped mark, "?" for items not found yet, "X of 24" (RF-ITM-01..03, RF-ITM-06). */

const BAG_TABS = [
  ['acc', () => icon('hat'), it => it.type === 'avatar' || it.type === 'pet'],
  ['bg', () => icon('image'), it => it.type === 'background'],
  ['treat', () => sprite('bone_treat', 4), it => it.type === 'treat'],
  ['sticker', () => icon('sticker'), it => it.type === 'sticker'],
  ['voucher', () => icon('ticket'), null],
];
function bagCell(P, it) {
  const owned = Engine.owns(P, it.id), on = Engine.isEquipped(P, it.id);
  if (!owned && !P.collected[it.id]) return '<div class="card cell unknown r-' + it.rarity + '" aria-label="' + t('bag.unknown') + '"><span class="pf t-l">?</span></div>';
  return '<button class="card cell r-' + it.rarity + (owned ? '' : ' used') + '" data-act="bag-item" data-i="' + it.id + '" aria-label="' + t('item.' + it.id) + '" aria-pressed="' + on + '">' +
    itemIcon(it.id, 4) + (it.type === 'treat' ? '<span class="qty">×' + (P.inventory[it.id] || 0) + '</span>' : '') + (on ? icon('check_s', 'eq') : '') + '</button>';
}
SCREENS.bag = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const tab = ui.bagTab || 'acc';
    const owned = CATALOG.filter(it => P.collected[it.id] || Engine.owns(P, it.id)).length;
    const tabs = BAG_TABS.map(([id, pic]) => '<button role="tab" data-act="bag-tab" data-t="' + id + '" aria-selected="' + (id === tab) + '">' + pic() + t('bag.tab.' + id) + '</button>').join('');
    let body;
    if (tab === 'voucher') {
      body = P.vouchers.length ? '<div class="grid-auto">' + P.vouchers.slice().reverse().map(v => '<div class="card voucher' + (v.used ? ' used' : '') + '">' + icon('ticket') +
        '<span class="grow"><b>' + esc(v.text) + '</b><br><small>' + t(v.used ? 'bag.voucher.used' : 'bag.voucher.ok', { day: formatDate(v.earnedOn) }) + '</small></span></div>').join('') + '</div>' :
        '<div class="empty">' + icon('ticket') + '<p class="mt">' + t('bag.voucher.empty') + '</p></div>';
    } else {
      const filter = BAG_TABS.find(x => x[0] === tab)[2];
      const season = Engine.season();
      // exclusives and seasonals owned, plus the item of the season on (RF-V1-07)
      const extra = ITEMS.filter(it => filter(it) && !CATALOG.includes(it) && (Engine.owns(P, it.id) || P.collected[it.id] || (season && season.item === it.id)));
      const mine = it => (Engine.owns(P, it.id) ? 2 : P.collected[it.id] ? 1 : 0); // what the kid has comes first
      body = '<div class="bag-grid">' + CATALOG.filter(filter).concat(extra).sort((a, b) => mine(b) - mine(a)).map(it => bagCell(P, it)).join('') + '</div>';
    }
    return kidShell('bag', '<div class="page wide">' + kidHead(P, 'bedroom', t('nav.bag'), icon('gift') + t('bag.count', { a: owned, b: CATALOG.length })) +
      '<div class="seg tabs" role="tablist">' + tabs + '</div>' + body + '</div>');
  },
};
ACTIONS['bag-tab'] = d => { ui.bagTab = d.t; render(); };

/* Preview sheet: shows the item on the character, on the companion or in the house before equipping (RF-ITM-03). */
function itemPreview(P, it) {
  if (it.type === 'avatar') return avatarFigure(Object.assign({}, P, { equipped: Object.assign({}, P.equipped, { head: it.id }) }), 6, { state: 'cheer' });
  if (it.type === 'pet') return petFigure(it.pet || P.activePet, it.id, 6);
  if (it.type === 'background') return houseScene(Object.assign({}, P, { equipped: Object.assign({}, P.equipped, { background: it.id }) }), { id: 'pv', cls: 'framed' });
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
  if (it.type === 'treat') btns = treatButton(P, it);
  openModal('<div class="ctr"><div class="preview-box">' + itemPreview(P, it) + '</div><h2 class="pf t-m">' + t('item.' + it.id) + '</h2><p>' + rarityChip(it.rarity) + ' <span class="sub">' + t('itemtype.' + it.type) + '</span></p>' +
    (it.type === 'treat' ? '<p class="b">' + t('bag.treat', { n: P.inventory[it.id] || 0, f: it.friendship }) + '</p>' : '') +
    '<div class="row ctr gap mt">' + btns + '<button class="btn ghost" data-act="modal-close">' + t('common.close') + '</button></div></div>');
};
ACTIONS['bag-equip'] = d => { if (Engine.equip(currentProfile(), d.i)) { closeModal(); commit(); toast(t('box.used', { item: t('item.' + d.i) })); } };
ACTIONS['bag-unequip'] = d => { Engine.unequip(currentProfile(), d.s); closeModal(); commit(); };
