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
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    // the browser only looks for a new sw.js on navigation: an app left open looks again when it comes back
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  // a new version took over: the update modal reloads into it (update.js)
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) { Update.target = 'reload'; offerUpdate(); } });
}
function installButton() {
  return Pwa.canInstall() ? '<button class="btn ghost install" data-act="install">📲 ' + t('pwa.install') + '</button>' : '';
}
function refreshInstallSlot() {
  const slot = $('#install-slot');
  if (slot) slot.innerHTML = installButton();
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); Pwa.deferred = e; refreshInstallSlot(); });
window.addEventListener('appinstalled', () => { Pwa.deferred = null; refreshInstallSlot(); toast(t('pwa.installed')); });

ACTIONS.install = async () => {
  if (Pwa.deferred) {
    const e = Pwa.deferred;
    Pwa.deferred = null;
    e.prompt();
    try { await e.userChoice; } catch (err) { /* closed */ }
    refreshInstallSlot();
    return;
  }
  openModal('<h2 class="pf t-m">📲 ' + t('pwa.ios.title') + '</h2><ol class="howto">' + [1, 2, 3, 4].map(i => '<li>' + t('pwa.ios.' + i) + '</li>').join('') + '</ol>' +
    '<button class="btn teal mt" data-act="modal-close" autofocus>' + t('common.ok') + '</button>');
};
