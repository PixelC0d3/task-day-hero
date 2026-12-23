'use strict';
/* Trophies (RF-V1-03): every achievement, earned (with its date) or still locked (with its progress). */

/** One achievement: a gold plate with its date, or a gray one with the progress. */
function trophyBadge(a, earned, cls, P) {
  const goal = a.goal;
  let foot = '';
  if (P && earned) foot = '<small class="when">' + t('trophy.got', { day: formatDate(P.achievements[a.id]) }) + '</small>';
  else if (P) {
    const v = Math.min(goal, a.value(P));
    foot = '<span class="row"><span class="bar grow" aria-hidden="true"><b style="width:' + Math.round((v / goal) * 100) + '%"></b></span><small>' + t('trophy.progress', { a: v, b: goal }) + '</small></span>';
  }
  return '<li class="card trophy' + (earned ? ' on' : '') + (cls ? ' ' + cls : '') + '"><span class="ti">' + icon(a.icon) + '</span><span class="grow"><b>' + t('ach.' + a.id) + '</b>' +
    '<span class="sub">' + t('ach.' + a.id + '.d', { n: goal }) + '</span>' + foot + '</span></li>';
}
SCREENS.trophies = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const earned = ACHIEVEMENTS.filter(a => P.achievements[a.id]);
    // earned first (newest first), then the locked ones closest to done
    const locked = ACHIEVEMENTS.filter(a => !P.achievements[a.id]).sort((x, y) => y.value(P) / y.goal - x.value(P) / x.goal);
    earned.sort((x, y) => (P.achievements[x.id] < P.achievements[y.id] ? 1 : -1));
    return kidShell('trophies', '<div class="page wide">' + kidHead(P, 'house', t('nav.trophies'), earned.length ? icon('cup_s') + t('trophy.count', { a: earned.length, b: ACHIEVEMENTS.length }) : t('trophy.empty'), earned.length ? 'happy' : 'idle') + honorTabs('trophies') +
      '<ul class="grid-auto">' + earned.map(a => trophyBadge(a, true, '', P)).join('') + locked.map(a => trophyBadge(a, false, '', P)).join('') + '</ul></div>');
  },
};
