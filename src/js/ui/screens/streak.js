'use strict';
/* T14 · Streak: this week (done, shield, rest, today), record, shields and the next boxes (RF-SEQ-05, RF-SEQ-07). */

/** The streak and the trophies share one button of the menu. */
const honorTabs = now => tabRow('nav', [['streak', () => icon('fire')], ['trophies', () => icon('trophy')]], now, 'nav.');
const DAY_ICON = { done: 'fire_s', shield: 'shield_s', rest: 'moon_s', waiting: 'clock_s' };
SCREENS.streak = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const today = Dates.today(), start = Dates.weekStart(today);
    const week = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = Dates.add(start, i), st = Engine.dayStatus(S, P, d), info = st === 'today' && Engine.dayInfo(S, P, d);
      return '<li class="' + st + (d === today ? ' is-today' : '') + '"><b>' + t('weekday.letter.' + Dates.weekday(d)) + '</b><span class="stone" role="img" aria-label="' + t('streak.st.' + st) + '">' +
        (info ? info.approved + '/' + info.goal : DAY_ICON[st] ? icon(DAY_ICON[st]) : '') + '</span><small>' + d.slice(8) + '</small></li>';
    }).join('');
    const next = Engine.nextBoxes(P, 7).map((b, i) => '<li title="' + t('tier.' + b.tier) + '"><b>' + t(i ? 'streak.next.day' : 'streak.next.first', { n: b.streak }) + '</b>' + sprite(b.tier, 4) +
      '<small>' + (i ? '' : t('tier.' + b.tier)) + (b.voucher ? icon('ticket_s', '" title="' + t('box.voucher')) : '') + (b.shield ? icon('shield_s', '" title="' + t('streak.shield')) : '') + '</small></li>').join('');
    return kidShell('trophies', '<div class="page wide">' + kidHead(P, 'night', t('nav.streak'), icon('fire') + '<span><b>' + tn('celeb.streak', P.streak) + '</b><br>' + t('streak.best', { n: P.bestStreak }) + '</span>', P.streak ? 'happy' : 'idle') + honorTabs('streak') +
      '<div class="cols"><div class="card"><h2 class="sec">' + t('streak.week') + '</h2><ol class="week">' + week + '</ol>' +
      '<p class="sub keys">' + Object.keys(DAY_ICON).map(st => '<span>' + icon(DAY_ICON[st]) + t('streak.st.' + st) + '</span>').join('') + '</p></div>' +
      '<div class="card"><h2 class="sec">' + t('streak.shields') + '</h2><div class="row"><span class="shields">' + [0, 1].map(i => icon('shield', i < P.shields ? '' : 'off')).join('') + '</span><b class="grow">' +
      (P.shields < RULES.maxShields ? tn('streak.toShield', RULES.shieldEvery - (P.streak % RULES.shieldEvery)) : t('streak.shields.full')) + '</b></div><p class="sub mt">' + t('streak.shields.text', { n: RULES.shieldEvery, max: RULES.maxShields }) + '</p></div>' +
      '<div class="card full"><h2 class="sec">' + t('streak.next') + '</h2><ol class="nextboxes">' + next + '</ol><button class="btn ghost" data-act="box-odds">' + t('box.odds') + '</button></div></div></div>');
  },
};
