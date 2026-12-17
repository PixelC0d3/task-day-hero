'use strict';
/* T20 · Approve tasks: queue grouped by profile, approve, approve all, "try again" (RF-APR-01, RF-APR-02, RF-APR-04, RF-APR-05). */

const entryKey = e => e.profile + '|' + e.task + '|' + e.date;
const findEntry = k => S.log.find(e => entryKey(e) === k && e.status === 'done');
function markedWhen(e) {
  const today = Dates.today();
  const day = e.date === today ? '' : e.date === Dates.add(today, -1) ? t('common.yesterday') : formatDate(e.date);
  return (day ? day + ' · ' : '') + Dates.hhmm(e.markedAt);
}
function approveRow(e) {
  const k = esc(entryKey(e));
  const late = Clock.now() >= Dates.approvalDeadline(e.date);
  const hint = late ? '<span class="tag late">⏰ ' + t('approve.late') + '</span>' :
    e.date !== Dates.today() && e.required ? '<span class="tag">' + t('approve.window', { day: formatDate(e.date) }) + '</span>' : '';
  return '<div class="arow"><span class="ico">' + taskArt(e.icon) + '</span><span class="nm">' + esc(e.title) +
    '<small>' + markedWhen(e) + ' · +' + Engine.taskStars(S, e.base) + ' ⭐' + (e.required ? '' : ' · ' + t('home.extra')) + '</small>' + hint + '</span>' +
    '<span class="acts"><button class="btn sm ghost" data-act="apr-retry" data-k="' + k + '">↺ ' + t('approve.retry') + '</button>' +
    '<button class="btn sm teal" data-act="apr-ok" data-k="' + k + '">✓ ' + t('approve.ok') + '</button></span></div>';
}
SCREENS.approve = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    const groups = Engine.queue(S);
    const body = groups.length ? groups.map(g => '<section class="agroup"><header>' + faceBadge(g.profile) + '<b class="grow">' + esc(g.profile.name) +
      ' <span class="sub">(' + g.entries.length + ')</span></b><button class="btn sm navy" data-act="apr-all" data-p="' + g.profile.id + '">✓✓ ' + t('approve.all') + '</button></header>' +
      g.entries.map(approveRow).join('') + '</section>').join('') :
      '<div class="empty">' + sprite(pick(['capi', 'caramelo', 'mingau']), 5, 'hop') + '<p class="b">' + t('approve.empty') + '</p></div>';
    const everyone = groups.length > 1 ? '<button class="btn teal mt" data-act="apr-all">✓✓ ' + t('approve.everyone') + '</button>' : '';
    return '<div class="page wide">' + parentHeader(t('approve.title'), 'panel-back') + body + everyone + '</div>';
  },
};
function afterApproval(P, before, stars) {
  const day = P.celebrations.find(c => c.type === 'day' && !before.includes(c.id));
  toast(day ? t('approve.daydone', { name: P.name, n: day.streak }) : t('approve.credited', { n: stars, name: P.name }));
}
ACTIONS['apr-ok'] = (d, el) => {
  const e = findEntry(d.k);
  if (!e) return render();
  const spot = el.getBoundingClientRect();
  const P = Engine.profile(S, e.profile);
  const before = P.celebrations.map(c => c.id);
  const r = Sync.approve(S, e); // a kid who plays on another device gets it there (online family)
  commit();
  burst(spot); // RF-V1-08
  if (r && r.remote) toast(t('family.sent', { name: P.name })); else afterApproval(P, before, e.stars);
};
ACTIONS['apr-all'] = (d, el) => {
  const spot = el.getBoundingClientRect();
  const ps = d.p ? [Engine.profile(S, d.p)] : S.profiles.slice();
  const before = new Map(ps.map(P => [P.id, P.celebrations.map(c => c.id)]));
  let last = null;
  for (const P of ps) { const r = Sync.approveAll(S, P.id); if (r.count) last = [P, r.stars, r.remote]; }
  commit();
  if (last) burst(spot, 24);
  if (last && last[2]) toast(t('family.sent', { name: last[0].name }));
  else if (last) afterApproval(last[0], before.get(last[0].id), last[1]);
};
/* RF-TAR-02: "try again" with an optional message the kid sees on the task until marking it again. */
const RETRY_CHIPS = ['retry.chip.1', 'retry.chip.2', 'retry.chip.3', 'retry.chip.4'];
ACTIONS['apr-retry'] = d => {
  const e = findEntry(d.k);
  if (!e) return;
  const P = Engine.profile(S, e.profile);
  openModal('<h2 class="pf t-m">↺ ' + t('approve.retry') + '</h2><p class="b mt">' + taskArt(e.icon) + ' ' + esc(e.title) + '</p>' +
    '<label class="lbl mt" for="retry-note">' + t('retry.note', { name: esc(P.name) }) + '</label>' +
    '<input class="field" id="retry-note" maxlength="' + RULES.retryNoteMax + '" autocomplete="off" placeholder="' + t('retry.placeholder') + '">' +
    '<div class="chips mt">' + RETRY_CHIPS.map(k => '<button class="chip" data-act="retry-chip" data-v="' + esc(t(k)) + '">' + t(k) + '</button>').join('') + '</div>' +
    '<div class="row gap mt2"><button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn navy" data-act="retry-send" data-k="' + esc(d.k) + '">' + t('retry.send') + '</button></div>');
};
ACTIONS['retry-chip'] = d => { const f = $('#retry-note'); f.value = d.v; f.focus(); };
ACTIONS['retry-send'] = d => {
  const e = findEntry(d.k);
  const note = $('#retry-note').value;
  closeModal();
  if (e && Sync.retry(S, e, note)) { commit(); toast(t('approve.retried')); }
};
ACTIONS['go-approve'] = () => go('approve');
/* The lock opens straight on the queue when there is something to approve. */
ACTIONS.parents = () => {
  rememberKid();
  const next = () => go(Engine.pending(S).length ? 'approve' : 'panel');
  parentsUnlocked() ? next() : askPin(next);
};

PANEL_CARDS.push({
  order: 10,
  render() {
    const n = Engine.pending(S).length;
    return '<div class="pcardp"><h2>✅ ' + t('approve.title') + '</h2><p class="b">' + (n ? tn('panel.pending', n) : t('approve.empty')) + '</p>' +
      (n ? '<button class="btn teal mt" data-act="go-approve">' + t('approve.open', { n }) + '</button>' : '') + '</div>';
  },
});
/* RN-19 and RNF-10: warnings for the parents. */
PANEL_CARDS.push({
  order: 0,
  render() {
    let html = '';
    const w = S.clockWarning;
    if (w) html += '<div class="alert' + (w.over ? '' : ' danger') + '">🕒 ' + t(w.over ? 'clock.over' : 'clock.behind', { seen: formatDate(w.seen), found: formatDate(w.found) }) +
      (w.over ? ' <button class="btn sm" data-act="clock-ok">' + t('common.ok') + '</button>' : '') + '</div>';
    if (S.storageError) html += '<div class="alert danger">💾 ' + t('storage.error') + '</div>';
    return html;
  },
});
ACTIONS['clock-ok'] = () => { S.clockWarning = null; commit(); };
