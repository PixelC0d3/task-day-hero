'use strict';
/* T21 · Tasks: list, reorder, create/edit, delete and import packs (RF-TAR-01, RF-TAR-02). */

const dayLetters = days => [1, 2, 3, 4, 5, 6, 0].map(d => '<i class="' + (days.includes(d) ? 'on' : '') + '">' + t('weekday.letter.' + d) + '</i>').join('');
SCREENS.tasks = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    const list = S.tasks.slice().sort((a, b) => a.order - b.order);
    const rows = list.map((tk, i) => '<div class="trow"><span class="ico" aria-hidden="true">' + esc(tk.icon) + '</span><button class="nm" data-act="task-edit" data-t="' + tk.id + '"><b>' + esc(tk.title) + '</b>' +
      '<span class="meta"><span class="days">' + dayLetters(tk.days) + '</span> · +' + tk.stars + ' ⭐' + (tk.required ? '' : ' · ' + t('task.optional')) + (tk.trusted ? ' · 🤝' : '') + '</span>' +
      '<span class="faces">' + (tk.profiles.length ? tk.profiles.map(id => Engine.profile(S, id)).filter(Boolean).map(P => faceBadge(P)).join('') : '<span class="err">' + t('task.noProfile') + '</span>') + '</span></button>' +
      '<span class="move"><button class="ibtn sm" data-act="task-move" data-t="' + tk.id + '" data-d="-1" aria-label="' + t('task.up') + '"' + (i ? '' : ' disabled') + '>▲</button>' +
      '<button class="ibtn sm" data-act="task-move" data-t="' + tk.id + '" data-d="1" aria-label="' + t('task.down') + '"' + (i < list.length - 1 ? '' : ' disabled') + '>▼</button></span></div>').join('');
    return '<div class="page wide">' + parentHeader(t('task.title'), 'panel-back') +
      '<div class="row gap"><button class="btn teal" data-act="task-new">+ ' + t('task.new') + '</button><button class="btn" data-act="task-packs">📦 ' + t('task.packs') + '</button></div>' +
      '<div class="tlist mt">' + (rows || '<div class="empty">' + t('task.empty') + '</div>') + '</div></div>';
  },
};
ACTIONS['task-move'] = d => { if (Engine.moveTask(S, d.t, Number(d.d))) commit(); };
ACTIONS['task-new'] = () => { ui.taskDraft = Engine.blankTask(S); ui.taskErr = {}; go('task-edit'); };
ACTIONS['task-edit'] = d => { const tk = S.tasks.find(x => x.id === d.t); if (tk) { ui.taskDraft = clone(tk); ui.taskErr = {}; go('task-edit'); } };

