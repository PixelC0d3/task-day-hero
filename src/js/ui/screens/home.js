'use strict';
/* T8 · Home: house, counters and today's tasks (RF-TAR-03..06, RF-PTS-03, RF-PET-05). */

/** One line over the scene: who plays (touch the face to change), stars, coins (they open the shop), sound, parents; under it streak and shields. */
function hud(P, missing) {
  return '<div id="hud"><div class="hud"><button class="who" data-act="switch-player" aria-label="' + t('nav.switch') + '" title="' + t('nav.switch') + '">' + faceBadge(P) + '</button>' +
    '<div class="grow"><span class="nm pf">' + esc(P.name) + '</span><span class="stats"><button class="pill" data-act="nav" data-s="pets" aria-label="' + t('home.stars', { n: P.starsTotal }) + ' · ' + t('nav.pets') + '">' + icon('star_s') + '<span id="hud-stars">' + formatNumber(P.starsTotal) + '</span></button><button class="pill coins" data-act="nav" data-s="shop" aria-label="' + t('home.coins', { n: P.coins }) + ' · ' + t('nav.shop') + '">' + icon('coin_s') + '<span id="hud-coins">' + formatNumber(P.coins) + '</span></button></span></div>' +
    '<span id="hud-extra"></span>' + muteButton() + lockButton() + '</div><div class="hud2"><div class="stats"><button class="pill" data-act="nav" data-s="streak" aria-label="' + t('home.streak', { n: P.streak }) + '">' + icon('fire_s') + P.streak + '</button>' +
    (P.shields ? '<span class="pill">' + icon('shield_s') + P.shields + '</span>' : '') + (missing ? '<button class="bubble" data-act="pet-open" data-pet="' + P.activePet + '">' + t('pets.missing.bubble') + '</button>' : '') + // on a phone it takes the place of the level: the scene has no room for it
    '<button class="pill" data-act="pet-open" data-pet="' + P.activePet + '" aria-label="' + petWithArticle(P.activePet, true) + ' · ' + t('level.n', { n: Engine.levelOf(P, P.activePet) }) + '">' + icon('paw_s') + t('level.short', { n: Engine.levelOf(P, P.activePet) }) + '</button></div>' +
    '<button class="ibtn tx" id="to-decor" data-act="decor-open" data-pet="' + P.activePet + '">' + icon('brush') + t('decor.btn') + '</button></div></div>';
}
/** A long name takes smaller letters to stay whole in its line. */
function fitName() {
  const el = $('.hud .nm');
  if (el) for (let px = 18; px > 11; px--) { el.style.fontSize = px + 'px'; if (el.scrollWidth <= el.clientWidth) break; }
}
window.addEventListener('resize', fitName);
/** Required tasks of today marked by the kid and not checked by the parents yet. */
const waitingToday = P => S.log.filter(e => e.profile === P.id && e.date === Dates.today() && e.status === 'done' && e.required).length;
ACTIONS['switch-player'] = () => { ui.profileId = null; go('players'); };

