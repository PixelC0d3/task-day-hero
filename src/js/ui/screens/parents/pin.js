'use strict';
/* T19 · Parents' PIN (RF-PAI-01) and the parents' session with auto-lock (RF-PAI-05).
 * ui.parentSession = { lastTouch } while unlocked. askPin(onSuccess) protects any parents-only action. */

function parentsUnlocked() { return !!ui.parentSession; }
/** Opens the PIN screen; after the right PIN, runs onSuccess (default: the parents' panel). */
function askPin(onSuccess, opts) {
  ui.pinPrompt = Object.assign({ onSuccess: onSuccess || (() => go('panel')), back: ui.screen, msg: '' }, opts || {});
  ui.pad = { buffer: '', onComplete: checkParentPin };
  go('pin');
}
async function checkParentPin(pin) {
  const r = await Engine.tryPin(S, pin);
  save();
  ui.pad.buffer = '';
  if (r.ok) {
    ui.parentSession = { lastTouch: Date.now() };
    const next = ui.pinPrompt.onSuccess;
    ui.pinPrompt = null; ui.pad = null;
    next();
    return;
  }
  ui.pad.shake = true;
  Sound.play('wrong');
  ui.pinPrompt.msg = r.locked ? '' : t('pin.wrong', { n: r.left });
  render();
}
ACTIONS['pin-back'] = () => { const back = (ui.pinPrompt && ui.pinPrompt.back) || startScreen(); ui.pinPrompt = null; ui.pad = null; go(SCREENS[back] && (!SCREENS[back].parent || parentsUnlocked()) ? back : startScreen()); };

SCREENS.pin = {
  parent: true,
  render() {
    if (!ui.pinPrompt) return '';
    const lock = Engine.pinLockSeconds(S);
    const home = ui.pinPrompt.home;
    return '<div class="page ctr"><div class="topbar" style="width:100%">' + (home ? '<span style="width:48px"></span>' : '<button class="ibtn" data-act="pin-back" aria-label="' + t('common.back') + '">‹</button>') +
      '<h1 class="pf t-l">' + t(ui.pinPrompt.title || 'pin.title') + '</h1><span style="width:48px"></span></div>' +
      '<p class="b">' + t('pin.enter') + '</p>' +
      '<p class="err" id="pin-msg" aria-live="polite">' + (lock ? t('pin.locked', { s: lock }) : ui.pinPrompt.msg) + '</p>' +
      keypad(ui.pad.buffer, { shake: ui.pad.shake, locked: !!lock }) +
      (S.securityAnswerHash ? '<button class="btn ghost mt" data-act="pin-forgot">' + t('pin.forgot') + '</button>' : '') +
      (home ? '<button class="btn ghost" data-act="view-kids">👧 ' + t('device.viewKids') + '</button>' : '') + '</div>';
  },
};
/* Countdown while locked out. */
setInterval(() => { if ((ui.screen === 'pin' || ui.screen === 'parents-lock') && ui.pinPrompt && S && (Engine.pinLockSeconds(S) || S.pinLockUntil)) { if (!Engine.pinLockSeconds(S)) S.pinLockUntil = 0; render(); } }, 1000);

/* "Forgot?": the security answer allows creating a new PIN. */
ACTIONS['pin-forgot'] = () => { ui.forgot = { step: 'answer', msg: '' }; ui.pad = null; go('pin-forgot'); };
SCREENS['pin-forgot'] = {
  parent: true,
  render() {
    const f = ui.forgot;
    if (!f) return '';
    const top = '<div class="topbar" style="width:100%"><button class="ibtn" data-act="forgot-back" aria-label="' + t('common.back') + '">‹</button><h1 class="pf t-l">' + t(f.change ? 'pin.change' : 'pin.forgot.title') + '</h1></div>';
    if (f.step === 'answer') {
      return '<div class="page">' + top + '<p class="b">' + esc(questionText(S.securityQuestion)) + '</p>' +
        '<input class="field" id="forgot-answer" autocomplete="off" maxlength="60" autofocus><p class="err">' + f.msg + '</p>' +
        '<button class="btn navy" data-act="forgot-check">' + t('common.confirm') + '</button></div>';
    }
    return '<div class="page ctr">' + top + '<p class="b">' + t(f.first ? 'setup.pin2' : 'setup.pin1') + '</p><p class="err">' + f.msg + '</p>' +
      keypad(ui.pad.buffer, { shake: ui.pad.shake }) + '</div>';
  },
};
ACTIONS['forgot-back'] = () => { const change = ui.forgot && ui.forgot.change; ui.forgot = null; ui.pad = null; change ? go('panel') : askPin(); };
ACTIONS['forgot-check'] = async () => {
  if (!(await Engine.answerMatches(S, $('#forgot-answer').value))) { ui.forgot.msg = t('pin.forgot.wrong'); render(); return; }
  newPinStep();
};
/** Types the new PIN twice, then saves it and opens the panel. Used by "Forgot?" and by "Change PIN". */
function newPinStep() {
  const f = ui.forgot;
  f.step = 'pin'; f.msg = ''; f.first = null;
  ui.pad = { buffer: '', onComplete: async pin => {
    if (!f.first) { f.first = pin; ui.pad.buffer = ''; render(); return; }
    if (pin !== f.first) { f.first = null; f.msg = t('setup.pin.mismatch'); ui.pad.buffer = ''; ui.pad.shake = true; render(); return; }
    await Engine.setPin(S, pin);
    S.pinFails = 0; S.pinLockUntil = 0;
    ui.forgot = null; ui.pad = null;
    ui.parentSession = { lastTouch: Date.now() };
    commit();
    toast(t('pin.changed'));
    go('panel');
  } };
  go('pin-forgot');
}
/* RF-PAI-02: change the PIN from the panel (already unlocked). */
ACTIONS['pin-change'] = () => { ui.forgot = { change: true }; newPinStep(); };

/* RF-PAI-05: the parents' area locks by itself after 2 minutes without a touch. */
function lockParents(silent) {
  ui.parentSession = null;
  if (SCREENS[ui.screen] && SCREENS[ui.screen].parent && ui.screen !== 'pin' && ui.screen !== 'pin-forgot') {
    closeModal();
    go(startScreen());
    if (!silent) toast(t('panel.locked'));
  }
}
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { if (ui.parentSession) ui.parentSession.lastTouch = Date.now(); }, true));
setInterval(() => { if (ui.parentSession && !ui.parentSession.keep && Date.now() - ui.parentSession.lastTouch > RULES.parentIdleMs) lockParents(); }, 5000);
