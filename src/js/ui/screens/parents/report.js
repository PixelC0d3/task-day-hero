'use strict';
/* Parents' report (RF-PAI-06): period and kid filters, headline numbers, tasks per day, the streak calendar,
 * weekdays, kids and tasks. Charts are plain HTML (crisp text at any width); [data-tip] shows a tooltip. */

const REPORT_PERIODS = [7, 30, 90];
const REPORT_ICON = { done: '✓', shield: '🛡️', missed: '✕', rest: '😴', waiting: '⏳', today: '', none: '' };
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

const pctText = r => (r === null ? '—' : Math.round(r * 100) + '%');
const shortDate = d => formatDate(d, { day: '2-digit', month: '2-digit' });
const dayLabel = d => t('weekday.' + Dates.weekday(d)) + ', ' + shortDate(d);

/** Rounds the top of the scale up to a clean number. */
function reportScale(v) {
  const step = v <= 4 ? 1 : v <= 10 ? 2 : v <= 20 ? 5 : v <= 50 ? 10 : v <= 100 ? 20 : 50;
  return Math.max(step * 2, Math.ceil(v / step) * step);
}
/** Columns: the planned tasks as a light track, the done ones on top. cols = [{ x, tip, done, planned, now }]. */
function reportColumns(cols, title) {
  const max = reportScale(Math.max(1, ...cols.map(c => c.planned)));
  const ticks = max % 2 ? [0, max] : [0, max / 2, max];
  const h = v => (v / max * 100).toFixed(1);
  const every = cols.length <= 7 ? 1 : Math.ceil(cols.length / 6);
  return '<div class="vchart" role="group" aria-label="' + esc(title) + '"><div class="vc-y" aria-hidden="true">' +
    ticks.map(v => '<span style="bottom:' + h(v) + '%">' + v + '</span>').join('') + '</div><div class="vc-plot">' +
    ticks.map(v => '<i class="gl" style="bottom:' + h(v) + '%"></i>').join('') + '<div class="vc-cols">' +
    cols.map(c => '<div class="vc-col" data-tip="' + esc(c.tip) + '" role="img" aria-label="' + esc(c.tip) + '">' +
      (c.planned ? '<span class="p" style="height:' + h(c.planned) + '%"></span>' : '') +
      (c.done ? '<span class="d" style="height:' + h(c.done) + '%"></span>' : '') + '</div>').join('') + '</div></div>' +
    '<div class="vc-x" aria-hidden="true">' + cols.map((c, i) => '<span' + (c.now ? ' class="now"' : '') + '>' +
      (c.now || (cols.length - 1 - i) % every === 0 ? esc(c.x) : '') + '</span>').join('') + '</div></div>' +
    '<div class="rlegend"><span><i class="sw d"></i>' + t('report.done') + '</span><span><i class="sw p"></i>' + t('report.planned') + '</span></div>';
}
/** One bar per row: label, a meter and one number. rows = [{ label, tip, rate, off }]. */
function reportMeters(rows) {
  return '<div class="mrows">' + rows.map(r => '<div class="mrow' + (r.off ? ' off' : '') + '" data-tip="' + esc(r.tip) + '"><span class="m-l">' + r.label + '</span>' +
    '<span class="m-b" aria-hidden="true">' + (r.off ? '' : '<i style="width:' + Math.round(r.rate * 100) + '%"></i>') + '</span>' +
    '<b class="m-v">' + (r.off ? t('report.restday') : pctText(r.rate)) + '</b></div>').join('') + '</div>';
}
/** Calendar of the streak days, one row per week, Monday first. */
function reportCalendar(R, kid, small) {
  const head = MONDAY_FIRST.map(wd => '<b aria-hidden="true">' + t('weekday.letter.' + wd) + '</b>').join('');
  let cells = '';
  for (let ws = Dates.weekStart(R.from); ws <= R.to; ws = Dates.add(ws, 7)) {
    for (let i = 0; i < 7; i++) {
      const d = Dates.add(ws, i);
      if (d < R.from || d > R.to) { cells += '<i class="dc out"></i>'; continue; }
      const st = kid.status[d] || 'none';
      const tip = dayLabel(d) + ' · ' + t(st === 'today' || st === 'none' ? 'report.st.' + st : 'streak.st.' + st);
      cells += '<i class="dc st-' + st + '" data-tip="' + esc(tip) + '" role="img" aria-label="' + esc(tip) + '">' + (small ? '' : REPORT_ICON[st] || '') + '</i>';
    }
  }
  return '<div class="dcal"><div class="dname">' + faceBadge(kid.profile) + '<b>' + esc(kid.profile.name) + '</b></div><div class="dgrid' + (small ? ' sm' : '') + '">' + head + cells + '</div></div>';
}

