'use strict';
/* Online family, screens: entering with the code (welcome → family-join → family-pick), the "Família online"
 * page in the parents' panel, and the background sync. The rules live in core/sync.js. */

/* ---------- background sync ---------- */
const Family = { timer: 0, running: false, again: false, lastRun: 0, busy: null };

/** After a local change: writes soon, only if something of this device changed. */
function syncSoon(delay) {
  if (!Sync.on(S) || !Cloud.available()) return;
  clearTimeout(Family.timer);
  Family.timer = setTimeout(() => { if (S && S.cloud && Sync.outgoing(S).length) syncNow(); }, delay == null ? 1500 : delay);
}
/** Pull and push now. The screen is redrawn only when it is safe (nobody typing, no modal or party open). */
async function syncNow() {
  if (!Sync.on(S) || !Cloud.available()) return;
  if (Family.running) { Family.again = true; return; }
  Family.running = true;
  const state = S;
  const was = S.cloud.error;
  try {
    const r = await Sync.run(state);
    Family.lastRun = Date.now();
    if (state !== S) return; // the data was replaced meanwhile (import, erase)
    Store.save(S);
    if (r.gone && was !== 'gone') toast(t('family.status.gone'), 6000); // once; the family page keeps saying it
    const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((r.changed || ui.screen === 'family') && !typing && !ui.modal && !ui.celeb && !ui.box) render();
  } catch (e) {
    if (S && S.cloud) S.cloud.error = 'server';
  } finally {
    Family.running = false;
    if (Family.again) { Family.again = false; syncSoon(300); }
  }
}
/* Every minute while the app is visible (every 15 s on the parents' approval screen), when it comes back to the
 * front and when the connection returns. */
