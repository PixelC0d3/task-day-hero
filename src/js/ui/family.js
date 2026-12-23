'use strict';
/* The family, screens: entering with the code, on a new device (welcome → family-join → family-pick) or on one that already has
 * kids (family-join → family-bring); the Family tab of the parents (name, kids, online family); and the background sync.
 * The rules live in core/sync.js and core/bring.js. */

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

/* ---------- entering a family ---------- */
/** This device already has kids: they go along with everything (RF-PER-09). */
const bringing = () => !!(S && S.profiles.length && !S.cloud);
/** Created here before the family: the kids can still enter it, with the parents' code (RF-PER-09). In the kid's house and in "Who is playing?". */
const enterCard = () => (Cloud.available() && bringing() ? '<div class="choices mt">' + choiceCard('users', t('bring.open'), t('bring.open.text'), 'data-act="family-enter"') + '</div>' : '');
/** From the kids' screens or from the Family tab. The tasks and the PIN here change, so it asks for the parents' PIN first. */
ACTIONS['family-enter'] = () => {
  const from = ui.screen;
  parentsFirst(() => { Object.assign(ui, { joinRole: from === 'family' ? 'parent' : 'kid', joinFrom: from, joinError: '' }); go('family-join'); });
};
const parentsFirst = next => (S.pinHash && !parentsUnlocked() ? askPin(next, { title: 'bring.open' }) : next());
SCREENS['family-join'] = {
  render: () => '<div class="page">' + capiHead(t('join.title'), t('join.text'), 1) +
    '<label class="lbl" for="join-code">' + t('family.code.title') + '</label>' +
    '<input class="field code" id="join-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" value="' + esc(ui.joinCode || '') + '">' +
    '<p class="err" id="join-err" role="alert">' + esc(ui.joinError || '') + '</p>' +
    '<div class="row gap mt2"><button class="btn" data-act="join-back" data-back>' + t('common.back') + '</button>' +
    '<button class="btn teal grow" data-act="join-go"' + (Family.busy ? ' disabled' : '') + '>' + (Family.busy ? t('join.wait') : t('join.go')) + '</button></div>' +
    // a kid can also start alone and enter the family later, with everything (RF-PER-09)
    (ui.joinRole === 'kid' && !(S && S.profiles.length) ? '<button class="btn ghost mt" data-act="wizard-start">' + t('join.later') + '</button>' : '') +
    '<p class="sub small mt2">' + t(bringing() ? 'bring.keep' : 'family.how.1') + '</p></div>',
  after: () => { const el = $('#join-code'); if (el && !ui.joinCode) el.focus(); },
};
function leaveJoin() {
  const from = ui.joinFrom;
  Object.assign(ui, { joinCode: '', joinError: '', joinFrom: null, joined: null, joinAs: null });
  go(SCREENS[from] && (!SCREENS[from].parent || parentsUnlocked()) ? from : startScreen());
}
ACTIONS['join-back'] = () => leaveJoin();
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
  if (bringing()) { ui.joinAs = Sync.guess(S, r.S); return go('family-bring'); }
  ui.joinPick = [];
  ui.joinCode = '';
  if (role === 'parent') { adoptJoined('parent'); toast(t('join.parent.done')); return go(startScreen()); }
  go('family-pick');
};

/* This device has kids: who is each one in the family? A new kid, or one the parents had already added there. */
SCREENS['family-bring'] = {
  render() {
    const J = ui.joined;
    if (!J || !bringing()) return SCREENS.welcome.render();
    const kids = S.profiles.map(P => {
      const others = Engine.profile(J, P.id) ? [] : J.profiles.filter(Q => !Engine.profile(S, Q.id)); // the same kid coming back is not asked
      const option = (id, label) => '<button role="radio" data-act="bring-as" data-p="' + P.id + '" data-v="' + id + '" aria-checked="' + (ui.joinAs[P.id] === id) + '" aria-pressed="' + (ui.joinAs[P.id] === id) + '">' + label + '</button>';
      return '<section class="card bring">' + faceBadge(P, true) + '<div class="grow"><b class="pf t-m">' + esc(P.name) + '</b><span class="nums">' + kidNumbers(P) + '</span></div>' +
        (others.length ? '<div class="seg" role="radiogroup" aria-label="' + t('bring.who', { name: esc(P.name) }) + '"><p class="lbl">' + t('bring.who', { name: esc(P.name) }) + '</p>' +
        others.map(Q => option(Q.id, t('bring.same', { name: esc(Q.name) }))).join('') + option('new', t('bring.new')) + '</div>' : '') + '</section>';
    }).join('');
    return '<div class="page">' + capiHead(t('bring.title'), J.familyName ? esc(J.familyName) : t('bring.sub'), 1) + '<div class="col">' + kids + '</div><ul class="card tips mt"><li>' + t('bring.goes') + '</li><li>' + t('bring.changes') + '</li></ul>' +
      '<p class="err mt mb" role="alert">' + esc(ui.joinError || '') + '</p><div class="grow"></div><button class="btn teal" data-act="bring-go"' + (Family.busy ? ' disabled' : '') + '>' + t(Family.busy ? 'join.wait' : 'bring.go') + '</button>' +
      '<button class="btn ghost mt" data-act="join-back" data-back' + (Family.busy ? ' disabled' : '') + '>' + t('common.cancel') + '</button></div>';
  },
};
ACTIONS['bring-as'] = d => {
  // two kids cannot be the same one: who had it becomes a new kid
  if (d.v !== 'new') for (const id of Object.keys(ui.joinAs)) if (ui.joinAs[id] === d.v) ui.joinAs[id] = 'new';
  ui.joinAs[d.p] = d.v;
  ui.joinError = '';
  render();
};
ACTIONS['bring-go'] = async () => {
  if (Family.busy) return;
  Family.busy = 'bring';
  ui.joinError = '';
  render();
  const r = await Sync.enter(S, ui.joinCode, ui.joinRole === 'parent' ? 'parent' : 'kid', ui.joinAs);
  Family.busy = null;
  if (!r.ok) { ui.joinError = ['full', 'twice'].includes(r.error) ? t('bring.err.' + r.error, { n: RULES.maxProfiles }) : familyError(r.error); return render(); }
  S = r.S;
  ui.profileId = null;
  ui.parentSession = null; // the PIN is the family's now
  ui.joinFrom = null;
  save();
  leaveJoin();
  toast(S.familyName ? t('bring.done.name', { name: S.familyName }) : t('bring.done'), 5000);
};

