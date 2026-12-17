'use strict';
/* T22 settings: day goal (RF-SEQ-01), rest days (RN-05), profiles: rename and remove (RF-PER-06). */

const goalLabel = g => (g === 'all' ? t('goal.all') : t('goal.min', { n: g }));
PANEL_ROWS.push({ order: 20, icon: '🎯', label: () => t('goal.title'), value: () => goalLabel(S.settings.dayGoal), act: 'set-goal' });
ACTIONS['set-goal'] = () => {
  const g = S.settings.dayGoal;
  const opts = ['all', 1, 2, 3, 4, 5, 6, 7, 8].map(v => '<button data-act="goal-pick" data-v="' + v + '" aria-pressed="' + (String(g) === String(v)) + '">' + (v === 'all' ? t('goal.all') : v) + '</button>').join('');
  openModal('<h2 class="pf t-m">' + t('goal.title') + '</h2><p class="sub">' + t('goal.text') + '</p><div class="seg mt">' + opts + '</div><p class="sub mt">' + t('goal.tomorrow') + '</p>' +
    '<button class="btn ghost mt" data-act="modal-close">' + t('common.close') + '</button>');
};
ACTIONS['goal-pick'] = d => {
  const changed = Engine.setDayGoal(S, d.v === 'all' ? 'all' : Number(d.v));
  closeModal(); commit();
  if (changed) toast(t('goal.saved', { goal: goalLabel(S.settings.dayGoal) }));
};

PANEL_ROWS.push({ order: 30, icon: '😴', label: () => t('rest.title'), value: () => (S.settings.restDays.map(d => t('weekday.letter.' + d)).join(' ') || '—') + (S.profiles.some(P => P.restDays) ? ' *' : ''), act: 'set-rest' });
const dayToggles = (days, act, extra) => '<div class="seg days">' + [1, 2, 3, 4, 5, 6, 0].map(n => '<button data-act="' + act + '" data-v="' + n + '"' + (extra || '') +
  ' aria-pressed="' + days.includes(n) + '" aria-label="' + t('weekday.full.' + n) + '">' + t('weekday.letter.' + n) + '</button>').join('') + '</div>';
ACTIONS['set-rest'] = () => {
  // RF-V1-05: each player can follow the family's rest days or have their own
  const own = S.profiles.map(P => '<div class="restp"><div class="row between"><b class="row gap">' + faceBadge(P) + esc(P.name) + '</b><button class="tog sm" role="switch" data-act="rest-own" data-p="' + P.id +
    '" aria-checked="' + !!P.restDays + '"><span class="txt">' + t('rest.own') + '</span><span class="sw"></span></button></div>' +
    (P.restDays ? dayToggles(P.restDays, 'rest-pday', ' data-p="' + P.id + '"') : '') + '</div>').join('');
  openModal('<h2 class="pf t-m">' + t('rest.title') + '</h2><p class="sub">' + t('rest.text') + '</p><p class="lbl mt">' + t('rest.family') + '</p>' + dayToggles(S.settings.restDays, 'rest-day') +
    (S.profiles.length ? '<p class="lbl mt">' + t('rest.players') + '</p>' + own : '') + '<button class="btn navy mt2" data-act="modal-close">' + t('common.ok') + '</button>');
};
ACTIONS['rest-own'] = d => { const P = Engine.profile(S, d.p); Sync.setRestDays(S, P, P.restDays ? null : S.settings.restDays.slice()); save(); ACTIONS['set-rest'](); render(); };
ACTIONS['rest-pday'] = d => {
  const P = Engine.profile(S, d.p), n = Number(d.v);
  Sync.setRestDays(S, P, P.restDays.includes(n) ? P.restDays.filter(x => x !== n) : P.restDays.concat(n));
  save(); ACTIONS['set-rest'](); render();
};
ACTIONS['rest-day'] = d => {
  const n = Number(d.v);
  const r = S.settings.restDays;
  Engine.setRestDays(S, r.includes(n) ? r.filter(x => x !== n) : r.concat(n));
  save();
  ACTIONS['set-rest']();
  render();
};

