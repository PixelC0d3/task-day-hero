'use strict';
/* T2 · Who is playing? (RF-PER-05, RF-APR-05) */

SCREENS.players = {
  render() {
    const mine = S.profiles.filter(P => Engine.hosts(S, P));
    const cards = mine.map(P => '<button class="pcard" data-act="play" data-p="' + P.id + '">' + faceBadge(P, true) +
      '<span class="info"><span class="nm">' + esc(P.name) + '</span><span class="stats"><span class="pill">' + sprite('star') + formatNumber(P.starsTotal) + '</span>' +
      '<span class="pill" title="' + t('players.streak', { n: P.streak }) + '">' + sprite('fire') + P.streak + '</span></span></span>' +
      petFigure(P.activePet, P.equipped.pet, 3) + '</button>').join('');
    // with 6 profiles the "New player" button disappears (RN-21)
    const add = Engine.canAddProfile(S) ? '<button class="pcard add" data-act="wizard-start">+ ' + t('players.new') + '</button>' : '';
    const away = S.profiles.filter(P => !Engine.hosts(S, P));
    const elsewhere = away.length ? '<h2 class="lbl mt2">☁️ ' + t('players.elsewhere') + '</h2>' + (mine.length ? '' : '<p class="sub">' + t('players.parentDevice') + '</p>') +
      '<div class="grid-auto mt">' + away.map(P => '<div class="pcard away">' + faceBadge(P) + '<span class="info"><span class="nm">' + esc(P.name) + '</span><span class="stats"><span class="pill">' +
        sprite('star') + formatNumber(P.starsTotal) + '</span><span class="pill">' + sprite('fire') + P.streak + '</span></span></span></div>').join('') + '</div>' : '';
    return '<div class="page wide"><div class="topbar"><div class="grow"><h1 class="pf t-xl">' + t('players.title') + '</h1><p class="sub">' + t('players.sub') + '</p></div>' +
      muteButton() + fullscreenButton() + lockButton() + '</div><div id="pot-slot">' + potCard() + '</div><div class="grid-auto">' + cards + add + '</div>' + elsewhere +
      (S.profiles.length && S.pinHash ? '<div class="pedit"><button class="btn ghost" data-act="players-edit">✏️ ' + t('players.edit') + '</button></div>' : '') + '<div class="grow"></div><div id="install-slot" class="mt2">' + installButton() + '</div>' + appFooter() + '</div>';
  },
};
ACTIONS.play = d => openProfile(d.p);
/* Editing or deleting a kid is for the parents: PIN first. */
ACTIONS['players-edit'] = () => askPin(() => go('profiles'));

/** Opens a kid's profile. The house never opens without a parents' PIN (RF-PER-04). */
function openProfile(profileId) {
  const P = Engine.profile(S, profileId);
  if (!P) return go(startScreen());
  if (!S.pinHash) { ui.setup = { profileId, step: 'intro' }; return go('setup'); }
  ui.profileId = profileId;
  go('home');
}
