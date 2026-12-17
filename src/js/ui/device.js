'use strict';
/* How this device is used (RF-PER-08): it decides the first screen and the way between the two views.
 *   together  kids and parents share it: opens on "Who is playing?"; 🔒 Parents (PIN) opens the panel
 *   parents   the parents' own phone: opens on the panel (PIN, unless S.parentsNoPin); kids play on their devices
 *   kid       a kid's device: opens straight in the kid's house when only one kid plays there
 * S.deviceMode null = automatic: a kid's device after joining as a kid; the parents' device when an online family
 * has no kid playing here; together otherwise. The parents' panel can fix it ("This device"). */

const DEVICE_MODES = ['together', 'parents', 'kid'];
function deviceMode() {
  if (!S) return 'together';
  if (DEVICE_MODES.includes(S.deviceMode)) return S.deviceMode;
  if (S.cloud && S.cloud.role === 'kid') return 'kid';
  if (S.cloud && !S.profiles.some(P => Engine.hosts(S, P))) return 'parents';
  return 'together';
}
const hostedKids = () => S.profiles.filter(P => Engine.hosts(S, P));
/** The first screen of a device that already has a family (startScreen). */
function deviceStart() {
  const mode = deviceMode();
  if (mode === 'parents' && S.pinHash) {
    if (S.parentsNoPin && !ui.parentSession) ui.parentSession = { lastTouch: Date.now(), keep: true };
    return parentsUnlocked() ? 'panel' : 'parents-lock';
  }
  if (mode === 'kid' && S.pinHash) {
    const mine = hostedKids();
    if (mine.length === 1) { ui.profileId = mine[0].id; return 'home'; }
  }
  return 'players';
}

/* The parents' device opens here: the PIN, then the panel. "See the kids" leaves without the PIN. */
SCREENS['parents-lock'] = {
  render() {
    if (parentsUnlocked()) { setTimeout(() => go('panel')); return ''; }
    if (!ui.pinPrompt || !ui.pinPrompt.home) {
      ui.pinPrompt = { onSuccess: () => go('panel'), back: null, msg: '', home: true, title: 'device.lock.title' };
      ui.pad = { buffer: '', onComplete: checkParentPin };
    }
    return SCREENS.pin.render();
  },
};
ACTIONS['view-kids'] = () => { ui.pinPrompt = null; ui.pad = null; go('players'); };

/* Parents ⇄ kids. Entering remembers the kid whose house was open, and leaving goes back to it. */
const KID_SCREENS = ['home', 'streak', 'bag', 'pets', 'trophies'];
function rememberKid() { ui.returnKid = KID_SCREENS.includes(ui.screen) ? ui.profileId : null; }
function panelExitLabel() {
  return deviceMode() === 'parents' && !(ui.parentSession && ui.parentSession.keep) ? '🔒 ' + t('device.lock') : '👧 ' + t('device.toKids');
}
ACTIONS['panel-exit'] = () => {
  const keep = ui.parentSession && ui.parentSession.keep;
  if (!keep) ui.parentSession = null;
  if (deviceMode() === 'parents' && !keep) return go('parents-lock');
  const kid = ui.returnKid && Engine.profile(S, ui.returnKid);
  ui.returnKid = null;
  if (kid && Engine.hosts(S, kid)) { ui.profileId = kid.id; return go('home'); }
  go('players');
};

/* "This device" in the parents' panel. */
PANEL_ROWS.push({ order: 5, icon: '📱', label: () => t('device.title'), value: () => t('device.' + deviceMode()), act: 'device-pick' });
ACTIONS['device-pick'] = () => {
  const mode = deviceMode();
  const kids = hostedKids().length;
  const option = (id, disabled) => '<button class="choice' + (mode === id ? ' on' : '') + '" data-act="device-set" data-m="' + id + '" aria-pressed="' + (mode === id) + '"' + (disabled ? ' disabled' : '') + '>' +
    '<b>' + t('device.icon.' + id) + ' ' + t('device.' + id) + '</b><span>' + t('device.' + id + '.text') + '</span></button>';
  const pin = mode === 'parents' ? '<button class="tog mt" role="switch" data-act="device-nopin" aria-checked="' + !S.parentsNoPin + '"><span class="txt">' + t('device.askPin') +
    '</span><span class="sw"></span></button><p class="sub small">' + t('device.askPin.text') + '</p>' : '';
  openModal('<h2 class="pf t-m">📱 ' + t('device.title') + '</h2><p class="sub">' + t('device.text') + '</p><div class="choices mt">' +
    option('together') + option('parents') + option('kid', !kids) + '</div>' + (kids ? '' : '<p class="sub small">' + t('device.kid.none') + '</p>') + pin +
    '<button class="btn navy mt" data-act="modal-close">' + t('common.ok') + '</button>');
};
ACTIONS['device-set'] = d => {
  S.deviceMode = d.m;
  if (d.m !== 'parents') S.parentsNoPin = false;
  if (ui.parentSession) ui.parentSession.keep = d.m === 'parents' && !!S.parentsNoPin;
  save();
  ACTIONS['device-pick']();
  render();
};
ACTIONS['device-nopin'] = () => {
  S.parentsNoPin = !S.parentsNoPin;
  if (ui.parentSession) ui.parentSession.keep = S.parentsNoPin;
  save();
  ACTIONS['device-pick']();
  render();
};

/* ---------- first use: who is using this device ---------- */
ACTIONS['start-parent'] = () => {
  if (!Cloud.available()) return ACTIONS['family-new']();
  go('start-parent');
};
SCREENS['start-parent'] = {
  render: () => '<div class="page mid ctr">' + adultHeader() + '<h1 class="pf t-l mt2">' + t('start.parent.title') + '</h1>' +
    '<div class="choices mt2">' +
    '<button class="choice" data-act="family-new"><b>✨ ' + t('start.parent.new') + '</b><span>' + t('start.parent.new.text') + '</span></button>' +
    '<button class="choice" data-act="family-join-parent"><b>🔑 ' + t('start.parent.join') + '</b><span>' + t('start.parent.join.text') + '</span></button></div>' +
    '<button class="btn ghost mt" data-act="start-back">' + t('common.back') + '</button></div>',
};
ACTIONS['start-back'] = () => go('welcome');
/** A new family: the parents first (PIN and security question), then the kids, the tasks and where the kids play. */
ACTIONS['family-new'] = () => {
  if (!S) S = newState();
  ui.setup = { step: 'intro', onboarding: true };
  go('setup');
};
ACTIONS['family-join-parent'] = () => { ui.joinRole = 'parent'; ui.joinError = ''; go('family-join'); };
ACTIONS['family-join-kid'] = () => { ui.joinRole = 'kid'; ui.joinError = ''; go('family-join'); };
