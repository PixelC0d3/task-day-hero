'use strict';
/* T16 · Pet album (RF-PET-01..03) and T18 · pet page (RF-PET-02; friendship RF-PET-06 shows here). */

function petProgress(P, sp) {
  const pct = Math.min(100, Math.round(P.starsTotal / sp.cost * 100));
  let html = '<div class="bar sm"><b style="width:' + pct + '%"></b></div><small>' + (P.starsTotal >= sp.cost ? '✓ ' + t('pets.stars.ok') : t('pets.missing', { n: formatNumber(sp.cost - P.starsTotal) })) + '</small>';
  if (sp.legendary) html += '<small>' + (P.bestStreak >= RULES.legendaryStreak ? '✓ ' : '🔥 ') + t('pets.legendary', { n: RULES.legendaryStreak, best: P.bestStreak }) + '</small>';
  return html;
}
const hearts = f => { const lv = Engine.friendLevel(f); return '<span class="hearts" aria-label="' + t('pets.level', { n: lv }) + '">' + '♥'.repeat(lv) + '<i>' + '♥'.repeat(5 - lv) + '</i></span>'; };
SCREENS.pets = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const n = PETS.filter(sp => P.pets[sp.id]).length;
    const cards = PETS.map(sp => {
      const st = P.pets[sp.id];
      if (!st) return '<div class="petcard locked' + (sp.legendary ? ' legend' : '') + '">' + petFigure(sp.id, null, 3, 'sil') + '<b>' + t('pet.' + sp.id) + '</b>' +
        '<span class="sub">' + formatNumber(sp.cost) + ' ⭐</span>' + petProgress(P, sp) + '</div>';
      return '<button class="petcard' + (sp.id === P.activePet ? ' active' : '') + (sp.legendary ? ' legend' : '') + '" data-act="pet-open" data-pet="' + sp.id + '">' +
        petFigure(sp.id, sp.id === P.activePet ? P.equipped.pet : null, 3) + '<b>' + t('pet.' + sp.id) + '</b>' + hearts(st.friendship) +
        (sp.id === P.activePet ? '<span class="tag">' + t('pets.companion') + '</span>' : '') + '</button>';
    }).join('');
    return kidShell('pets', '<div class="page wide"><div class="topbar"><h1 class="pf t-l grow">' + t('nav.pets') + '</h1><span class="pill">' + t('pets.count', { a: n, b: PETS.length }) + '</span></div>' +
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
    const isActive = sp.id === P.activePet;
    return kidShell('pets', '<div class="page wide petpage"><div class="topbar"><button class="ibtn" data-act="nav" data-s="pets" aria-label="' + t('common.back') + '">‹</button>' +
      '<h1 class="pf t-l grow">' + t('pet.' + sp.id) + '</h1>' + (isActive ? '<span class="tag">' + t('pets.companion') + '</span>' : '') + '</div>' +
      '<div class="petstage">' + petFigure(sp.id, isActive ? P.equipped.pet : null, 'var(--ps)', 'hop') + '</div>' +
      '<div class="card"><p class="sub">' + t('species.' + sp.id) + ' · ' + t('personality.' + sp.id) + '</p>' +
      '<div class="row between mt"><b>' + t('pets.friendship') + ' · ' + t('pets.level', { n: lv }) + '</b>' + hearts(st.friendship) + '</div>' +
      '<div class="bar"><b style="width:' + st.friendship + '%"></b></div><small class="sub">' + (st.friendship >= FRIENDSHIP.max ? t('pets.friend.max') : t('pets.friend.next', { n: nextAt - st.friendship })) + '</small>' +
      '<div id="pet-care" class="mt"></div>' +
      '<p class="fact mt"><b>' + t('celeb.fact') + '</b> ' + t('fact.' + sp.id) + '</p>' +
      (isActive ? '' : '<button class="btn gold mt" data-act="pet-adopt" data-pet="' + sp.id + '">' + t('celeb.adopt') + '</button>') + '</div></div>');
  },
  after(p) {
    const box = $('#pet-care');
    if (box && typeof petCareHtml === 'function') box.innerHTML = petCareHtml(currentProfile(), p.id);
  },
};
ACTIONS['pet-adopt'] = d => {
  if (Engine.setActivePet(currentProfile(), d.pet)) { commit(); toast(t('pet.companion.set', { Pet: petWithArticle(d.pet, true) })); }
};

/* RF-PET-06 / RF-ITM-05: cuddle (once a day) and treats, on the pet page. */
function petCareHtml(P, petId) {
  const can = Engine.canCuddle(P, petId);
  const treats = ITEMS.filter(it => it.type === 'treat' && Engine.owns(P, it.id));
  return '<div class="care"><button class="btn ' + (can ? 'gold' : '') + '" data-act="pet-cuddle" data-pet="' + petId + '"' + (can ? '' : ' disabled') + '>' +
    (can ? '🤗 ' + t('pets.cuddle') + ' <small>+' + FRIENDSHIP.perPet + '</small>' : '✓ ' + t('pets.cuddled')) + '</button>' +
    '<p class="lbl mt">' + t('bag.tab.treat') + '</p>' + (treats.length ? '<div class="treats">' + treats.map(it => '<button class="treat" data-act="pet-treat" data-pet="' + petId + '" data-i="' + it.id + '">' +
      itemIcon(it.id, 3) + '<span>' + t('item.' + it.id) + '<small>×' + P.inventory[it.id] + ' · +' + it.friendship + '</small></span></button>').join('') + '</div>' :
      '<p class="sub">' + t('pets.noTreats') + '</p>') + '</div>';
}
function petLove() {
  const st = $('.petstage');
  if (!st) return;
  st.insertAdjacentHTML('beforeend', '<i class="loveheart" aria-hidden="true">' + sprite('heart', 3) + '</i>');
  const body = st.querySelector('.body.st-idle');
  if (body && petState(ui.params.id, 'happy') === 'happy') { body.classList.replace('st-idle', 'st-happy'); setTimeout(() => body.classList.replace('st-happy', 'st-idle'), 2000); }
  st.classList.remove('love'); void st.offsetWidth; st.classList.add('love');
}
function afterCare(added, petId) {
  const P = currentProfile();
  commit();
  petLove();
  Sound.play('pop');
  toast(added > 0 ? t('pets.friend.plus', { n: added, Pet: petWithArticle(petId, true) }) : t('pets.friend.max'));
  startCelebrations(P);
}
ACTIONS['pet-cuddle'] = d => { const n = Engine.cuddle(S, currentProfile(), d.pet); if (n) afterCare(n, d.pet); };
ACTIONS['pet-treat'] = d => {
  const n = Engine.giveTreat(S, currentProfile(), d.pet, d.i);
  if (n === null) return;
  closeModal();
  if (ui.screen !== 'pet' || ui.params.id !== d.pet) go('pet', { id: d.pet });
  afterCare(n, d.pet);
};
/* From the backpack: give the treat to the companion. */
function treatButton(P, it) {
  return Engine.owns(P, it.id) ? '<button class="btn gold" data-act="pet-treat" data-pet="' + P.activePet + '" data-i="' + it.id + '" autofocus>' + t('pets.give', { Pet: petWithArticle(P.activePet, false) }) + '</button>' : '';
}