SCREENS['task-edit'] = {
  parent: true,
  render() {
    const d = ui.taskDraft;
    if (!parentsUnlocked() || !d) return '';
    const E = ui.taskErr || {};
    const err = k => (E[k] ? '<p class="err">' + t('task.err.' + k + (k === 'title' ? '.' + E.title : ''), E.limit ? { name: esc((Engine.profile(S, E.limit.pid) || {}).name), day: t('weekday.full.' + E.limit.day) } : {}) + '</p>' : '');
    const preset = Object.entries(DIFFICULTY).find(([, v]) => v === d.stars);
    const seg = Object.entries(DIFFICULTY).map(([k, v]) => '<button data-act="task-stars" data-v="' + v + '" aria-pressed="' + (d.stars === v) + '">' + t('task.diff.' + k) + ' · ' + v + '</button>').join('') +
      '<button data-act="task-stars" data-v="free" aria-pressed="' + !preset + '">' + t('task.diff.free') + '</button>';
    const tog = (k, label, hint) => '<button class="tog" role="switch" data-act="task-tog" data-k="' + k + '" aria-checked="' + !!d[k] + '"><span class="txt">' + label + '<small>' + hint + '</small></span><span class="sw"></span></button>';
    return '<div class="page">' + parentHeader(t(d.id ? 'task.edit' : 'task.new'), 'task-cancel') +
      '<label class="lbl" for="tk-title">' + t('task.name') + '</label><input class="field" id="tk-title" maxlength="' + RULES.taskTitleMax + '" value="' + esc(d.title) + '" autocomplete="off">' + err('title') +
      '<p class="lbl mt">' + t('task.icon') + '</p><div class="icons">' + TASK_ICONS.map(ic => '<button data-act="task-icon" data-v="' + ic + '" aria-pressed="' + (d.icon === ic) + '">' + ic + '</button>').join('') + '</div>' +
      '<p class="lbl mt">' + t('task.stars') + '</p><div class="seg">' + seg + '</div>' +
      (preset ? '' : '<input class="field mt" id="tk-stars" type="number" inputmode="numeric" min="1" max="50" value="' + d.stars + '" aria-label="' + t('task.stars') + '">') + err('stars') +
      '<p class="lbl mt">' + t('task.days') + '</p><div class="seg days">' + [1, 2, 3, 4, 5, 6, 0].map(n => '<button data-act="task-day" data-v="' + n + '" aria-pressed="' + d.days.includes(n) + '" aria-label="' + t('weekday.full.' + n) + '">' + t('weekday.letter.' + n) + '</button>').join('') + '</div>' + err('days') +
      '<p class="lbl mt">' + t('task.profiles') + '</p><div class="seg">' + S.profiles.map(P => '<button class="pbtn" data-act="task-prof" data-v="' + P.id + '" aria-pressed="' + d.profiles.includes(P.id) + '">' + faceBadge(P) + esc(P.name) + '</button>').join('') + '</div>' + err('profiles') + err('limit') +
      '<div class="mt col gap">' + tog('required', t('task.required'), t('task.required.hint')) + tog('trusted', t('task.trusted'), t('task.trusted.hint')) + '</div>' +
      '<button class="btn navy mt2" data-act="task-save">' + t('common.save') + '</button>' +
      (d.id ? '<button class="btn ghost danger mt" data-act="task-del">🗑 ' + t('task.delete') + '</button>' : '') + '</div>';
  },
};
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
ACTIONS['task-del'] = () => openModal('<h2 class="pf t-m">' + t('task.delete.q') + '</h2><p class="mt">' + t('task.delete.text') + '</p><div class="row gap mt2">' +
  '<button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn rose" data-act="task-del-ok">' + t('common.delete') + '</button></div>');
ACTIONS['task-del-ok'] = () => { Engine.deleteTask(S, ui.taskDraft.id); ui.taskDraft = null; closeModal(); commit(); go('tasks'); };

/* RF-TAR-02 after the first use: import a pack for the chosen profiles. */
ACTIONS['task-packs'] = () => { ui.packFor = S.profiles.map(P => P.id); packSheet(); };
function packSheet(msg) {
  const card = id => '<div class="card mt"><b>' + t('setup.pack.' + id) + '</b><ul class="packlist">' + TASK_PACKS[id].map(([icon, key, n]) => '<li><span aria-hidden="true">' + icon +
    '</span><span class="grow">' + t(key) + '</span><span class="pill">+' + n + '</span></li>').join('') + '</ul><button class="btn sm navy" data-act="pack-import" data-p="' + id + '">' + t('setup.pack.use') + '</button></div>';
  openModal('<h2 class="pf t-m">' + t('task.packs') + '</h2><p class="sub">' + t('setup.pack.days') + '</p><p class="lbl mt">' + t('task.profiles') + '</p><div class="seg">' +
    S.profiles.map(P => '<button class="pbtn" data-act="pack-prof" data-v="' + P.id + '" aria-pressed="' + ui.packFor.includes(P.id) + '">' + faceBadge(P) + esc(P.name) + '</button>').join('') + '</div>' +
    (msg ? '<p class="err">' + msg + '</p>' : '') + card('kids') + card('tweens') + '<button class="btn ghost mt" data-act="modal-close">' + t('common.close') + '</button>');
}
ACTIONS['pack-prof'] = x => { ui.packFor = ui.packFor.includes(x.v) ? ui.packFor.filter(y => y !== x.v) : ui.packFor.concat(x.v); packSheet(); };
ACTIONS['pack-import'] = x => {
  if (!ui.packFor.length) return packSheet(t('task.err.profiles'));
  try { Engine.importPack(S, x.p, ui.packFor); } catch (e) { return packSheet(t('setup.pack.limit')); }
  closeModal(); commit(); toast(t('task.imported'));
};

PANEL_ROWS.push({ order: 10, icon: '📝', label: () => t('task.title'), value: () => String(S.tasks.length), act: 'go-tasks' });
ACTIONS['go-tasks'] = () => go('tasks');
