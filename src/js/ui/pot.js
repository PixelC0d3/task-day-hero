'use strict';
/* Family pot for the kids (RF-V1-02): the shared jar on the house and on "Who is playing?", and its celebration. */

function potJar(pot, scale) {
  const pct = Math.round((pot.progress / pot.goal) * 100);
  return '<span class="jar' + (scale ? ' j' + scale : '') + '" role="img" aria-label="' + t('pot.progress', { a: pot.progress, b: pot.goal }) + '"><i style="height:' + pct + '%"></i>' +
    '<em aria-hidden="true">' + sprite('star', 2) + '</em></span>';
}
/** The kids' card. Hidden while there is no pot. */
function potCard() {
  const pot = S.pot;
  if (!pot || !pot.active) return '';
  const helpers = Engine.potShares(S).filter(x => x.stars > 0).map(x => '<span class="helper">' + faceBadge(x.P) + '<small>' + formatNumber(x.stars) + '</small></span>').join('');
  return '<div class="potcard' + (pot.done ? ' full' : '') + '">' + potJar(pot) + '<div class="grow"><b class="pf">' + t('pot.title') + '</b>' +
    '<span class="pbar" aria-hidden="true"><b style="width:' + Math.round((pot.progress / pot.goal) * 100) + '%"></b></span>' +
    '<small class="b">' + (pot.done ? '🎉 ' + t('pot.full') : t('pot.progress', { a: formatNumber(pot.progress), b: formatNumber(pot.goal) })) + '</small>' +
    '<small>🎁 ' + t('pot.prize', { prize: esc(pot.prize) }) + '</small>' + (helpers ? '<span class="helpers">' + helpers + '</span>' : '') + '</div></div>';
}

CELEB_SOUND.pot = 'approve';
CELEBRATIONS.pot = (P, c) => '<h2 class="pf t-l" id="celeb-t">🎉 ' + t('celeb.pot') + '</h2><div class="celeb-stage">' + potJar({ progress: 1, goal: 1 }, 3) +
  '<i class="confetti" aria-hidden="true"></i></div><p class="b big">' + t('celeb.pot.text') + '</p><p class="pf t-m">🎁 ' + esc(c.prize) + '</p>' +
  '<button class="btn gold" data-act="celeb-next" autofocus>' + t('celeb.yay') + '</button>';