/* Profiles */
PANEL_ROWS.push({ order: 40, icon: '👨‍👩‍👧', label: () => t('profiles.title'), value: () => String(S.profiles.length), act: 'go-profiles' });
ACTIONS['go-profiles'] = () => go('profiles');
SCREENS.profiles = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    const rows = S.profiles.map(P => '<div class="prof">' + faceBadge(P, true) + '<span class="grow"><b>' + esc(P.name) + '</b><small>' + formatNumber(P.starsTotal) + ' ⭐ · 🔥 ' + P.streak +
      ' · ' + t('profiles.best', { n: P.bestStreak }) + (Engine.hosts(S, P) ? '' : ' · ☁️ ' + t('profiles.away')) + '</small></span>' + profileButtons(P) + '</div>').join('');
    return '<div class="page wide">' + parentHeader(t('profiles.title'), 'panel-back') + '<div class="plist">' + rows + '</div>' +
      (Engine.canAddProfile(S) ? '<button class="btn teal mt" data-act="prof-new">+ ' + t('players.new') + '</button>' : '<p class="sub mt">' + t('profiles.max', { n: RULES.maxProfiles }) + '</p>') +
      '<div id="prof-extra"></div></div>';
  },
};
/** ✏️ Edit and 🗑️ Delete of one kid (players list and the parents' panel). */
function profileButtons(P) {
  return '<span class="row gap"><button class="btn sm" data-act="prof-edit" data-p="' + P.id + '">✏️ ' + t('common.edit') + '</button>' +
    '<button class="btn sm rose" data-act="prof-del" data-p="' + P.id + '">🗑️ ' + t('profiles.delete') + '</button></span>';
}
/* Panel card: the kids, with Edit and Delete at hand. */
PANEL_CARDS.push({
  order: 35,
  render() {
    if (!S.profiles.length) return '';
    return '<div class="pcardp"><h2>👨‍👩‍👧 ' + t('profiles.title') + '</h2><div class="kidrows">' + S.profiles.map(P => '<div class="kidrow">' + faceBadge(P) + '<b class="grow">' + esc(P.name) + '</b>' + profileButtons(P) + '</div>').join('') + '</div>' +
      (Engine.canAddProfile(S) ? '<button class="btn sm mt" data-act="prof-new">+ ' + t('players.new') + '</button>' : '') + '</div>';
  },
});
ACTIONS['prof-new'] = () => { ui.parentSession = null; ACTIONS['wizard-start'](); };
ACTIONS['prof-edit'] = d => {
  const P = Engine.profile(S, d.p);
  openModal('<h2 class="pf t-m">' + t('profiles.edit', { name: esc(P.name) }) + '</h2><label class="lbl mt" for="pf-name">' + t('profiles.name') + '</label>' +
    '<input class="field" id="pf-name" maxlength="' + RULES.nameMax + '" value="' + esc(P.name) + '" autocomplete="off" autofocus><p class="err" id="pf-err"></p>' +
    '<button class="btn sm mt" data-act="prof-look" data-p="' + P.id + '">👕 ' + t('profiles.lookChange') + '</button>' +
    '<div id="pf-extra"></div><div class="row gap mt"><button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn navy" data-act="prof-save" data-p="' + P.id + '">' + t('common.save') + '</button></div>');
  if (typeof profileExtraEditor === 'function') profileExtraEditor(P);
};
ACTIONS['prof-save'] = d => {
  const v = Sync.rename(S, d.p, $('#pf-name').value);
  if (!v.ok) { $('#pf-err').textContent = t('wizard.name.' + v.code); return; }
  closeModal(); commit();
  toast(v.duplicate ? t('wizard.name.dup') : t('common.saved'));
};
/* Removing asks twice and erases all the progress of that profile. */
ACTIONS['prof-del'] = d => {
  const P = Engine.profile(S, d.p);
  openModal('<h2 class="pf t-m">' + t('profiles.del.q', { name: esc(P.name) }) + '</h2><p class="mt">' + t('profiles.del.text', { name: esc(P.name), n: formatNumber(P.starsTotal) }) + '</p>' +
    '<div class="row gap mt2"><button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn rose" data-act="prof-del2" data-p="' + P.id + '">' + t('common.delete') + '</button></div>');
};
ACTIONS['prof-del2'] = d => {
  const P = Engine.profile(S, d.p);
  openModal('<h2 class="pf t-m">⚠️ ' + t('profiles.del.sure') + '</h2><p class="mt">' + t('profiles.del.type', { name: esc(P.name) }) + '</p><input class="field mt" id="del-name" autocomplete="off" autofocus>' +
    '<p class="err" id="del-err"></p><div class="row gap mt"><button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn rose" data-act="prof-del3" data-p="' + P.id + '">' + t('profiles.del.final') + '</button></div>');
};
ACTIONS['prof-del3'] = d => {
  const P = Engine.profile(S, d.p);
  if ($('#del-name').value.trim().toLocaleLowerCase() !== P.name.toLocaleLowerCase()) { $('#del-err').textContent = t('profiles.del.mismatch'); return; }
  Sync.removeProfile(S, P.id);
  if (ui.profileId === P.id) ui.profileId = null;
  closeModal(); commit();
  toast(t('profiles.deleted', { name: P.name }));
  if (!S.profiles.length) { ui.parentSession = null; go('welcome'); }
};