function taskRow(P, tk, today) {
  const { state, entry } = Engine.taskState(S, P, tk, today);
  const stars = '<span class="stars">+' + (entry && entry.stars ? entry.stars : Engine.taskStars(S, tk.stars)) + icon('star_s') + '</span>';
  let action, st = '';
  if (state === 'approved') action = '<span class="okmark" title="' + t('home.approved') + '" role="img" aria-label="' + t('home.approved') + '">' + icon('check') + '</span>';
  else if (state === 'waiting') {
    st = '<span class="st">' + icon('clock_s') + t('home.waiting') + '</span>';
    action = '<button class="btn sm" data-act="undo" data-t="' + tk.id + '" title="' + t('home.undo') + '" aria-label="' + t('home.undo') + '">' + icon('undo') + '</button>';
  } else action = '<button class="btn go" data-act="done" data-t="' + tk.id + '">' + t('home.done') + '</button>';
  const note = state === 'retry' ? '<span class="note"><b>' + t('home.retry') + '</b>' + (entry.note ? '<br>“' + esc(entry.note) + '”' : '') + '</span>' : '';
  const fx = ui.fx && ui.fx.task === tk.id ? ' fx-' + ui.fx.kind : ''; // RF-V1-08: the row just marked or undone moves once
  return '<div class="task card ' + state + fx + '" data-t="' + tk.id + '"><span class="ico">' + taskArt(tk.icon, 2) + '</span><span class="nm">' + esc(tk.title) +
    '<span class="info">' + stars + (tk.required ? '' : '<span class="chip">' + t('home.extra') + '</span>') + st + '</span></span>' + action + note + '</div>';
}
/** Today's goal: one stone per task on the way to the box (a bar when the way is long). */
function goalBox(info, waiting) {
  if (info.rest) return '<div class="goal row">' + icon('moon') + '<b class="grow">' + t('home.rest') + '</b></div>';
  if (!info.total) return '';
  const setting = Engine.goalSetting(S, Dates.today()), n = info.goal, a = Math.min(info.approved, n);
  const way = n && n <= 8 ? '<ol class="trail" aria-hidden="true">' + Array.from({ length: n }, (_, i) => '<li class="' + (i < a ? 'on' : i < a + waiting ? 'wait' : '') + '">' + (i < a ? icon('paw_s') : i < a + waiting ? icon('clock_s') : '') + '</li>').join('') + '</ol>' :
    '<div class="bar"><b style="width:' + (n ? Math.round(a / n * 100) : 100) + '%"></b></div>';
  return '<div class="goal' + (a >= n ? ' full' : '') + '"><div class="row between"><b class="pf t-m">' + t('home.goal.title') + '</b><span class="sub">' + (setting === 'all' ? t('home.goal.all') : t('home.goal.min', { n })) +
    '</span><b class="count">' + t('home.goal', { a, b: n }) + '</b></div>' + way + '</div>';
}
/* RF-SEQ-04 / RF-SEQ-05: a positive message after a missed day, or the shield that saved the streak. RF-MOE-05: the coins to start with, and the way to the shop. */
function noticesHtml(P) {
  return Engine.notices(P).map(n => '<div class="notice card ' + n.type + '" role="status">' + icon({ shield: 'shield', shop: 'shop' }[n.type] || 'sprout') + '<span class="grow">' +
    t('notice.' + n.type, { n: n.coins, Pet: petWithArticle(P.activePet, true), _g: petG(P.activePet) }) +
    '</span><button class="btn sm' + (n.type === 'shop' ? ' gold" data-s="shop' : '') + '" data-act="notice-ok" data-id="' + n.id + '">' + t(n.type === 'shop' ? 'nav.shop' : 'common.ok') + '</button></div>').join('');
}
/** What is new, once, for who played before this version (RF-V1-11). */
const newsHtml = P => (P.news !== 'park' ? '' : '<div class="notice card shop" role="status">' + icon('balloon') + '<span class="grow">' + t('news.park') + '</span><span class="col"><button class="btn sm gold" data-act="news-ok" data-s="play">' + t('nav.play') + '</button><button class="btn sm" data-act="news-ok">' + t('common.ok') + '</button></span></div>');
ACTIONS['news-ok'] = d => { currentProfile().news = null; commit(); if (d.s) go(d.s); };
ACTIONS['notice-ok'] = d => { Engine.dismissNotice(currentProfile(), d.id); commit(); if (d.s) go(d.s); };
SCREENS.home = {
  after() {
    fitName();
    const P = currentProfile();
    if (ui.tour) return showTour(); // the house was drawn again during the tour
    if (tourNeeded(P)) return startTour(); // RF-V1-01: first visit
    const fx = ui.fx;
    ui.fx = null;
    if (fx && fx.kind === 'done') { petCheer(); PetPlay.set($('#scene .kidfig'), 'cheer', 1500); burst($('.task.fx-done .ico')); }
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
      '<div class="empty">' + icon('hand') + '<p>' + (S.tasks.some(tk => tk.profiles.includes(P.id)) ? t('home.nothing') : t('home.empty')) + '</p></div>';
    const goal = goalBox(info, waitingToday(P)), box = boxButton(P), pot = potCard(), missing = Engine.isMissing(S, P);
    return kidShell('home', '<div class="casa"><div class="col-l"><div class="front">' + houseScene(P, { missing }) + hud(P, missing) + '</div><div id="msg-slot">' + newsHtml(P) + noticesHtml(P) + '</div>' +
      (goal || box ? '<div class="quest card">' + goal + '<div id="box-slot">' + box + '</div></div>' : '') + '<div id="pot-slot">' + pot + (S.familyName ? '' : enterCard()) + '</div></div><div class="col-r"><div class="sec-t"><h2 class="pf t-m grow">' + t('home.today') +
      '</h2><span class="sub">' + t('weekday.full.' + Dates.weekday(today)) + '</span><button class="ibtn" data-act="tour" aria-label="' + t('tour.help') + '" title="' + t('tour.help') + '">' + icon('help') + '</button></div><div class="tasks" id="tasks">' + tasks + '</div></div></div>');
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
