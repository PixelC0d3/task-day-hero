'use strict';
/* Panel cards: week summary per profile (RF-PAI-04) and the backup reminder (RF-DAD-04). */

PANEL_CARDS.push({
  order: 11,
  render() {
    if (!S.profiles.length || (S.cloud && S.cloud.error !== 'gone')) return ''; // an online family has its copy in the server
    const age = Engine.backupAge(S);
    if (age !== null && age <= RULES.backupReminderDays) return '';
    return '<div class="card alert">' + icon('save') + '<p class="grow">' + (age === null ? t('backup.never') : t('backup.old', { n: age })) + '</p><button class="btn sm navy" data-act="go-data">' + t('data.export') + '</button></div>';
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
    const cols = [['fire_s', t('summary.done')], ['shield_s', t('summary.shield')], ['moon_s', t('summary.rest')], ['check_s', t('summary.tasks')], ['star_s', t('common.stars')]];
    const prev = Dates.add(start, -7), next = Dates.add(start, 7);
    return panelCard('calendar', t('summary.title'), '<div class="row between"><button class="ibtn sm" data-act="summary-week" data-w="' + prev + '" aria-label="' + t('summary.prev') + '">' + icon('left') + '</button>' +
      '<b>' + (start === thisWeek ? t('summary.this') : formatDate(start) + ' – ' + formatDate(Dates.add(start, 6))) + '</b>' +
      '<button class="ibtn sm" data-act="summary-week" data-w="' + next + '" aria-label="' + t('summary.next') + '"' + (next > thisWeek ? ' disabled' : '') + '>' + icon('right') + '</button></div>' +
      '<table class="sumtab"><thead><tr><th></th>' + cols.map(([pic, label]) => '<th title="' + label + '">' + icon(pic) + '</th>').join('') + '</tr></thead>' +
      '<tbody>' + rows + '</tbody></table><p class="sub keys">' + cols.map(([pic, label]) => '<span>' + icon(pic) + label + '</span>').join('') + '</p>');
  },
});
ACTIONS['summary-week'] = d => { ui.summaryWeek = d.w; render(); };