/* RF-PER-07: change gender and look later, from the players list. */
ACTIONS['prof-look'] = d => {
  const P = Engine.profile(S, d.p);
  if (ui.modal) closeModal();
  const draft = { id: P.id, gender: P.gender, avatar: P.avatar, look: Object.assign({}, P.look) };
  ui.lookEdit = { owner: draft, look: draft.look, gender: draft.gender, tab: 'hair', onChange: e => { draft.look = e.look; if (e.avatar) draft.avatar = e.avatar; } };
  ui.lookDraft = draft;
  go('profile-look');
};
SCREENS['profile-look'] = {
  parent: true,
  render() {
    const d = ui.lookDraft;
    if (!parentsUnlocked() || !d) return '';
    const P = Engine.profile(S, d.id);
    const seg = ['F', 'M'].map(g => '<button data-act="look-gender" data-g="' + g + '" aria-pressed="' + (d.gender === g) + '">' + t('wizard.gender.' + g) + '</button>').join('');
    const editor = Looks.ready ? lookEditor(ui.lookEdit) : '<div class="lookbig">' + avatarFigure({ avatar: d.avatar, look: null, equipped: {} }, 8) + '</div><div class="picks c3">' +
      AVATARS[d.gender].map((a, i) => '<button class="pick" data-act="look-preset" data-a="' + a + '" aria-pressed="' + (d.avatar === a) + '" aria-label="' + t('wizard.look.option', { n: i + 1 }) + '">' + sprite(a, 3) + '</button>').join('') + '</div>';
    return '<div class="page wide">' + parentHeader(t('profiles.look', { name: esc(P.name) }), 'go-profiles') + '<p class="lbl">' + t('wizard.gender.title') + '</p><div class="seg">' + seg + '</div>' +
      '<p class="sub mt">' + t('profiles.look.note') + '</p><div class="mt">' + editor + '</div><button class="btn navy mt2" data-act="look-save">' + t('common.save') + '</button></div>';
  },
};
ACTIONS['look-gender'] = d => { ui.lookDraft.gender = d.g; ui.lookEdit.gender = d.g; render(); };
ACTIONS['look-save'] = () => {
  const d = ui.lookDraft;
  if (Sync.setLook(S, d.id, d)) { ui.lookDraft = null; ui.lookEdit = null; commit(); toast(t('common.saved')); go('profiles'); }
};