SCREENS.report = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    const n = REPORT_PERIODS.includes(ui.reportDays) ? ui.reportDays : 7;
    const kid = S.profiles.some(P => P.id === ui.reportKid) ? ui.reportKid : 'all';
    const ids = kid === 'all' ? S.profiles.map(P => P.id) : [kid];
    const today = Dates.today();
    const R = Engine.report(S, ids, Dates.add(today, 1 - n), today);
    const T = R.totals;

    const filters = '<div class="rfil"><div class="seg" role="group" aria-label="' + t('report.period') + '">' +
      REPORT_PERIODS.map(d => '<button data-act="report-days" data-n="' + d + '" aria-pressed="' + (d === n) + '">' + t('report.days', { n: d }) + '</button>').join('') + '</div>' +
      (S.profiles.length > 1 ? '<div class="kchips" role="group" aria-label="' + t('report.who') + '"><button class="kchip" data-act="report-kid" data-id="all" aria-pressed="' + (kid === 'all') + '">' + t('report.all') + '</button>' +
        S.profiles.map(P => '<button class="kchip" data-act="report-kid" data-id="' + P.id + '" aria-pressed="' + (kid === P.id) + '">' + faceBadge(P) + '<span>' + esc(P.name) + '</span></button>').join('') + '</div>' : '') + '</div>';

    const closed = T.daysDone + T.daysMissed + T.daysShield;
    const kpi = (label, value, sub) => '<div class="kpi"><span class="k-l">' + label + '</span><b class="k-v">' + value + '</b><span class="k-s">' + sub + '</span></div>';
    const kpis = '<div class="kpis">' +
      kpi(t('report.kpi.done'), formatNumber(T.done), T.waiting ? t('report.waiting', { n: T.waiting }) : t('report.inPeriod')) +
      kpi(t('report.kpi.rate'), pctText(T.rate), t('report.kpi.rate.sub')) +
      kpi(t('report.kpi.days'), closed ? t('report.of', { a: T.daysDone, b: closed }) : '—', T.daysShield ? t('report.kpi.days.shield', { n: T.daysShield }) : t('report.kpi.days.sub')) +
      kpi(t('report.kpi.stars'), '⭐ ' + formatNumber(T.stars), t('report.inPeriod')) + '</div>';

    if (!T.done && !T.closedPlanned && !R.days.some(d => d.planned)) {
      return '<div class="page wide">' + parentHeader(t('report.title'), 'panel-back') + filters + kpis + '<div class="pcardp"><p class="sub">' + t('report.empty') + '</p></div>' + appFooter() + '</div>';
    }

    // tasks per day (per week for 90 days)
    let cols;
    if (n > 30) {
      const weeks = new Map();
      for (const d of R.days) {
        const ws = Dates.weekStart(d.date);
        if (!weeks.has(ws)) weeks.set(ws, { ws, done: 0, planned: 0 });
        const w = weeks.get(ws);
        w.done += d.done;
        w.planned += d.planned;
      }
      cols = [...weeks.values()].map(w => ({ x: shortDate(w.ws), done: w.done, planned: w.planned, now: false,
        tip: t('report.tip.week', { date: shortDate(w.ws < R.from ? R.from : w.ws), a: w.done, b: w.planned }) }));
    } else {
      cols = R.days.map(d => ({ x: d.date === today ? t('report.today') : n <= 7 ? t('weekday.' + Dates.weekday(d.date)) : shortDate(d.date), done: d.done, planned: d.planned, now: d.date === today,
        tip: (d.date === today ? t('report.today') + ', ' + shortDate(d.date) : dayLabel(d.date)) + ' · ' + (d.planned ? t('report.tip.day', { a: d.done, b: d.planned }) : t('report.restday')) }));
    }
    const chartTitle = t(n > 30 ? 'report.perWeek' : 'report.perDay');
    const table = '<details class="rtable"><summary>' + t('report.table') + '</summary><table class="sumtab"><thead><tr><th scope="col">' + t(n > 30 ? 'report.col.week' : 'report.col.day') + '</th><th scope="col">' + t('report.done') + '</th><th scope="col">' + t('report.planned') + '</th></tr></thead><tbody>' +
      cols.map(c => '<tr><td>' + esc(c.x) + '</td><td>' + c.done + '</td><td>' + c.planned + '</td></tr>').join('') + '</tbody></table></details>';
    const perDay = '<div class="pcardp full"><h2>📊 ' + chartTitle + '</h2>' + reportColumns(cols, chartTitle) + table + '</div>';

    // streak calendar
    const small = n > 30;
    const legend = ['done', 'shield', 'missed', 'rest', 'waiting'].map(st => '<span><i class="dc st-' + st + '">' + REPORT_ICON[st] + '</i>' + t('streak.st.' + st) + '</span>').join('');
    const calendar = '<div class="pcardp"><h2>🔥 ' + t('report.calendar') + '</h2><div class="dcals">' + R.kids.map(k => reportCalendar(R, k, small)).join('') + '</div><div class="rlegend">' + legend + '</div></div>';

    // kids side by side
    const byKid = kid === 'all' && R.kids.length > 1 ? '<div class="pcardp"><h2>👧 ' + t('report.byKid') + '</h2>' + reportMeters(R.kids.map(k => ({
      label: faceBadge(k.profile) + '<span class="tx">' + esc(k.profile.name) + '<small>' + t('report.kid.sub', { n: k.done, s: formatNumber(k.stars), k: k.profile.streak }) + '</small></span>',
      tip: t('report.tip.day', { a: k.closedDone, b: k.closedPlanned }), rate: k.rate || 0, off: k.rate === null }))) + '</div>' : '';

    // weekdays, Monday first
    const byWeekday = '<div class="pcardp"><h2>📅 ' + t('report.byWeekday') + '</h2>' + reportMeters(MONDAY_FIRST.map(wd => R.weekdays[wd]).map(w => ({
      label: '<span class="tx">' + t('weekday.full.' + w.wd) + '</span>', tip: t('report.tip.day', { a: w.done, b: w.planned }), rate: w.rate || 0, off: w.rate === null }))) + '</div>';

    // tasks: the best and the most forgotten
    const taskRows = list => reportMeters(list.map(r => ({ label: '<span class="ic" aria-hidden="true">' + esc(r.icon || '') + '</span><span class="tx">' + esc(r.title) + '</span>',
      tip: r.title + ' · ' + t('report.tip.task', { a: r.done, b: r.planned }), rate: r.rate, off: false })));
    let tasks = '';
    if (R.tasks.length > 10) {
      tasks = '<div class="pcardp"><h2>🏅 ' + t('report.best') + '</h2>' + taskRows(R.tasks.slice(0, 5)) + '</div>' +
        '<div class="pcardp"><h2>🧭 ' + t('report.worst') + '</h2>' + taskRows(R.tasks.slice(-5).reverse()) + '</div>';
    } else if (R.tasks.length) tasks = '<div class="pcardp"><h2>🏅 ' + t('report.tasks') + '</h2>' + taskRows(R.tasks) + '</div>';

    const facts = T.retry ? '<p class="sub small">🔁 ' + t('report.retry', { n: T.retry }) + '</p>' : '';
    return '<div class="page wide">' + parentHeader(t('report.title'), 'panel-back') + filters + kpis +
      '<div class="rgrid">' + perDay + calendar + byKid + byWeekday + tasks + '</div>' + facts + '<p class="sub small mt">' + t('report.note') + '</p>' + appFooter() + '</div>';
  },
};
ACTIONS['go-report'] = () => go('report');
ACTIONS['report-days'] = d => { ui.reportDays = Number(d.n); render(); };
ACTIONS['report-kid'] = d => { ui.reportKid = d.id; render(); };

