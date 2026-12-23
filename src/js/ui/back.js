'use strict';
/* The system's Back (the Android button or gesture, the browser's arrow) walks through the app instead of closing it (RF-V1-09).
 * The screens have no address of their own. While there is somewhere to go back to, BACK_STEPS entries of ours stay in the browser's
 * history: each Back uses one up and does what the person would tap here (the button marked data-back, closing the window, pausing
 * the game…). On the first screen there is none left, so the app closes.
 * Chrome's Back skips the entries that a page makes without having been touched since the last Back (history manipulation
 * intervention): that is why they are made several at a time, and only after a touch. */

const BACK_STEPS = 6; // the longest way out: the five steps of a new player, and one more
const Back = {
  on: window.top === window.self, // inside the itch.io page, Back belongs to that page
  at: 0, // how many entries of ours are above the first one
  touched: false,
  moving: 0, // our own history.go() is on its way
  next: 0,
  here: () => (history.state && history.state.step) || 0,
  /** What Back does here; null on the first screen, where the app closes. Nothing leads into the parents' area. */
  way() {
    const at = ui.screen, layer = $('#layer').lastElementChild, button = $('[data-back]', layer || $('#app'));
    if (button) return () => button.click();
    if (ui.modal && !ui.modalLocked) return closeModal;
    if (layer) return Back.stay;
    if (['boot', 'welcome', 'players', 'parents-lock'].includes(at)) return null;
    if (at === 'game') return GAME[ui.params.id].free ? ACTIONS['game-exit'] : Play.pause;
    // the house and the panel are the first screen of some devices (device.js)
    if (at === 'home') return deviceMode() === 'kid' && S.pinHash && hostedKids().length === 1 ? null : ACTIONS['switch-player'];
    if (at === 'panel') return deviceMode() === 'parents' && S.parentsNoPin ? null : ACTIONS['panel-exit'];
    if (KID_SCREENS.includes(at)) return () => go('home');
    return SCREENS[at].tab ? () => go('panel') : Back.stay;
  },
  /** A step with no way back (the first setup, a box being opened): one more Back closes the app. */
  stay: () => toast(t('back.again')),
  soon() { if (Back.on) { clearTimeout(Back.next); Back.next = setTimeout(Back.sync); } },
  /** Leaves in the history the entries that this screen needs. */
  sync() {
    if (Back.moving) return;
    const way = Back.way(), want = !way ? 0 : way === Back.stay ? 1 : BACK_STEPS;
    if (Back.at > want) {
      Back.moving = setTimeout(() => { history.replaceState(null, ''); Back.landed(); }, 1000); // nothing moved: this entry is the first one
      history.go(want - Back.at);
    } else if (Back.touched) {
      for (; Back.at < want; Back.at++) history.pushState({ step: Back.at + 1 }, '');
    }
  },
  /** We are in another entry: the person went back, or it was our own history.go(). */
  landed() {
    const ours = Back.moving, from = Back.at, way = Back.way();
    clearTimeout(ours);
    Back.moving = 0;
    Back.touched = false;
    Back.at = Back.here();
    if (!ours && Back.at < from && way) way();
    Back.soon();
  },
};
if (Back.on) {
  history.scrollRestoration = 'manual';
  Back.at = Back.here(); // a reload keeps the entries
  // with a #…, a link to this same address was opened (an invitation, family.js): one more entry, not a Back
  window.addEventListener('popstate', () => (location.hash ? Back.at++ : Back.landed()));
  // the keys and the mouse button of Back itself are not a touch
  const touch = e => e.isTrusted && !e.altKey && !e.metaKey && !(e.button > 0) && !['Escape', 'BrowserBack'].includes(e.key);
  for (const type of ['pointerup', 'click', 'keydown']) window.addEventListener(type, e => { if (touch(e)) { Back.touched = true; Back.soon(); } }, true);
}
