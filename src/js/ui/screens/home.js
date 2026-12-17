'use strict';
/* T8 · Home: house, counters and today's tasks (RF-TAR-03..06, RF-PTS-03, RF-PET-05). */

function hud(P) {
  return '<div class="hud" id="hud">' + faceBadge(P) + '<div class="who"><span class="nm">' + esc(P.name) + '</span><span class="stats">' +
    '<span class="pill" aria-label="' + t('home.stars', { n: P.starsTotal }) + '">' + sprite('star') + '<span id="hud-stars">' + formatNumber(P.starsTotal) + '</span></span>' +
    '<button class="pill" data-act="nav" data-s="streak" aria-label="' + t('home.streak', { n: P.streak }) + '">' + sprite('fire') + P.streak + '</button>' +
    (P.shields ? '<span class="pill">' + sprite('shield') + P.shields + '</span>' : '') + '</span></div>' +
    '<span id="hud-extra"></span>' + muteButton() + lockButton() + '<button class="ibtn" data-act="switch-player" aria-label="' + t('nav.switch') + '">👥</button></div>';
}
ACTIONS['switch-player'] = () => { ui.profileId = null; go('players'); };

function taskRow(P, tk, today) {
  const { state, entry } = Engine.taskState(S, P, tk, today);
  const stars = '<span class="stars">+' + (entry && entry.stars ? entry.stars : Engine.taskStars(S, tk.stars)) + sprite('star') + '</span>';
  let action;
  if (state === 'approved') action = '<span class="st">✓ ' + t('home.approved') + '</span>';
  else if (state === 'waiting') action = '<span class="st waiting">⏳ ' + t('home.waiting') + '</span><button class="btn sm" data-act="undo" data-t="' + tk.id + '">↩ ' + t('home.undo') + '</button>';
  else action = '<button class="btn sm teal" data-act="done" data-t="' + tk.id + '">✋ ' + t('home.done') + '</button>';
  const note = state === 'retry' ? '<span class="note">↺ ' + t('home.retry') + (entry.note ? ' · 💬 ' + esc(entry.note) : '') + '</span>' : '';
  const fx = ui.fx && ui.fx.task === tk.id ? ' fx-' + ui.fx.kind : ''; // RF-V1-08: the row just marked or undone moves once
  return '<div class="task ' + state + fx + '" data-t="' + tk.id + '"><span class="ico">' + taskArt(tk.icon, 2) + '</span><span class="nm">' + esc(tk.title) +
    (tk.required ? '' : '<small>' + t('home.extra') + '</small>') + note + '</span><span class="act">' + stars + action + '</span></div>';
}
function goalBox(info) {
  if (info.rest) return '<div class="goal b">😴 ' + t('home.rest') + '</div>';
  if (!info.total) return '';
  const setting = Engine.goalSetting(S, Dates.today());
  const pct = info.goal ? Math.min(100, Math.round(info.approved / info.goal * 100)) : 100;
  return '<div class="goal' + (pct >= 100 ? ' full' : '') + '"><div class="row between"><b>' + t('home.today') + '</b><span class="b">' + t('home.goal', { a: Math.min(info.approved, info.goal), b: info.goal }) +
    ' · <span class="sub">' + (setting === 'all' ? t('home.goal.all') : t('home.goal.min', { n: info.goal })) + '</span></span></div>' +
    '<div class="bar"><b style="width:' + pct + '%"></b></div></div>';
}
/* RF-SEQ-04 / RF-SEQ-05: a positive message after a missed day, or the shield that saved the streak. */
function noticesHtml(P) {
  return Engine.notices(P).map(n => '<div class="notice ' + n.type + '" role="status">' + (n.type === 'shield' ? sprite('shield', 2) : '🌱') + '<span>' +
    (n.type === 'shield' ? t('notice.shield') : t('notice.reset', { Pet: petWithArticle(P.activePet, true), _g: petG(P.activePet) })) +
    '</span><button class="btn sm" data-act="notice-ok" data-id="' + n.id + '">' + t('common.ok') + '</button></div>').join('');
}
ACTIONS['notice-ok'] = d => { Engine.dismissNotice(currentProfile(), d.id); commit(); };
SCREENS.home = {
  after() {
    const P = currentProfile();
    if (ui.tour) return showTour(); // the house was drawn again during the tour
    if (tourNeeded(P)) return startTour(); // RF-V1-01: first visit
    const fx = ui.fx;
    ui.fx = null;
    if (fx && fx.kind === 'done') { petCheer(); burst($('.task.fx-done .ico')); }
    startCelebrations(P);
  },
  render() {
    const P = currentProfile();
    if (!P) return '';
    const today = Dates.today();
    const info = Engine.dayInfo(S, P, today);
    const isApproved = tk => Engine.taskState(S, P, tk, today).state === 'approved';
    // parents' order, approved tasks move to the end (RF-TAR-03)
    const list = Engine.tasksFor(S, P, today).sort((a, b) => isApproved(a) - isApproved(b));
    const tasks = list.length ? list.map(tk => taskRow(P, tk, today)).join('') :
      '<div class="empty">' + (S.tasks.some(tk => tk.profiles.includes(P.id)) ? t('home.nothing') : '🙋 ' + t('home.empty')) + '</div>';
    return kidShell('home', '<div class="casa"><div class="col col-l">' + hud(P) + '<div id="msg-slot">' + noticesHtml(P) + '</div>' + houseScene(P, { missing: Engine.isMissing(S, P) }) + goalBox(info) +
      '<div id="box-slot">' + boxButton(P) + '</div><div id="pot-slot">' + potCard() + '</div></div><div class="col col-r"><h2 class="pf t-m sec-t">' + t('home.today') +
      '<span class="sub">' + t('weekday.full.' + Dates.weekday(today)) + '</span>' +
      '<button class="ibtn sm help" data-act="tour" aria-label="' + t('tour.help') + '" title="' + t('tour.help') + '">?</button></h2><div class="tasks" id="tasks">' + tasks + '</div></div></div>');
  },
};
ACTIONS.done = d => {
  const e = Engine.markDone(S, currentProfile(), d.t);
  if (!e) return;
  ui.fx = { task: d.t, kind: 'done' };
  commit();
  if (e.status === 'done') toast(t('home.marked'));
};
ACTIONS.undo = d => { if (Engine.undoDone(S, currentProfile(), d.t)) { ui.fx = { task: d.t, kind: 'undo' }; commit(); toast(t('home.undone')); } };
