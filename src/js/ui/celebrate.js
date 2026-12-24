'use strict';
/* The kid's celebrations, shown when the house opens, in order (RF-APR-03):
 * T9 task approved (+N stars, the pet jumps with a heart: RF-PTS-04, RF-PET-05) → T10 day complete and box → T17 new pet (RF-PET-04). */

function startCelebrations(P) {
  if (!P || ui.celeb || ui.box || ui.tour) return;
  const queue = Engine.takeCelebrations(P);
  if (!queue.length) return;
  save();
  ui.celeb = { queue, profileId: P.id };
  showCelebration();
}
function showCelebration() {
  const P = currentProfile();
  const c = ui.celeb && ui.celeb.queue[0];
  if (!c || !P) { ui.celeb = null; ui.celebration = null; render(); return; }
  ui.celebration = '<div class="celeb t-' + c.type + (c.ids && c.ids.length > 3 ? ' many' : '') + '" role="dialog" aria-modal="true" aria-labelledby="celeb-t"><div class="rays" aria-hidden="true"></div>' +
    '<div class="celeb-card">' + CELEBRATIONS[c.type](P, c) + '</div></div>';
  renderLayer();
  Sound.play(CELEB_SOUND[c.type] || 'star');
  const b = $('#layer .celeb [autofocus]');
  if (b) b.focus();
}
ACTIONS['celeb-next'] = () => { if (ui.celeb) { ui.celeb.queue.shift(); showCelebration(); } };
/* Exclusive accessory: equip it on its pet, and make that pet the companion. */
ACTIONS['celeb-equip'] = d => {
  const P = currentProfile();
  Engine.setActivePet(P, d.pet);
  Engine.equip(P, d.i);
  save();
  ACTIONS['celeb-next']();
};
ACTIONS['celeb-adopt'] = d => {
  if (Engine.setActivePet(currentProfile(), d.pet)) { save(); toast(t('pet.companion.set', { Pet: petWithArticle(d.pet, true) })); }
  ACTIONS['celeb-next']();
};
const CELEB_SOUND = { task: 'star', tasks: 'star', day: 'approve', pet: 'unlock', level: 'unlock', exclusive: 'unlock', party: 'approve', trophy: 'unlock' };
const petG = id => (PET[id] && PET[id].gender === 'f' ? 'f' : 'm');
const plusStars = (n, pic) => '<span class="plus" aria-label="' + t(pic ? 'home.coins' : 'home.stars', { n }) + '">+' + n + icon(pic || 'star') + '</span>';
/** The pet celebrating in its home. */
function celebStage(P, petId, extra, o) {
  o = Object.assign({ scene: Engine.homeOf(P, petId).scene, item: petId === P.activePet && Engine.petWear(P), state: 'happy' }, o);
  return '<div class="celeb-stage ' + (o.cls || '') + '">' + Scenery.html(o.scene, 3) + petFigure(petId, o.item, 6, '', o.state) + '<i class="heart">' + icon('heart') + '</i>' + (extra || '') + '</div>';
}
const CELEBRATIONS = {
  task: (P, c) => '<h2 class="pf t-l" id="celeb-t">' + t('celeb.task') + '</h2>' + celebStage(P, c.pet || P.activePet, plusStars(c.stars), { cls: 'prize' }) +
    '<p class="b big celeb-task">' + taskArt(c.icon, 2) + '<span>' + esc(c.title) + '</span></p><p class="praise pf">' + t(c.praise, { Pet: petWithArticle(c.pet || P.activePet, true), name: esc(P.name), _g: petG(c.pet) }) + '</p>' +
    '<button class="btn gold" data-act="celeb-next" data-back autofocus>' + t('celeb.yay') + '</button>',
  tasks: (P, c) => '<h2 class="pf t-l" id="celeb-t">' + t('celeb.tasks', { n: c.count }) + '</h2>' + celebStage(P, c.pet || P.activePet, plusStars(c.stars), { cls: 'prize' }) +
    '<p class="praise pf">' + t(pick(PRAISES), { Pet: petWithArticle(c.pet || P.activePet, true), name: esc(P.name), _g: petG(c.pet) }) + '</p>' +
    '<button class="btn gold" data-act="celeb-next" data-back autofocus>' + t('celeb.yay') + '</button>',
  day: (P, c) => '<h2 class="pf t-l" id="celeb-t">' + t('celeb.day') + '</h2>' +
    '<p class="streakbig">' + sprite('fire', 6, 'hop') + '<b>' + c.streak + '</b><span>' + tn('celeb.streak', c.streak).replace(c.streak, '') + '</span></p>' +
    '<p class="b">' + icon('star_s') + ' ' + t('celeb.bonus', { n: c.bonus }) + '</p>' + (c.shield ? '<p class="b">' + icon('shield_s') + ' ' + t('celeb.shield') + '</p>' : '') + '<div class="celeb-pic">' + sprite(c.tier, 8, 'wob') + '</div>' +
    '<p class="b big">' + t('celeb.box', { box: t('tier.' + c.tier) }) + '</p><div class="row ctr gap">' +
    '<button class="btn gold" data-act="celeb-box" data-b="' + c.box + '" autofocus>' + t('box.open') + '</button><button class="btn ghost" data-act="celeb-next" data-back>' + t('celeb.later') + '</button></div>',
  // c.xp: a new level of the pet (RF-NIV-02); without it, one more heart of friendship. The versions before 1.9 know only the second one, and show it for both.
  level: (P, c) => c.xp ? '<h2 class="pf t-l" id="celeb-t">' + t('level.title') + '</h2>' + celebStage(P, c.pet, '<span class="plus lvup pf">' + t('level.short', { n: c.xp }) + '</span>', { cls: 'prize' }) +
    '<p class="b big">' + t('level.up', { Pet: petWithArticle(c.pet, true), n: c.xp }) + '</p>' + levelNews(c) + '<button class="btn gold" data-act="celeb-next" data-back autofocus>' + t('celeb.yay') + '</button>' :
    '<h2 class="pf t-l" id="celeb-t">' + t('celeb.level', { n: c.level }) + '</h2>' + celebStage(P, c.pet) +
    '<p class="b big">' + t('celeb.level.text', { Pet: petWithArticle(c.pet, true), _g: petG(c.pet) }) + '</p><p>' + hearts(FRIENDSHIP.levels[c.level - 1]) + '</p>' +
    '<button class="btn gold" data-act="celeb-next" data-back autofocus>' + t('celeb.yay') + '</button>',
  exclusive: (P, c) => '<h2 class="pf t-l" id="celeb-t">' + t('celeb.exclusive') + '</h2>' + celebStage(P, c.pet, '', { item: c.item }) +
    '<p class="pf t-m">' + t('item.' + c.item) + '</p><p>' + rarityChip('exclusive') + '</p><p class="b">' + t('celeb.exclusive.text', { Pet: petWithArticle(c.pet, true), _g: petG(c.pet) }) + '</p>' +
    '<div class="row ctr gap"><button class="btn gold" data-act="celeb-equip" data-i="' + c.item + '" data-pet="' + c.pet + '" autofocus>' + t('box.use') + '</button>' +
    '<button class="btn ghost" data-act="celeb-next" data-back>' + t('box.keep') + '</button></div>',
  party: (P, c) => '<h2 class="pf t-l" id="celeb-t">' + t('celeb.party') + '</h2>' + celebStage(P, c.pet, '<i class="confetti" aria-hidden="true"></i>', { state: 'party' }) +
    '<p class="b big">' + t('celeb.party.text', { Pet: petWithArticle(c.pet, true), _g: petG(c.pet) }) + '</p><button class="btn gold" data-act="celeb-next" data-back autofocus>' + t('celeb.yay') + '</button>',
  trophy: (P, c) => '<h2 class="pf t-l" id="celeb-t">' + tn('trophy.new', c.ids.length) + '</h2><ul class="trophy-list celeb-pic">' +
    c.ids.filter(id => ACHIEVEMENTS.some(a => a.id === id)).slice(0, 6).map(id => trophyBadge(ACHIEVEMENTS.find(a => a.id === id), true, 'popin')).join('') + '</ul>' +
    (c.ids.length > 6 ? '<p class="sub">' + t('trophy.more', { n: c.ids.length - 6 }) + '</p>' : '') +
    '<button class="btn gold" data-act="celeb-next" data-back autofocus>' + t('celeb.yay') + '</button>',
  pet: (P, c) => '<h2 class="pf t-l" id="celeb-t">' + t('celeb.pet') + '</h2>' + celebStage(P, c.pet, '', { cls: 'reveal' }) +
    '<p class="pf t-l">' + t('pet.' + c.pet) + '</p><p class="sub">' + t('species.' + c.pet) + '</p>' +
    '<p class="fact"><b>' + t('celeb.fact') + '</b> ' + t('fact.' + c.pet) + '</p><div class="row ctr gap">' +
    '<button class="btn gold" data-act="celeb-adopt" data-pet="' + c.pet + '" autofocus>' + t('celeb.adopt') + '</button>' +
    '<button class="btn ghost" data-act="celeb-next" data-back>' + t('celeb.later') + '</button></div>',
};
