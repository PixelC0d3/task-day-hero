'use strict';
/* PWA: works offline through the service worker (sw.js) and installs like an app on phone, tablet and PC.
 * Android / Windows / ChromeOS / macOS (Chrome, Edge): the browser's own install prompt.
 * iPhone / iPad (Safari has no prompt): a sheet with the "Add to Home Screen" steps. */

const Pwa = {
  deferred: null, // the beforeinstallprompt event, kept for the "Install" button
  standalone: () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true,
  ios: () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  // the single-file build for itch.io has no manifest: nothing to install there (inside its iframe the
  // iPhone steps would add the itch.io page, not the app), and no service worker either
  installable: () => !!document.querySelector('link[rel="manifest"]'),
  canInstall() { return this.installable() && !this.standalone() && (!!this.deferred || this.ios()); },
};
function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext || !Pwa.installable()) return;
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    // the browser only looks for a new sw.js on navigation: an app left open looks again when it comes back
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  // a new version took over: the update modal reloads into it (update.js); on the first visit it is only this same version
  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    if (!had) { had = true; return; }
    let v = null;
    for (let i = 0; i < 10 && !v; i++) { // the copy of before goes away a moment after the new one takes over
      await new Promise(done => setTimeout(done, 300));
      v = await savedVersion();
      if (v && !newerVersion(v, APP.build)) v = null;
    }
    Update.version = v;
    Update.target = 'reload';
    offerUpdate();
  });
}
/** The itch.io copy cannot be installed (inside the itch.io page the browser would install that page): the button opens
 * the app where it installs (APP.home) in a new tab, and hands it everyone's progress when it asks (postMessage, only to
 * that address: no size limit, and the data never goes into a link or the browser history). */
const installAway = () => !Pwa.installable() && !!APP.home && !location.href.startsWith(APP.home) && !Pwa.standalone();
function installButton() {
  const act = Pwa.canInstall() ? 'install' : installAway() ? 'install-away' : null;
  return act ? '<button class="btn ghost install" data-act="' + act + '">' + icon('install') + t('pwa.install') + '</button>' : '';
}
ACTIONS['install-away'] = () => askModal(t('pwa.install'), '<p class="mt">' + t('pwa.away.text') + '</p>', 'install-go', t('pwa.away.go'), 'teal');
ACTIONS['install-go'] = () => {
  const carry = !!(S && S.profiles.length);
  closeModal();
  const tab = window.open(APP.home + (carry ? '#from-itch' : ''), '_blank');
  if (!carry || !tab) return;
  const to = new URL(APP.home).origin;
  const code = Backup.toCode(S);
  const onMessage = e => {
    if (e.source !== tab || e.origin !== to || !e.data || !e.data.tdhWantProgress) return;
    tab.postMessage({ tdhProgress: code }, to);
    window.removeEventListener('message', onMessage);
  };
  window.addEventListener('message', onMessage);
  setTimeout(() => window.removeEventListener('message', onMessage), 10 * 60000);
};
/** Opened by the itch.io install button: asks that copy for the progress and offers to bring it. */
function importFromItch() {
  if (location.hash !== '#from-itch') return;
  history.replaceState(history.state, '', location.pathname + location.search);
  const from = window.opener;
  if (!from) return;
  const onMessage = e => {
    let host = '';
    try { host = new URL(e.origin).hostname; } catch (err) { return; }
    if (e.source !== from || !/\.itch\.zone$/.test(host) || !e.data || typeof e.data.tdhProgress !== 'string') return;
    window.removeEventListener('message', onMessage);
    offerProgress(e.data.tdhProgress);
  };
  window.addEventListener('message', onMessage);
  try { from.postMessage({ tdhWantProgress: true }, '*'); } catch (e) { /* the itch.io tab is gone: nothing to bring */ }
}
function offerProgress(text) {
  // this device already has data: the usual import, which shows what comes and asks the parents' PIN
  if (S && S.profiles.length) return tryImport(text);
  const r = Backup.parse(text);
  if (!r.ok) return toast(t('data.err.' + r.error));
  ui.pendingImport = r.state;
  askModal(t('pwa.link.q'), '<p class="mt">' + t('data.import.sum', { n: r.state.profiles.length, names: r.state.profiles.map(p => esc(p.name)).join(', ') || '—', tasks: r.state.tasks.length }) + '</p>', 'import-link-ok', t('pwa.link.ok'), 'teal');
}
ACTIONS['import-link-ok'] = () => {
  const next = ui.pendingImport;
  ui.pendingImport = null;
  closeModal();
  if (!next) return;
  S = next;
  setLanguage(S.settings.lang || detectLanguage());
  Engine.tick(S);
  commit();
  go(startScreen());
  toast(t('pwa.link.done'), 6000);
};
function refreshInstallSlot() {
  const slot = $('#install-slot');
  if (slot) slot.innerHTML = installButton();
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); Pwa.deferred = e; refreshInstallSlot(); });
window.addEventListener('appinstalled', () => { Pwa.deferred = null; iconDone(); refreshInstallSlot(); toast(t('pwa.installed')); });

