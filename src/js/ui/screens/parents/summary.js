'use strict';
/* Panel cards: week summary per profile (RF-PAI-04) and the backup reminder (RF-DAD-04). */

PANEL_CARDS.push({
  order: 5,
  render() {
    if (!S.profiles.length) return '';
    const age = Engine.backupAge(S);
    if (age !== null && age <= RULES.backupReminderDays) return '';
    return '<div class="alert">💾 ' + (age === null ? t('backup.never') : t('backup.old', { n: age })) + ' <button class="btn sm navy" data-act="go-data">' + t('data.export') + '</button></div>';
  },
});
PANEL_CARDS.push({
  order: 30,
  render() {
    if (!S.profiles.length) return '';
    const thisWeek = Dates.weekStart(Dates.today());
    const start = ui.summaryWeek || thisWeek;
    const rows = S.profiles.map(P => {
      const w = Engine.weekSummary(S, P, start);
      return '<tr><th scope="row">' + faceBadge(P) + '<span>' + esc(P.name) + '</span></th><td>' + w.done + '</td><td>' + w.shield + '</td><td>' + w.rest + '</td><td>' + w.tasks + '</td><td>' + formatNumber(w.stars) + '</td></tr>';
    }).join('');
    const prev = Dates.add(start, -7), next = Dates.add(start, 7);
    return '<div class="pcardp"><h2>📊 ' + t('summary.title') + '</h2><div class="row between"><button class="ibtn sm" data-act="summary-week" data-w="' + prev + '" aria-label="' + t('summary.prev') + '">‹</button>' +
      '<b>' + (start === thisWeek ? t('summary.this') : formatDate(start) + ' – ' + formatDate(Dates.add(start, 6))) + '</b>' +
      '<button class="ibtn sm" data-act="summary-week" data-w="' + next + '" aria-label="' + t('summary.next') + '"' + (next > thisWeek ? ' disabled' : '') + '>›</button></div>' +
      '<table class="sumtab"><thead><tr><th></th><th title="' + t('summary.done') + '">🔥</th><th title="' + t('summary.shield') + '">🛡️</th><th title="' + t('summary.rest') + '">😴</th><th title="' + t('summary.tasks') + '">✓</th><th title="' + t('common.stars') + '">⭐</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table><p class="sub legend">🔥 ' + t('summary.done') + ' · 🛡️ ' + t('summary.shield') + ' · 😴 ' + t('summary.rest') + ' · ✓ ' + t('summary.tasks') + '</p><button class="btn sm navy mt" data-act="go-report">📈 ' + t('report.open') + '</button></div>';
  },
});
ACTIONS['summary-week'] = d => { ui.summaryWeek = d.w; render(); };