setInterval(() => {
  if (!Sync.on(S) || document.visibilityState !== 'visible' || S.cloud.error === 'gone') return; // erased: only by hand
  const every = ['approve', 'panel', 'family', 'summary', 'report'].includes(ui.screen) ? 15000 : 60000;
  if (Date.now() - Family.lastRun >= every - 1000) syncNow();
}, 15000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
window.addEventListener('online', () => syncNow());

/* ---------- small pieces ---------- */
const familyCode = () => Cloud.code(S.cloud.family, S.cloud.secret);
const inviteLink = () => APP.home + '#join=' + familyCode();
function familyError(code) { return t('family.error.' + (['offline', 'busy', 'code', 'empty'].includes(code) ? code : 'server')); }
function familyStatus() {
  const c = S.cloud;
  if (c.error) return t('family.status.' + (['offline', 'gone', 'unreadable'].includes(c.error) ? c.error : 'server'));
  return c.lastSync ? t('family.status.ok', { time: c.lastSync.slice(11, 16) }) : t('family.status.never');
}

/* ---------- entering a family on a new device (from the welcome screen) ---------- */
SCREENS['family-join'] = {
  render: () => '<div class="page mid">' +
    '<h1 class="pf t-l">☁️ ' + t('join.title') + '</h1><p class="sub mt">' + t('join.text') + '</p>' +
    '<label class="lbl mt2" for="join-code">' + t('family.code.title') + '</label>' +
    '<input class="field code" id="join-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" value="' + esc(ui.joinCode || '') + '">' +
    '<p class="err" id="join-err" role="alert">' + esc(ui.joinError || '') + '</p>' +
    '<div class="row gap mt2"><button class="btn" data-act="join-back">' + t('common.back') + '</button>' +
    '<button class="btn teal grow" data-act="join-go"' + (Family.busy ? ' disabled' : '') + '>' + (Family.busy ? t('join.wait') : t('join.go')) + '</button></div>' +
    '<p class="sub small mt2">' + t('family.how.1') + '</p></div>',
  after: () => { const el = $('#join-code'); if (el && !ui.joinCode) el.focus(); },
};
ACTIONS['family-join'] = () => { ui.joinRole = 'kid'; ui.joinError = ''; go('family-join'); };
ACTIONS['join-back'] = () => { ui.joinCode = ''; ui.joinError = ''; go(startScreen()); };
ACTIONS['join-go'] = async () => {
  if (Family.busy) return;
  ui.joinCode = $('#join-code').value;
  ui.joinError = '';
  if (!Cloud.parseCode(ui.joinCode)) { ui.joinError = t('family.error.code'); return render(); }
  Family.busy = 'join';
  render();
  const role = ui.joinRole === 'parent' ? 'parent' : 'kid';
  const r = await Sync.join(ui.joinCode, role);
  Family.busy = null;
  if (!r.ok) { ui.joinError = familyError(r.error); return render(); }
  ui.joined = r.S;
  ui.joinPick = [];
  ui.joinCode = '';
  if (role === 'parent') { adoptJoined('parent'); toast(t('join.parent.done')); return go(startScreen()); }
  go('family-pick');
};

/* Who plays on this device: one or more kids of the family, a new kid, or nobody (a parents' device). */
SCREENS['family-pick'] = {
  render() {
    const J = ui.joined;
    if (!J) return SCREENS.welcome.render();
    const kids = J.profiles.map(P => '<button class="pcard' + (ui.joinPick.includes(P.id) ? ' on' : '') + '" data-act="pick-kid" data-p="' + P.id + '" aria-pressed="' + ui.joinPick.includes(P.id) + '">' +
      faceBadge(P, true) + '<span class="info"><span class="nm">' + esc(P.name) + '</span><span class="stats"><span class="pill">' + sprite('star') + formatNumber(P.starsTotal) + '</span></span></span>' +
      (ui.joinPick.includes(P.id) ? '<span class="pill">✓</span>' : '') + '</button>').join('');
    return '<div class="page wide"><h1 class="pf t-xl">' + t('pick.title') + '</h1><p class="sub">' + t('pick.sub') + '</p>' +
      '<div class="grid-auto mt">' + kids + (Engine.canAddProfile(J) ? '<button class="pcard add" data-act="pick-new">' + t('pick.new') + '</button>' : '') + '</div>' +
      '<div class="row gap mt2"><button class="btn" data-act="pick-parent">' + t('pick.parent') + '</button>' +
      '<button class="btn teal grow" data-act="pick-done"' + (ui.joinPick.length ? '' : ' disabled') + '>' + t('pick.done') + '</button></div></div>';
  },
};
ACTIONS['pick-kid'] = d => { ui.joinPick = ui.joinPick.includes(d.p) ? ui.joinPick.filter(x => x !== d.p) : ui.joinPick.concat(d.p); render(); };
function adoptJoined(role) {
  S = ui.joined;
  S.cloud.role = role;
  S.deviceMode = null; // automatic: a kid's device, or the parents' one (no kid plays here)
  for (const id of ui.joinPick) Sync.claim(S, id);
  ui.joined = null;
  ui.joinPick = [];
  Store.save(S);
  syncNow();
}
ACTIONS['pick-done'] = () => { adoptJoined('kid'); go(startScreen()); };
ACTIONS['pick-parent'] = () => { ui.joinPick = []; adoptJoined('parent'); go(startScreen()); };
ACTIONS['pick-new'] = () => { adoptJoined('kid'); ACTIONS['wizard-start'](); };

/* An invitation link (…/#join=CODE) opens the entry screen with the code filled in. */
function joinFromLink() {
  const m = /^#join=([0-9A-Za-z-]+)$/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (!Cloud.available()) return;
  if (S && S.cloud) return;
  if (S && S.profiles.length) return toast(t('family.link.busy'), 6000);
  ui.joinCode = m[1];
  ui.joinError = '';
  go('family-join');
}

/* ---------- the parents' page ---------- */
SCREENS.family = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    const head = parentHeader('☁️ ' + t('family.title'), 'panel-back');
    const how = '<ul class="sub mt">' + [1, 2, 3, 4].map(i => '<li>' + t('family.how.' + i) + '</li>').join('') + '</ul>';
    if (!S.cloud) {
      return '<div class="page wide">' + head + '<p class="mt">' + t('family.intro') + '</p>' + how +
        '<button class="btn teal mt2" data-act="family-create"' + (Family.busy ? ' disabled' : '') + '>' + (Family.busy ? t('family.creating') : t('family.create')) + '</button></div>';
    }
    const kids = S.profiles.map(P => {
      const here = Engine.hosts(S, P);
      return '<div class="prow">' + faceBadge(P) + '<span class="nm">' + esc(P.name) + '</span><span class="val">' + t(here ? 'family.here' : 'family.there') + '</span>' +
        (here ? '' : '<button class="btn sm" data-act="family-claim" data-p="' + P.id + '">' + t('family.claim') + '</button>') + '</div>';
    }).join('') || '<p class="sub">' + t('family.nokids') + '</p>';
    const add = (Engine.canAddProfile(S) ? '<button class="btn sm mt" data-act="wizard-start">+ ' + t('players.new') + '</button>' : '') + '<p class="sub small mt">' + t('family.kids.hint') + '</p>';
    return '<div class="page wide">' + head + '<div class="pgrid"><div class="col">' +
      '<h2 class="lbl">' + t('family.code.title') + '</h2><p class="famcode">' + esc(familyCode()) + '</p>' +
      '<p class="sub">' + t('family.code.hint') + '</p><div class="row gap mt"><button class="btn navy" data-act="family-copy">📋 ' + t('family.copy') + '</button>' +
      '<button class="btn" data-act="family-share">📨 ' + t('family.share') + '</button></div>' +
      '<p class="mt2 b" role="status">' + esc(familyStatus()) + '</p><button class="btn sm mt" data-act="family-sync">🔄 ' + t('family.sync') + '</button>' + how +
      '</div><div class="col"><h2 class="lbl">' + t('family.kids') + '</h2><div class="plist">' + kids + '</div>' + add +
      '<div class="row gap mt2" style="flex-wrap:wrap"><button class="btn" data-act="family-leave">' + t('family.leave') + '</button>' +
      '<button class="btn rose" data-act="family-erase">' + t('family.erase') + '</button></div></div></div></div>';
  },
};
/* Until the family is online, a card in the panel says it exists ("Not now" hides it). */
PANEL_CARDS.push({
  order: 30,
  render: () => (!Cloud.available() || S.cloud || S.familyHint === false ? '' :
    '<div class="pcardp"><h2>☁️ ' + t('family.card.title') + '</h2><p>' + t('family.card.text') + '</p>' +
    '<div class="row gap mt"><button class="btn teal" data-act="go-family">' + t('family.create') + '</button><button class="btn" data-act="family-hint-off">' + t('family.card.later') + '</button></div></div>'),
});
ACTIONS['family-hint-off'] = () => { S.familyHint = false; commit(); };
if (Cloud.available()) PANEL_ROWS.push({ order: 75, icon: '☁️', label: () => t('family.title'), value: () => t(S.cloud ? 'family.on' : 'family.off'), act: 'go-family' });
ACTIONS['go-family'] = () => { go('family'); if (S.cloud) syncNow(); };
ACTIONS['family-create'] = async () => {
  if (Family.busy) return;
  Family.busy = 'create';
  render();
  const r = await Sync.create(S);
  Family.busy = null;
  if (!r.ok) { toast(familyError(r.error), 5000); return render(); }
  commit();
  toast(t('family.created'));
};
ACTIONS['family-sync'] = () => syncNow();
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
}
ACTIONS['family-copy'] = async () => toast(await copyText(familyCode()) ? t('family.copied') : familyCode(), 5000);
ACTIONS['family-share'] = async () => {
  const text = t('family.share.text', { app: APP.name, link: inviteLink() });
  if (navigator.share) { try { await navigator.share({ title: APP.name, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  toast(await copyText(inviteLink()) ? t('family.link.copied') : inviteLink(), 5000);
};
ACTIONS['family-claim'] = d => {
  const P = Engine.profile(S, d.p);
  if (!P) return;
  openModal('<h2 class="pf t-m">' + t('family.claim') + '</h2><p class="mt">' + t('family.claim.q', { name: esc(P.name) }) + '</p>' +
    '<div class="row gap mt2"><button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn teal" data-act="family-claim-ok" data-p="' + P.id + '">' + t('family.claim') + '</button></div>');
};
ACTIONS['family-claim-ok'] = d => { Sync.claim(S, d.p); closeModal(); commit(); syncNow(); };
ACTIONS['family-leave'] = () => openModal('<h2 class="pf t-m">' + t('family.leave') + '</h2><p class="mt">' + t('family.leave.q') + '</p>' +
  '<div class="row gap mt2"><button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn rose" data-act="family-leave-ok">' + t('family.leave') + '</button></div>');
ACTIONS['family-leave-ok'] = () => { Sync.leave(S); closeModal(); commit(); toast(t('family.leave.done')); };
ACTIONS['family-erase'] = () => openModal('<h2 class="pf t-m">⚠️ ' + t('family.erase') + '</h2><p class="mt">' + t('family.erase.q') + '</p>' +
  '<div class="row gap mt2"><button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn rose" data-act="family-erase-ok">' + t('family.erase') + '</button></div>');
ACTIONS['family-erase-ok'] = async () => {
  closeModal();
  const r = await Sync.erase(S);
  if (!r.ok) return toast(familyError(r.error), 5000);
  commit();
  toast(t('family.erase.done'));
};