/* Who plays on this device: one or more kids of the family, a new kid, or nobody (a parents' device). */
SCREENS['family-pick'] = {
  render() {
    const J = ui.joined;
    if (!J) return SCREENS.welcome.render();
    const on = P => ui.joinPick.includes(P.id);
    return '<div class="page wide">' + capiHead(t('pick.title'), J.familyName ? esc(J.familyName) : t('bring.sub'), 1) + '<p class="b">' + t('pick.sub') + '</p>' +
      '<div class="grid-auto mt">' + J.profiles.map(P => playerCard(P, 'data-act="pick-kid" data-p="' + P.id + '" aria-pressed="' + on(P) + '"', on(P) ? icon('check') : '')).join('') + '</div>' +
      (Engine.canAddProfile(J) ? '<button class="btn pnew" data-act="pick-new">' + t('pick.new') + '</button>' : '') +
      '<div class="ctr mt2"><button class="btn teal" data-act="pick-done"' + (ui.joinPick.length ? '' : ' disabled') + '>' + t('pick.done') + '</button>' +
      '<button class="btn ghost pedit" data-act="pick-parent">' + t('pick.parent') + '</button></div></div>';
  },
};
ACTIONS['pick-kid'] = d => { ui.joinPick = ui.joinPick.includes(d.p) ? ui.joinPick.filter(x => x !== d.p) : ui.joinPick.concat(d.p); render(); };
function adoptJoined(role) {
  if (S) Sync.keepDevice(S, ui.joined); // the language and the sound chosen here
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

/* An invitation link (…/#join=CODE) opens the entry screen with the code filled in, also when the app is already open. */
function joinFromLink() {
  const m = /^#join=([0-9A-Za-z-]+)$/.exec(location.hash);
  if (!m) return;
  history.replaceState({ step: Back.at }, '', location.pathname + location.search);
  if (!Cloud.available()) return;
  if (ui.modal && !ui.modalLocked) closeModal();
  if (S && S.cloud) return toast(t('family.link.busy'), 6000);
  const enter = () => { Object.assign(ui, { joinCode: m[1], joinError: '', joinRole: 'kid', joinFrom: null }); go('family-join'); };
  bringing() ? parentsFirst(enter) : enter();
}
window.addEventListener('hashchange', joinFromLink);

/* ---------- the Family tab of the parents: name, kids, online family ---------- */
/** One kid: the numbers, where they play and what the parents can do. */
function familyKid(P) {
  const here = Engine.hosts(S, P);
  return '<div class="prof">' + faceBadge(P, true) + '<span class="grow"><b>' + esc(P.name) + '</b><span class="nums">' + kidNumbers(P) + '</span><small>' + t('profiles.best', { n: P.bestStreak }) + (S.cloud ? ' · ' + t(here ? 'family.here' : 'family.there') : '') + '</small></span>' +
    profileButtons(P, here ? '' : '<button class="btn sm" data-act="family-claim" data-p="' + P.id + '">' + t('family.claim') + '</button>') + '</div>';
}
/** The online family: turned off, how to create it or enter one; turned on, the code for the other devices. */
function familyOnline() {
  const how = '<details><summary>' + t('family.how') + '</summary><ul class="sub">' + [1, 2, 3, 4].map(i => '<li>' + t('family.how.' + i) + '</li>').join('') + '</ul></details>';
  if (!S.cloud) {
    return panelCard('cloud', t('family.title'), '<p>' + t('family.intro') + '</p><button class="btn teal mt" data-act="family-create"' + (Family.busy ? ' disabled' : '') + '>' + t(Family.busy ? 'family.creating' : S.familyName ? 'family.connect' : 'family.create') + '</button>' +
      '<button class="btn mt" data-act="family-enter">' + icon('key') + t('family.enter') + '</button>' + how);
  }
  return panelCard('key', t('family.code.title'), '<p class="famcode">' + esc(familyCode()).replace(/-/g, '-<wbr>') + '</p><div class="row gap"><button class="btn navy" data-act="family-copy">' + icon('copy') + t('family.copy') + '</button>' +
    '<button class="btn" data-act="family-share">' + icon('share') + t('family.share') + '</button></div><p class="lbl mt">' + t('family.code.how') + '</p><ul class="sub"><li>' + t('family.code.new') + '</li><li>' + t('family.code.has') + '</li><li>' + t('family.code.parent') + '</li></ul><p class="sub">' + t('family.code.hint') + '</p>') +
    panelCard('cloud', t('family.title'), '<p class="b" role="status">' + esc(familyStatus()) + '</p><button class="btn sm mt" data-act="family-sync">' + t('family.sync') + '</button>' + how +
    '<div class="row gap mt"><button class="btn sm" data-act="family-leave">' + t('family.leave') + '</button><button class="btn sm rose" data-act="family-erase">' + t('family.erase') + '</button></div>');
}
SCREENS.family = {
  parent: true,
  tab: 'family',
  render() {
    if (!parentsUnlocked()) return '';
    const kids = S.profiles.length ? '<div class="rows">' + S.profiles.map(familyKid).join('') + '</div>' : '<p class="sub">' + t('family.nokids') + '</p>';
    return '<div class="page wide">' + parentHeader(t('pnav.family')) + '<div class="pgrid"><div class="col">' +
      panelCard('home', S.familyName ? esc(S.familyName) : t('family.name.none'), '<button class="btn sm" data-act="family-name">' + icon('pencil') + t(S.familyName ? 'common.edit' : 'family.name.choose') + '</button>', 'famname') +
      panelCard('users', t('family.kids'), kids + (Engine.canAddProfile(S) ? '<button class="btn sm navy mt" data-act="prof-new">' + icon('plus') + t('players.new') + '</button>' : '<p class="sub mt">' + t('profiles.max', { n: RULES.maxProfiles }) + '</p>') +
      (S.cloud ? '<p class="sub small mt">' + t('family.kids.hint') + '</p>' : '')) + '</div><div class="col">' + (Cloud.available() || S.cloud ? familyOnline() : '') + '</div></div></div>';
  },
  after() { if (S.cloud && S.cloud.error !== 'gone' && Date.now() - Family.lastRun > 5000) syncNow(); },
};
/* RF-PER-10: the name of the family; empty keeps the one it has. */
const familyNameField = () => '<label class="lbl mt" for="fam-name">' + t('family.name') + '</label><input class="field" id="fam-name" maxlength="' + RULES.familyNameMax + '" value="' + esc(S.familyName) + '" placeholder="' + t('family.name.placeholder') + '" autocomplete="off" autocapitalize="words"';
ACTIONS['family-name'] = () => askModal(t('family.name'), familyNameField() + ' autofocus><p class="sub mt">' + t('family.name.text') + '</p>', 'family-name-ok', t('common.save'), 'navy');
ACTIONS['family-name-ok'] = () => { const v = $('#fam-name').value; if (v.trim()) Engine.setFamilyName(S, v); closeModal(); commit(); };

/* A family from before 1.7.0 may have no name yet: this is the time to ask. */
ACTIONS['family-create'] = () => (S.familyName ? createFamily() : askModal(t('family.create'), familyNameField() + ' autofocus>', 'family-create-ok', t('common.next'), 'teal'));
ACTIONS['family-create-ok'] = () => { Engine.setFamilyName(S, $('#fam-name').value); closeModal(); createFamily(); };
async function createFamily() {
  if (Family.busy) return;
  Family.busy = 'create';
  render();
  const r = await Sync.create(S);
  Family.busy = null;
  if (!r.ok) { toast(familyError(r.error), 5000); return render(); }
  commit();
  toast(t('family.created'));
}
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
  askModal(t('family.claim'), '<p class="mt">' + t('family.claim.q', { name: esc(P.name) }) + '</p>', 'family-claim-ok', t('family.claim'), 'teal', { p: P.id });
};
ACTIONS['family-claim-ok'] = d => { Sync.claim(S, d.p); closeModal(); commit(); syncNow(); };
ACTIONS['family-leave'] = () => askModal(t('family.leave'), '<p class="mt">' + t('family.leave.q') + '</p>', 'family-leave-ok', t('family.leave'), 'rose');
ACTIONS['family-leave-ok'] = () => { Sync.leave(S); closeModal(); commit(); toast(t('family.leave.done')); };
ACTIONS['family-erase'] = () => askModal(t('family.erase'), '<p class="mt">' + t('family.erase.q') + '</p>', 'family-erase-ok', t('family.erase'), 'rose');
ACTIONS['family-erase-ok'] = async () => {
  closeModal();
  const r = await Sync.erase(S);
  if (!r.ok) return toast(familyError(r.error), 5000);
  commit();
  toast(t('family.erase.done'));
};
