'use strict';
/* T21 · Tasks: list, reorder, create/edit and delete (RF-TAR-01); templates in templates.js (RF-TAR-02).
 * The list of one kid (ui.taskKid, RF-TAR-09) shows every task of the family with a box: a tap gives it to the kid or takes it away. */

const dayLetters = days => [1, 2, 3, 4, 5, 6, 0].map(d => '<i class="' + (days.includes(d) ? 'on' : '') + '">' + t('weekday.letter.' + d) + '</i>').join('');
SCREENS.tasks = {
  parent: true,
  tab: 'tasks',
  render() {
    if (!parentsUnlocked()) return '';
    const list = S.tasks.slice().sort((a, b) => a.order - b.order);
    const kid = S.profiles.length > 1 && Engine.profile(S, ui.taskKid);
    const rows = kid ? list.map(tk => '<div class="trow">' + tickRow(String(tk.profiles.includes(kid.id)), tk.icon, esc(tk.title), taskMeta(tk), 'data-act="task-give" data-t="' + tk.id + '"') +
      '<button class="ibtn sm" data-act="task-edit" data-t="' + tk.id + '" aria-label="' + t('task.edit') + ': ' + esc(tk.title) + '">' + icon('pencil') + '</button></div>').join('') : list.map((tk, i) => '<div class="trow"' + (ui.taskSort ? '' : ' data-act="task-edit" data-t="' + tk.id + '"') + '>' + taskArt(tk.icon) + '<button class="nm grow" data-act="task-edit" data-t="' + tk.id + '"><b>' + esc(tk.title) + '</b>' +
      taskMeta(tk) +
      '<span class="faces">' + (tk.profiles.length ? tk.profiles.map(id => Engine.profile(S, id)).filter(Boolean).map(P => faceBadge(P)).join('') : '<span class="err">' + t('task.noProfile') + '</span>') + '</span></button>' +
      (ui.taskSort ? '<span class="move"><button class="ibtn sm" data-act="task-move" data-t="' + tk.id + '" data-d="-1" aria-label="' + t('task.up') + '"' + (i ? '' : ' disabled') + '>' + icon('up') + '</button>' +
      '<button class="ibtn sm" data-act="task-move" data-t="' + tk.id + '" data-d="1" aria-label="' + t('task.down') + '"' + (i < list.length - 1 ? '' : ' disabled') + '>' + icon('down') + '</button></span>' : icon('right', 'go')) + '</div>').join('');
    return '<div class="page wide">' + parentHeader(t('task.title')) +
      '<div class="row gap"><button class="btn teal" data-act="task-new">' + icon('plus') + t('task.new') + '</button><button class="btn" data-act="go-templates">' + icon('list') + t('tpl.open') + '</button></div>' +
      '<div class="card mt">' + panelRows('tasks') + '</div>' + (rows ? '<div class="card mt">' + (S.profiles.length > 1 ? kidChips('task-kid', kid ? kid.id : 'all', id => '<small>' + S.tasks.filter(tk => tk.profiles.includes(id)).length + '</small>') +
      '<p class="sub small tplhint">' + (kid ? t('task.hint.one', { name: esc(kid.name) }) : t('task.hint.all')) + '</p>' : '') + '<div class="rows">' + rows + '</div>' + (!kid && list.length > 1 ? '<button class="btn sm mt" data-act="task-sort" aria-pressed="' + !!ui.taskSort + '">' + t(ui.taskSort ? 'task.sorted' : 'task.sort') + '</button>' : '') + '</div>' : '<div class="empty mt">' + t('task.empty') + '</div>') + '</div>';
  },
};
/** Days, stars and marks of a task, under its name. */
const taskMeta = tk => '<span class="meta"><span class="days">' + dayLetters(tk.days) + '</span><span class="stars">+' + tk.stars + icon('star_s') + '</span>' + (tk.required ? '' : ' · ' + t('task.optional')) + (tk.trusted ? ' · ' + t('task.trusted') : '') + '</span>';
ACTIONS['task-kid'] = d => { ui.taskKid = d.id; ui.taskSort = false; render(); };
ACTIONS['task-give'] = d => {
  const tk = S.tasks.find(x => x.id === d.t), P = Engine.profile(S, ui.taskKid);
  if (!tk || !P) return render(); // it was deleted on another device
  const over = Engine.giveTask(S, tk.id, P.id, !tk.profiles.includes(P.id));
  if (over) return toast(t('task.err.limit', { name: P.name, day: t('weekday.full.' + over.day) }), 4000);
  commit();
};
ACTIONS['task-sort'] = () => { ui.taskSort = !ui.taskSort; render(); };
ACTIONS['task-move'] = d => { if (Engine.moveTask(S, d.t, Number(d.d))) commit(); };
ACTIONS['task-new'] = () => { ui.taskDraft = Engine.blankTask(S, ui.taskKid); ui.taskErr = {}; go('task-edit'); };
ACTIONS['task-edit'] = d => { const tk = S.tasks.find(x => x.id === d.t); if (tk) { ui.taskDraft = clone(tk); ui.taskErr = {}; go('task-edit'); } };

