'use strict';
/* T16 · Pet album (RF-PET-01..03) and T18 · pet page (RF-PET-02; friendship RF-PET-06 shows here). */

/** What is still missing to get a pet: stars, and the record for the legendary one. */
function petProgress(P, sp) {
  const line = (ok, pic, text) => '<small>' + icon(ok ? 'check_s' : pic) + text + '</small>';
  return '<span class="bar"><b style="width:' + Math.min(100, Math.round(P.starsTotal / sp.cost * 100)) + '%"></b></span>' +
    line(P.starsTotal >= sp.cost, 'star_s', P.starsTotal >= sp.cost ? t('pets.stars.ok') : t('pets.missing', { n: formatNumber(sp.cost - P.starsTotal) })) +
    (sp.legendary ? line(P.bestStreak >= RULES.legendaryStreak, 'fire_s', t('pets.legendary', { n: RULES.legendaryStreak, best: P.bestStreak })) : '');
}
function hearts(friendship) {
  const lv = Engine.friendLevel(friendship);
  return '<span class="hearts" role="img" aria-label="' + t('pets.level', { n: lv }) + '">' + [1, 2, 3, 4, 5].map(i => icon('heart_s', i > lv ? 'off' : '')).join('') + '</span>';
}
SCREENS.pets = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const cards = PETS.map(sp => {
      const st = P.pets[sp.id], mine = sp.id === P.activePet, name = '<b class="pf t-m">' + t('pet.' + sp.id) + '</b>', gold = sp.legendary ? ' legend' : '';
      if (!st) return '<div class="card petcard locked' + gold + '">' + petPlate(sp.id, petFigure(sp.id, null, 4, 'sil') + '<span class="pill">' + icon('star_s') + formatNumber(sp.cost) + '</span>') + name + petProgress(P, sp) + '</div>';
      return '<button class="card petcard' + (mine ? ' active' : '') + gold + '" data-act="pet-open" data-pet="' + sp.id + '">' +
        petPlate(sp.id, petFigure(sp.id, mine && Engine.petWear(P), 4) + levelPill(P, sp.id)) + name + hearts(st.friendship) + (mine ? '<span class="tag">' + t('pets.companion') + '</span>' : '') + '</button>';
    }).join('');
    return kidShell('pets', '<div class="page wide">' + kidHead(P, 'backyard', t('nav.pets'), icon('paw_s') + t('pets.count', { a: PETS.filter(sp => P.pets[sp.id]).length, b: PETS.length })) +
      '<div class="pet-grid">' + cards + '</div></div>');
  },
};
ACTIONS['pet-open'] = d => go('pet', { id: d.pet });
SCREENS.pet = {
  render(p) {
    const P = currentProfile();
    const sp = PET[p && p.id];
    const st = P && sp && P.pets[sp.id];
    if (!st) return SCREENS.pets.render(); // a pet not adopted (or none): the album
    const lv = Engine.friendLevel(st.friendship);
    const nextAt = FRIENDSHIP.levels[lv] != null ? FRIENDSHIP.levels[lv] : FRIENDSHIP.max;
    const isActive = sp.id === P.activePet, home = Engine.homeOf(P, sp.id);
    return kidShell('pets', '<div class="page wide petpage"><div><div class="topbar"><button class="ibtn" data-act="nav" data-s="pets" data-back aria-label="' + t('common.back') + '">' + icon('back') + '</button>' +
      '<h1 class="pf t-l grow">' + t('pet.' + sp.id) + '</h1>' + (isActive ? '<span class="tag">' + t('pets.companion') + '</span>' : '') + '</div>' +
      '<div class="scene framed petstage">' + Scenery.html(home.scene) + homeThings(home.items, home.scene) + '<div class="actors">' + petFigure(sp.id, isActive && Engine.petWear(P), 'var(--ps)') + '</div></div>' +
      '<p class="b center mt mb">' + t('species.' + sp.id) + ' · ' + t('personality.' + sp.id) + '</p><button class="btn gold" data-act="decor-open" data-pet="' + sp.id + '" data-s="pet">' + icon('brush') + t('decor.btn') + '</button>' + (isActive ? '' : '<button class="btn sky" data-act="pet-adopt" data-pet="' + sp.id + '">' + icon('paw') + t('celeb.adopt') + '</button>') + '</div>' +
      '<div><div class="card lvcard"><b class="lvn">' + t('level.n', { n: Engine.levelOf(P, sp.id) }) + '</b>' + levelBar(P, sp.id) + '<small>' + t('level.how', { Pet: t('pet.' + sp.id) }) + '</small></div>' +
      '<div class="card"><div class="row between"><b>' + t('pets.friendship') + ' · ' + t('pets.level', { n: lv }) + '</b>' + hearts(st.friendship) + '</div>' +
      '<div class="bar"><b style="width:' + st.friendship + '%"></b></div><small class="sub">' + (st.friendship >= FRIENDSHIP.max ? t('pets.friend.max') : t('pets.friend.next', { n: nextAt - st.friendship })) + '</small>' +
      petCareHtml(P, sp.id) + '</div>' +
      '<p class="fact mt"><b>' + t('celeb.fact') + '</b> ' + t('fact.' + sp.id) + '</p></div></div>');
  },
};
ACTIONS['pet-adopt'] = d => {
  if (Engine.setActivePet(currentProfile(), d.pet)) { commit(); toast(t('pet.companion.set', { Pet: petWithArticle(d.pet, true) })); }
};

