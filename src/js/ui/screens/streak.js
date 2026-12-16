'use strict';
/* T14 · Streak: this week (done, shield, rest, today), record, shields and the next boxes (RF-SEQ-05, RF-SEQ-07). */

const DAY_MARK = { done: '🔥', shield: '🛡️', rest: '😴', missed: '·', waiting: '⏳', today: '★', future: '', none: '' };
SCREENS.streak = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const today = Dates.today();
    const start = Dates.weekStart(today);
    const week = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = Dates.add(start, i);
      const st = Engine.dayStatus(S, P, d);
      const info = st === 'today' ? Engine.dayInfo(S, P, d) : null;
      return '<li class="wd ' + st + (d === today ? ' is-today' : '') + '"><span class="l">' + t('weekday.letter.' + Dates.weekday(d)) + '</span><span class="m" aria-label="' + t('streak.st.' + st) + '">' +
        (info ? info.approved + '/' + info.goal : DAY_MARK[st]) + '</span><small>' + d.slice(8) + '</small></li>';
    }).join('');
    const toShield = RULES.shieldEvery - (P.streak % RULES.shieldEvery);
    const shields = '<div class="shields">' + [0, 1].map(i => '<span class="' + (i < P.shields ? 'on' : '') + '">' + sprite('shield', 3) + '</span>').join('') + '</div>';
    const next = Engine.nextBoxes(P, 7).map((b, i) => '<li>' + sprite(b.tier, 2) + '<span class="grow"><b>' + (i === 0 ? t('streak.next.first') : t('streak.next.day', { n: b.streak })) + '</b> · ' + t('tier.' + b.tier) + '</span>' +
      (b.voucher ? '<span title="' + t('box.voucher') + '">🎟️</span>' : '') + (b.shield ? '<span title="' + t('streak.shield') + '">🛡️</span>' : '') + '</li>').join('');
    return kidShell('streak', '<div class="page wide"><h1 class="pf t-l">' + t('nav.streak') + '</h1><div class="streak-grid"><div class="col">' +
      '<div class="card bigstreak">' + sprite('fire', 5, 'hop') + '<div><b class="n">' + P.streak + '</b><span>' + tn('celeb.streak', P.streak) + '</span></div>' +
      '<div class="rec">🏆 ' + t('streak.best', { n: P.bestStreak }) + '</div></div>' +
      '<div class="card mt"><h2 class="sec">' + t('streak.week') + '</h2><ol class="week">' + week + '</ol>' +
      '<p class="sub legend">🔥 ' + t('streak.st.done') + ' · 🛡️ ' + t('streak.st.shield') + ' · 😴 ' + t('streak.st.rest') + ' · ⏳ ' + t('streak.st.waiting') + '</p></div></div>' +
      '<div class="col"><div class="card"><h2 class="sec">' + t('streak.shields') + '</h2>' + shields + '<p class="sub">' + t('streak.shields.text', { n: RULES.shieldEvery, max: RULES.maxShields }) + '</p>' +
      (P.shields < RULES.maxShields ? '<p class="b">' + tn('streak.toShield', toShield) + '</p>' : '<p class="b">' + t('streak.shields.full') + '</p>') + '</div>' +
      '<div class="card mt"><h2 class="sec">' + t('streak.next') + '</h2><ul class="nextboxes">' + next + '</ul><button class="btn ghost" data-act="box-odds">' + t('box.odds') + '</button></div></div></div></div>');
  },
};
