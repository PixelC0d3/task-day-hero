'use strict';
/* Trophies (RF-V1-03): every achievement, earned (with its date) or still locked (with its progress). */

/** One achievement badge. earned: colored with its date; otherwise gray with a progress bar. */
function trophyBadge(a, earned, cls, P) {
  const goal = a.goal;
  let foot = '';
  if (P && earned) foot = '<small class="when">' + t('trophy.got', { day: formatDate(P.achievements[a.id]) }) + '</small>';
  else if (P) {
    const v = Math.min(goal, a.value(P));
    foot = '<span class="tbar" aria-hidden="true"><b style="width:' + Math.round((v / goal) * 100) + '%"></b></span><small>' + t('trophy.progress', { a: v, b: goal }) + '</small>';
  }
  return '<li class="trophy' + (earned ? ' on' : '') + (cls ? ' ' + cls : '') + '"><span class="ti" aria-hidden="true">' + a.icon + '</span><span class="grow"><b>' + t('ach.' + a.id) + '</b>' +
    '<span class="d">' + t('ach.' + a.id + '.d', { n: goal }) + '</span>' + foot + '</span></li>';
}
SCREENS.trophies = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const earned = ACHIEVEMENTS.filter(a => P.achievements[a.id]);
    // earned first (newest first), then the locked ones closest to done
    const locked = ACHIEVEMENTS.filter(a => !P.achievements[a.id]).sort((x, y) => y.value(P) / y.goal - x.value(P) / x.goal);
    earned.sort((x, y) => (P.achievements[x.id] < P.achievements[y.id] ? 1 : -1));
    return kidShell('trophies', '<div class="page wide"><div class="topbar"><h1 class="pf t-l grow">' + t('nav.trophies') + '</h1><span class="pill">' +
      t('trophy.count', { a: earned.length, b: ACHIEVEMENTS.length }) + '</span></div>' +
      (earned.length ? '' : '<p class="sub">' + t('trophy.empty') + '</p>') +
      '<ul class="trophy-grid">' + earned.map(a => trophyBadge(a, true, '', P)).join('') + locked.map(a => trophyBadge(a, false, '', P)).join('') + '</ul></div>');
  },
};