/* RF-PET-06 / RF-ITM-05: cuddle (once a day) and treats, on the pet page. */
function petCareHtml(P, petId) {
  const can = Engine.canCuddle(P, petId);
  const treats = ITEMS.filter(it => it.type === 'treat' && Engine.owns(P, it.id));
  return '<button class="btn mt' + (can ? ' gold' : '') + '" data-act="pet-cuddle" data-pet="' + petId + '"' + (can ? '' : ' disabled') + '>' +
    (can ? icon('hand') + '<span>' + t('pets.cuddle') + '<small>+' + COINS.cuddle + ' ' + icon('coin_s') + '</small></span>' : icon('check') + t('pets.cuddled')) + '</button>' +
    '<h3 class="lbl">' + t('bag.tab.treat') + '</h3>' + (treats.length ? '' : '<p class="sub">' + t('pets.noTreats') + '</p>') + '<div class="treats">' + treats.map(it => '<button class="card treat" data-act="pet-treat" data-pet="' + petId + '" data-i="' + it.id + '">' +
      itemIcon(it.id, 4) + '<span><b>' + t('item.' + it.id) + '</b><small>×' + P.inventory[it.id] + ' · +' + it.friendship + icon('heart_s') + '</small></span></button>').join('') + shopLink('treat', 'treat') + '</div>';
}
/** The pet of the page answers: a heart, and a jump or a bite. */
function petLove(state) {
  const st = $('.petstage .actors');
  if (!st) return;
  PetPlay.set($('.petstage .petfig'), state, 2000);
  st.insertAdjacentHTML('beforeend', '<i class="loveheart" aria-hidden="true">' + sprite('heart_s', 'var(--ps)') + '</i>');
  const h = st.lastElementChild;
  setTimeout(() => h.remove(), 1000);
}
function afterCare(added, petId, state) {
  const P = currentProfile();
  commit();
  petLove(state);
  Sound.play('pop');
  toast(added > 0 ? t('pets.friend.plus', { n: added, Pet: petWithArticle(petId, false) }) : t('pets.friend.max'));
  startCelebrations(P);
}
ACTIONS['pet-cuddle'] = d => {
  const n = Engine.cuddle(S, currentProfile(), d.pet);
  if (n) { afterCare(n, d.pet, 'happy'); coinUp($('.petstage .petfig'), COINS.cuddle); }
};
ACTIONS['pet-treat'] = d => {
  const n = Engine.giveTreat(S, currentProfile(), d.pet, d.i);
  if (n === null) return;
  closeModal();
  if (ui.screen !== 'pet' || ui.params.id !== d.pet) go('pet', { id: d.pet });
  afterCare(n, d.pet, 'eat');
};
/* From the backpack: give the treat to the companion. */
function treatButton(P, it) {
  return Engine.owns(P, it.id) ? '<button class="btn gold" data-act="pet-treat" data-pet="' + P.activePet + '" data-i="' + it.id + '" autofocus>' + t('pets.give', { Pet: petWithArticle(P.activePet, false) }) + '</button>' : '';
}