SCREENS['task-edit'] = {
  parent: true,
  render() {
    const d = ui.taskDraft;
    if (!parentsUnlocked() || !d) return '';
    const E = ui.taskErr || {};
    const err = k => (E[k] ? '<p class="err">' + t('task.err.' + k + (k === 'title' ? '.' + E.title : ''), E.limit ? { name: esc((Engine.profile(S, E.limit.pid) || {}).name), day: t('weekday.full.' + E.limit.day) } : {}) + '</p>' : '');
    const preset = Object.entries(DIFFICULTY).find(([, v]) => v === d.stars);
    const seg = Object.entries(DIFFICULTY).map(([k, v]) => '<button data-act="task-stars" data-v="' + v + '" aria-pressed="' + (d.stars === v) + '">' + t('task.diff.' + k) + '<br>' + v + ' ' + icon('star_s') + '</button>').join('') +
      '<button data-act="task-stars" data-v="free" aria-pressed="' + !preset + '">' + t('task.diff.free') + '</button>';
    const tog = (k, label, hint) => '<button class="tog" role="switch" data-act="task-tog" data-k="' + k + '" aria-checked="' + !!d[k] + '"><span class="txt">' + label + '<small>' + hint + '</small></span><span class="sw"></span></button>';
    return '<div class="page">' + parentHeader(t(d.id ? 'task.edit' : 'task.new'), 'task-cancel') +
      '<label class="lbl" for="tk-title">' + t('task.name') + '</label><textarea class="field" id="tk-title" rows="2" maxlength="' + RULES.taskTitleMax + '" enterkeyhint="done" autocomplete="off">' + esc(d.title) + '</textarea><p class="sub small count" id="tk-n">' + titleCount(d.title) + '</p>' + err('title') +
      '<p class="lbl mt">' + t('task.icon') + '</p><div class="icons">' + TASK_ICONS.map(ic => '<button data-act="task-icon" data-v="' + ic + '" aria-label="' + ic + '" aria-pressed="' + (d.icon === ic) + '">' + taskArt(ic) + '</button>').join('') + '</div>' +
      '<p class="lbl mt">' + t('task.stars') + '</p><div class="seg">' + seg + '</div>' +
      (preset ? '' : '<input class="field mt" id="tk-stars" type="number" inputmode="numeric" min="1" max="50" value="' + d.stars + '" aria-label="' + t('task.stars') + '">') + err('stars') +
      '<p class="lbl mt">' + t('task.days') + '</p><div class="seg days">' + [1, 2, 3, 4, 5, 6, 0].map(n => '<button data-act="task-day" data-v="' + n + '" aria-pressed="' + d.days.includes(n) + '" aria-label="' + t('weekday.full.' + n) + '">' + t('weekday.letter.' + n) + '</button>').join('') + '</div>' + err('days') +
      '<p class="lbl mt">' + t('task.profiles') + '</p><div class="kchips">' + S.profiles.map(P => '<button class="chip kchip tick" role="checkbox" data-act="task-prof" data-v="' + P.id + '" aria-checked="' + d.profiles.includes(P.id) + '"><span class="box" aria-hidden="true">' + (d.profiles.includes(P.id) ? icon('check_s') : '') + '</span>' + faceBadge(P) + '<span>' + esc(P.name) + '</span></button>').join('') + '</div>' + err('profiles') + err('limit') +
      '<div class="mt">' + tog('required', t('task.required'), t('task.required.hint')) + tog('trusted', t('task.trusted'), t('task.trusted.hint')) + '</div>' +
      (d.id ? '<button class="btn ghost danger mt" data-act="task-del">' + t('task.delete') + '</button>' : '') + '<div class="foot"><button class="btn navy" data-act="task-save">' + t('common.save') + '</button></div></div>';
  },
};
const titleCount = s => s.length + '/' + RULES.taskTitleMax;
document.addEventListener('input', e => { if (e.target.id === 'tk-title') $('#tk-n').textContent = titleCount(e.target.value); });
document.addEventListener('keydown', e => { if (e.target.id === 'tk-title' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }); // the name is one line, only shown in two
/* Keep what was typed before redrawing for a toggle. */
function readTaskInputs() {
  const d = ui.taskDraft;
  const ti = $('#tk-title'); if (ti) d.title = ti.value;
  const st = $('#tk-stars'); if (st) d.stars = Number(st.value);
}
function taskSet(fn) { readTaskInputs(); fn(ui.taskDraft); render(); }
ACTIONS['task-icon'] = x => taskSet(d => { d.icon = x.v; });
ACTIONS['task-stars'] = x => taskSet(d => { d.stars = x.v === 'free' ? (Object.values(DIFFICULTY).includes(d.stars) ? 15 : d.stars) : Number(x.v); });
ACTIONS['task-day'] = x => taskSet(d => { const n = Number(x.v); d.days = d.days.includes(n) ? d.days.filter(y => y !== n) : d.days.concat(n); });
ACTIONS['task-prof'] = x => taskSet(d => { d.profiles = d.profiles.includes(x.v) ? d.profiles.filter(y => y !== x.v) : d.profiles.concat(x.v); });
ACTIONS['task-tog'] = x => taskSet(d => { d[x.k] = !d[x.k]; });
ACTIONS['task-cancel'] = () => { ui.taskDraft = null; go('tasks'); };
ACTIONS['task-save'] = () => {
  readTaskInputs();
  const r = Engine.saveTask(S, ui.taskDraft);
  if (!r.ok) { ui.taskErr = r.errors; render(); const e = $('.err'); if (e) e.scrollIntoView({ block: 'center' }); return; }
  ui.taskDraft = null;
  commit();
  toast(t('task.saved'));
  go('tasks');
};
ACTIONS['task-del'] = () => askModal(t('task.delete.q'), '<p class="mt">' + t('task.delete.text') + '</p>', 'task-del-ok', t('common.delete'), 'rose');
ACTIONS['task-del-ok'] = () => { Engine.deleteTask(S, ui.taskDraft.id); ui.taskDraft = null; closeModal(); commit(); go('tasks'); };

ACTIONS['go-tasks'] = () => go('tasks');