/* Tooltip for [data-tip]: follows the mouse; a tap shows it until the next tap or scroll. Text only (textContent). */
const ReportTip = {
  el: null,
  of: node => (node && node.closest ? node.closest('[data-tip]') : null),
  show(target, x, y) {
    if (!this.el) { this.el = document.createElement('div'); this.el.className = 'vtip'; this.el.setAttribute('role', 'tooltip'); document.body.appendChild(this.el); }
    this.el.textContent = target.getAttribute('data-tip');
    this.el.hidden = false;
    const w = this.el.offsetWidth, h = this.el.offsetHeight;
    this.el.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px';
    this.el.style.top = (y - h - 14 < 8 ? y + 18 : y - h - 14) + 'px';
  },
  hide() { if (ReportTip.el) ReportTip.el.hidden = true; },
};
document.addEventListener('pointerover', ev => { const m = ReportTip.of(ev.target); if (m) ReportTip.show(m, ev.clientX, ev.clientY); });
document.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') { const m = ReportTip.of(ev.target); if (m) ReportTip.show(m, ev.clientX, ev.clientY); } });
document.addEventListener('pointerout', ev => { if (ev.pointerType !== 'touch' && ReportTip.of(ev.target) && !ReportTip.of(ev.relatedTarget)) ReportTip.hide(); });
document.addEventListener('pointerdown', ev => { if (!ReportTip.of(ev.target)) ReportTip.hide(); });
addEventListener('scroll', ReportTip.hide, true);
