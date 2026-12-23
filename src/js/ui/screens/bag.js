'use strict';
/* T15 · Backpack: tabs, rarity border, quantity, equipped mark, "?" for items not found yet, "X of 24" (RF-ITM-01..03, RF-ITM-06). */

/* [id, picture, its items, the shelf of the shop with more of them] */
const BAG_TABS = [
  ['acc', () => icon('hat'), it => it.type === 'avatar' || it.type === 'pet', 'pet'],
  ['bg', () => icon('image'), it => it.type === 'background' || it.type === 'decor', 'background'],
  ['treat', () => sprite('bone_treat', 4), it => it.type === 'treat', 'treat'],
  ['sticker', () => icon('sticker'), it => it.type === 'sticker'],
  ['voucher', () => icon('ticket'), null],
];
/** A row of tabs ([id, picture]); key = how their texts begin. */
const tabRow = (act, tabs, now, key) => '<div class="seg tabs" role="tablist">' + tabs.map(([id, pic]) => '<button role="tab" data-act="' + act + '" data-t="' + id + '" data-s="' + id +
  '" aria-selected="' + (id === now) + '">' + pic() + t(key + id) + '</button>').join('') + '</div>';
/** The way to a shelf of the shop, where an item or food is missing. */
const shopLink = (cls, shelf) => '<button class="card ' + cls + '" data-act="shop-tab" data-t="' + shelf + '">' + icon('shop') + '<b>' + t('nav.shop') + '</b></button>';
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
    let body;
    if (tab === 'voucher') {
      body = P.vouchers.length ? '<div class="grid-auto">' + P.vouchers.slice().reverse().map(v => '<div class="card voucher' + (v.used ? ' used' : '') + '">' + icon('ticket') +
        '<span class="grow"><b>' + esc(v.text) + '</b><br><small>' + t(v.used ? 'bag.voucher.used' : 'bag.voucher.ok', { day: formatDate(v.earnedOn) }) + '</small></span></div>').join('') + '</div>' :
        '<div class="empty">' + icon('ticket') + '<p class="mt">' + t('bag.voucher.empty') + '</p></div>';
    } else {
      const [, , filter, shelf] = BAG_TABS.find(x => x[0] === tab);
      const season = Engine.season();
      // exclusives and seasonals owned, plus the item of the season on (RF-V1-07)
      const extra = ITEMS.filter(it => filter(it) && !CATALOG.includes(it) && (Engine.owns(P, it.id) || P.collected[it.id] || (season && season.item === it.id)));
      const mine = it => (Engine.owns(P, it.id) ? 2 : P.collected[it.id] ? 1 : 0); // what the kid has comes first
      const all = CATALOG.filter(filter).concat(extra).sort((a, b) => mine(b) - mine(a)), cells = all.map(it => bagCell(P, it));
      if (shelf) cells.splice(all.filter(it => mine(it) > 1).length, 0, shopLink('cell', shelf));
      body = '<div class="bag-grid">' + cells.join('') + '</div>';
    }
    return kidShell('bag', '<div class="page wide">' + kidHead(P, 'bedroom', t('nav.bag'), icon('gift') + t('bag.count', { a: owned, b: CATALOG.length })) +
      tabRow('bag-tab', BAG_TABS, tab, 'bag.tab.') + body + '</div>');
  },
};
ACTIONS['bag-tab'] = d => { ui.bagTab = d.t; render(); };

/* Preview: the item in use at the kid's house, with all that the kid and the companion already wear (RF-ITM-03). Food: with who will eat it. */
function itemPreview(P, it) {
  const slot = Engine.slotOf(it.id);
  if (slot) return houseScene(Object.assign({}, P, { activePet: it.pet || P.activePet, equipped: Object.assign({}, P.equipped, { [slot]: it.id }) }), { id: 'pv', cls: 'framed', bg: it.scene });
  return itemIcon(it.id, 6) + (it.type === 'treat' ? petFigure(P.activePet, Engine.petWear(P), 6, '', 'happy') : '');
}
/** The sheet of an item. mode: shop = with its price, new = just bought, none = in the backpack. */
function itemSheet(id, mode) {
  const P = currentProfile(), it = ITEM[id];
  if (!it) return;
  const slot = Engine.slotOf(id), food = it.type === 'treat', has = Engine.owns(P, id), price = mode === 'shop' && (food || !has) && Engine.price(id), miss = price - P.coins;
  const btn = (act, label, cls) => '<button class="btn ' + cls + '" data-act="' + act + '" data-i="' + id + '" data-s="' + slot + '" autofocus>' + label + '</button>';
  let btns = '';
  if (price && miss <= 0) btns = btn('shop-buy', t('shop.buy') + '<span class="row">' + icon('coin') + price + '</span>', 'gold');
  else if (price) btns = Engine.gamesOpen(S, P, Dates.today()).open ? btn('game-exit', icon('games') + t('nav.play'), 'teal') : '';
  else if (food) btns = treatButton(P, it);
  else if (it.type === 'decor' && has) btns = btn('decor-put', icon('brush') + t('decor.place'), 'gold');
  else if (slot && has) btns = Engine.isEquipped(P, id) ? btn('bag-unequip', t('bag.remove'), '') : it.pet && it.pet !== P.activePet ? '<p class="sub">' + t('bag.onlyFor', { Pet: petWithArticle(it.pet, false) }) + '</p>' : btn('bag-equip', t('box.use'), 'gold');
  openModal('<div class="ctr">' + (mode === 'new' ? '<p class="pf t-l popin">' + t('shop.got') + '</p>' : '') + '<div class="preview-box">' + itemPreview(P, it) + '</div><h2 class="pf t-m">' + t('item.' + id) + '</h2><p>' + rarityChip(it.rarity) + ' <span class="sub">' + t('itemtype.' + it.type) + '</span></p>' +
    (food ? '<p class="b">' + t('bag.treat', { n: P.inventory[id] || 0, f: it.friendship }) + '</p>' : '') +
    (price && miss > 0 ? '<div class="wish"><b class="row ctr">' + icon('coin_s') + tn('shop.missing', miss) + '</b><span class="bar"><b style="width:' + P.coins / price * 100 + '%"></b></span></div>' : '') +
    '<div class="row ctr gap mt">' + btns + '<button class="btn ghost" data-act="modal-close">' + t('common.close') + '</button></div></div>');
}
ACTIONS['bag-item'] = d => itemSheet(d.i);
ACTIONS['bag-equip'] = d => { if (Engine.equip(currentProfile(), d.i)) { closeModal(); commit(); toast(t('box.used', { item: t('item.' + d.i) })); } };
ACTIONS['bag-unequip'] = d => { Engine.unequip(currentProfile(), d.s); closeModal(); commit(); };
