'use strict';
/* T25 · Shop (RF-MOE-03, RF-MOE-04): the coins of playing buy food and clothes for the pets, and things for the kid and
 * the house. Nothing here costs real money (RN-22), and the companion says so at the door. */

const SHOP_TABS = [
  ['treat', () => sprite('fish_treat', 4)],
  ['pet', () => sprite('bowtie', 4)],
  ['avatar', () => icon('hat')],
  ['background', () => icon('home')],
];
/** One item on the shelf: the picture, the name and the price, or that it is already the kid's. */
function shopCell(P, it) {
  const n = P.inventory[it.id] || 0, food = it.type === 'treat', price = Engine.price(it.id), says = n && !food ? t('shop.mine') : t('home.coins', { n: price });
  return '<button class="card cell sale r-' + it.rarity + '" data-act="shop-item" data-i="' + it.id + '" aria-label="' + t('item.' + it.id) + ' · ' + says + (n && food ? ' · ×' + n : '') + '"><span class="pic">' + itemIcon(it.id, 4) + '</span><b>' + t('item.' + it.id) + '</b>' +
    (n && !food ? '<span class="tag">' + icon('check_s') + ' ' + t('shop.mine') + '</span>' : '<span class="pill' + (P.coins < price ? ' far' : '') + '">' + icon('coin_s') + price + '</span>') +
    (n && food ? '<span class="qty">×' + n + '</span>' : '') + '</button>';
}
SCREENS.shop = {
  render() {
    const P = currentProfile(), tab = ui.shopTab || 'treat';
    if (!P) return '';
    return kidShell('shop', '<div class="page wide"><div class="awning"><span class="pill" aria-label="' + t('home.coins', { n: P.coins }) + '">' + icon('coin_s') + formatNumber(P.coins) + '</span></div>' +
      kidHead(P, 'shop', t('nav.shop'), t('shop.note'), 'happy') + tabRow('shop-tab', SHOP_TABS, tab, 'shop.tab.') +
      (tab === 'background' ? ['decor', 'background'] : [tab]).map((type, i, all) => (all.length > 1 ? '<h2 class="sec mt">' + t('decor.tab.' + type) + '</h2>' : '') + '<div class="bag-grid">' + Engine.shop(type).map(it => shopCell(P, it)).join('') + '</div>').join('') + '</div>');
  },
};
ACTIONS['shop-tab'] = d => { ui.shopTab = d.t; go('shop'); };
ACTIONS['shop-item'] = d => itemSheet(d.i, 'shop');
/* The coins go and the item comes: a small party, and it can be used right away. */
ACTIONS['shop-buy'] = d => {
  if (!Engine.buy(currentProfile(), d.i).ok) return itemSheet(d.i, 'shop'); // the coins went on another device
  commit();
  itemSheet(d.i, 'new');
  Sound.play('unlock');
  for (const [who, state] of [['.petfig', 'party'], ['.kidfig', 'cheer']]) PetPlay.set($('#layer ' + who), state, 2600);
  burst($('#layer .preview-box'), 24);
  holdTaps(500); // a double tap buys, and only that
};
/* the stall: on its shelves, what it sells (not behind the words, nor on the head of the companion) */
SCENES.shop = {
  still(p) {
    const y = p.h - 24, goods = ['party_cake', 'wizard_hat', 'fish_treat', 'flower_lei', 'carrot_treat', 'gold_crown', 'ice_pop', 'pet_backpack', 'cheese_bread', 'cowboy_hat', 'corn_treat'];
    p.r(0, 0, p.w, y, '#F2D5A0');
    for (let x = 4; x < p.w; x += 12) p.r(x, 0, 1, y, '#E3BD80');
    [y - 28, y].forEach((base, k) => {
      p.r(0, base, p.w, 4, '#BC7D4E'); p.r(0, base + 3, p.w, 2, '#5E3722');
      for (let i = k * 4, x = 3; x < p.w - 30; x += 5) { const id = goods[i % goods.length], { w, h } = SPRITE[id]; if (clear(p, x, base - h, h + 5)) { p.s(id, x, base); x += w; i++; } }
    });
    planks(p, y + 4, ['#A9683F', '#8E5534', '#5E3722']);
  },
};
