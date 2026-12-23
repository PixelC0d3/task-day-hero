'use strict';
/* T2 · Who is playing? (RF-PER-05, RF-APR-05) */

/** A kid as a saved game: the kid and the pet at home, the name and the counters. attrs = data-act and data-*; none = only information. */
function playerCard(P, attrs, right) {
  const bg = P.equipped && ITEM[P.equipped.background], tag = attrs ? 'button' : 'div';
  return '<' + tag + ' class="card pcard" ' + (attrs || '') + '><span class="pscene">' + Scenery.html(bg ? bg.scene : 'house', 2, 'still') + avatarFigure(P, 4) + petFigure(P.activePet, Engine.petWear(P), 4) + '</span>' +
    '<span class="grow"><b class="pf t-m nm">' + esc(P.name) + '</b><span class="chips"><span class="pill">' + icon('star_s') + formatNumber(P.starsTotal) + '</span>' +
    '<span class="pill" title="' + t('players.streak', { n: P.streak }) + '">' + icon('fire_s') + P.streak + '</span></span></span>' + (right || '') + '</' + tag + '>';
}
SCREENS.players = {
  render() {
    const mine = S.profiles.filter(P => Engine.hosts(S, P)), away = S.profiles.filter(P => !Engine.hosts(S, P));
    // with 6 profiles the "New player" button disappears (RN-21)
    const add = Engine.canAddProfile(S) ? '<button class="btn pnew" data-act="wizard-start">' + icon('plus') + t('players.new') + '</button>' : '';
    const elsewhere = away.length ? '<h2 class="row sec mt2">' + icon('cloud') + t('players.elsewhere') + '</h2>' + (mine.length ? '' : '<p class="sub">' + t('players.parentDevice') + '</p>') +
      '<div class="grid-auto">' + away.map(P => playerCard(P)).join('') + '</div>' : '';
    return '<div class="page wide">' + capiHead(t('players.title'), S.familyName ? esc(S.familyName) : t('players.sub')).replace('</header>', '<span class="btns">' + muteButton() + fullscreenButton() + lockButton() + '</span></header>') + '<div id="pot-slot">' + potCard() + '</div><div class="grid-auto">' +
      mine.map(P => playerCard(P, 'data-act="play" data-p="' + P.id + '"', icon('play'))).join('') + '</div>' + add + enterCard() + elsewhere +
      (S.profiles.length && S.pinHash ? '<button class="btn ghost pedit" data-act="players-edit">' + icon('pencil') + t('players.edit') + '</button>' : '') +
      '<div class="grow"></div><div id="install-slot" class="mt">' + installButton() + '</div>' + appFooter() + '</div>';
  },
};
ACTIONS.play = d => openProfile(d.p);
/* Editing or deleting a kid is for the parents: PIN first. */
ACTIONS['players-edit'] = () => askPin(() => go('family'));

/** Opens a kid's profile. The house never opens without a parents' PIN (RF-PER-04). */
function openProfile(profileId) {
  const P = Engine.profile(S, profileId);
  if (!P) return go(startScreen());
  if (!S.pinHash) { ui.setup = { profileId, step: 'intro' }; return go('setup'); }
  ui.profileId = profileId;
  go('home');
}