ACTIONS.install = async () => {
  if (Pwa.deferred) {
    const e = Pwa.deferred;
    Pwa.deferred = null;
    e.prompt();
    try { await e.userChoice; } catch (err) { /* closed */ }
    refreshInstallSlot();
    return;
  }
  openModal('<h2 class="pf t-m">' + t('pwa.ios.title') + '</h2><ol class="howto">' + [1, 2, 3, 4].map(i => '<li>' + t('pwa.ios.' + i) + '</li>').join('') + '</ol>' +
    '<button class="btn teal mt" data-act="modal-close" autofocus>' + t('common.ok') + '</button>');
};

/* The icon of the installed app (RF-V1-10). The system keeps the one of the day it was installed: a new drawing comes in when the person accepts
 * it in the browser's menu (PC), with time (Android) or by installing again (iPhone). Who was here before it sees the way once.
 * The mark is of the device, not of the family: it stays out of S, which travels in the backup. */
const ICON_KEY = 'tdh_icon';
function iconDone() { try { localStorage.setItem(ICON_KEY, APP.icon); } catch (e) { /* no storage: the notice comes back */ } }
function iconIsNew() { try { return localStorage.getItem(ICON_KEY) !== APP.icon && S.createdAt.slice(0, 10) < APP.iconSince; } catch (e) { return false; } }
const iconSteps = () => (Pwa.ios() ? 'ios' : /android/i.test(navigator.userAgent) ? 'android' : 'pc');
const iconPicture = () => '<img class="appicon" src="assets/icons/' + APP.icon + '-192.png" alt="">';
ACTIONS['icon-how'] = () => openModal('<h2 class="pf t-m">' + t('icon.how') + '</h2><div class="ctr mt">' + iconPicture() + '</div><ol class="howto">' +
  t('icon.' + iconSteps(), { data: t('data.title'), settings: t('pnav.settings') }).split('|').map(step => '<li>' + step + '</li>').join('') + '</ol><button class="btn teal mt" data-act="modal-close" autofocus>' + t('common.ok') + '</button>');
ACTIONS['icon-done'] = () => { iconDone(); render(); };
if (Pwa.standalone()) {
  PANEL_CARDS.push({ order: 19, render: () => (!iconIsNew() ? '' : panelCard('', t('icon.title'), '<div class="row gap">' + iconPicture() + '<p class="grow">' + t('icon.text') + '</p></div>' +
    '<div class="row gap mt"><button class="btn" data-act="icon-done">' + t('icon.done') + '</button><button class="btn teal" data-act="icon-how">' + t('icon.see') + '</button></div>')) });
  PANEL_ROWS.push({ group: 'about', order: 15, icon: 'phone', label: () => t('icon.how'), value: () => '', act: 'icon-how' });
}
