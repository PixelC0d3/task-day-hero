'use strict';
/* New version: while the app is open it checks whether a new version was published; a modal says so, and OK updates.
 * itch.io: every upload has an embed page (itch.io/embed-upload/<upload>) that always loads its newest build. The app
 *   opens it hidden; the copy of the app there reports its address and build (src/js/probe.js), and a different build
 *   is a new version. OK opens it on the app's own domain, where the saved data is (the same for every version).
 *   Nothing is sent: it is the same page anyone opens to play. Offline it just stays on this version.
 * Site and PWA (GitHub Pages): version.json (written by tools/sw.mjs) has the published version. A newer one is downloaded by
 *   the service worker in the background (the browser also finds a new sw.js by itself), and the modal opens when it is all
 *   on the device: OK only reloads. Just after publishing the server can still give the old files; the app looks again every minute.
 * "Search for updates" (footer and parents' panel) checks right away and says when the app is up to date. */

const Update = {
  EVERY: 30 * 60000, // checks on open, when the app comes back to the screen and while it stays open, at most this often
  SOON: 45000,       // published, but not on this device yet: looks again soon...
  tries: 15,         // ...this many times
  WAIT: 20000,       // itch.io did not answer (slow or offline): try again later
  last: 0,
  busy: false,
  target: null,      // where the new version is, once found: an address (itch.io), 'reload' (on the device) or 'sw' (still to download)
  version: null,     // the new version number, when known
  /** The itch.io upload this copy came from (html/<upload>/ or, sent by butler, html/<upload>-<build>/). */
  upload() {
    const m = /\.itch\.zone$/.test(location.hostname) && location.pathname.match(/^\/html\/(\d+)(?:-\d+)?\//);
    return m ? m[1] : null;
  },
};
function itchLatest(upload) {
  return new Promise(resolve => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;left:-10px;top:-10px;width:1px;height:1px;opacity:0;pointer-events:none;border:0';
    const done = found => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      window.TDH_PROBING = false;
      frame.remove();
      resolve(found);
    };
    const onMessage = e => {
      const p = e.data && e.data.tdhProbe;
      if (!p || typeof p.url !== 'string' || typeof p.build !== 'string') return;
      let from, at;
      try { from = new URL(e.origin).hostname; at = new URL(p.url); } catch (err) { return; }
      const m = at.pathname.match(/^\/html\/(\d+)(?:-\d+)?\//);
      if (!/\.itch\.zone$/.test(from) || !/\.itch\.zone$/.test(at.hostname) || !m || m[1] !== upload) return;
      done({ url: location.origin + at.pathname + at.search, build: p.build });
    };
    const timer = setTimeout(() => done(null), Update.WAIT);
    window.TDH_PROBING = true; // read by the copy in the hidden page (probe.js)
    window.addEventListener('message', onMessage);
    frame.src = 'https://itch.io/embed-upload/' + upload;
    document.body.appendChild(frame);
  });
}
/** The version published next to this copy (site and PWA), or null (offline, or itch.io, where there is no version.json). */
async function publishedVersion() {
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    const j = r.ok ? await r.json() : null;
    return j && typeof j.version === 'string' ? j.version : null;
  } catch (e) { return null; }
}
/** The version on this device for the next time the app opens (the service worker's copy), or null. */
async function savedVersion() {
  try {
    const file = await caches.match('src/js/config.js'), m = file && (await file.text()).match(/build: '([^']+)'/);
    return m ? m[1] : null;
  } catch (e) { return null; }
}
const swRegistration = async () => ('serviceWorker' in navigator && await navigator.serviceWorker.getRegistration().catch(() => null)) || null;
const sessionGet = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
const sessionSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode: no memory, that is fine */ } };
/** 1.10.0 > 1.9.2. */
function newerVersion(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
/** Looks for a new version: 'new' (the modal opens), 'latest', 'offline' (no answer) or 'busy'. `manual` skips the waiting time. */
async function checkUpdate(manual) {
  if (Update.target) { offerUpdate(); return 'new'; }
  if (Update.busy) return 'busy';
  if (!manual && (document.visibilityState !== 'visible' || navigator.onLine === false || Date.now() - Update.last < Update.EVERY)) return 'busy';
  Update.busy = true;
  Update.last = Date.now();
  let result = 'offline';
  const upload = Update.upload();
  if (upload) {
    const latest = BUILD === 'dev' ? null : await itchLatest(upload);
    if (latest) result = latest.build !== BUILD ? (Update.target = latest.url, 'new') : 'latest';
  } else {
    const v = await publishedVersion();
    if (v) result = newerVersion(v, APP.build) ? await findUpdate(v, manual) : 'latest';
  }
  Update.busy = false;
  if (result === 'new') offerUpdate();
  return result;
}
/** A new version was published: 'new' when the modal can open. On the device already, OK only reloads; until then it is downloaded
 * in the background (when it takes over, the modal opens: pwa.js). Who pressed the button does not wait to know. */
async function findUpdate(v, manual) {
  const reg = await swRegistration();
  if (reg && newerVersion(await savedVersion() || '0', APP.build)) Update.target = 'reload';
  else if (manual || (!reg && sessionGet('tdh-update-tried') !== v)) Update.target = 'sw'; // without a service worker it is one try for each visit
  else {
    if (reg) reg.update().catch(() => {});
    if (reg && Update.tries-- > 0) Update.last = Date.now() - Update.EVERY + Update.SOON;
    return 'busy';
  }
  Update.version = v;
  return 'new';
}
/** Shows the modal; while another modal, a celebration, a box or a game is open, or someone is typing, it waits (retried every minute). */
function offerUpdate() {
  if (!Update.target || ui.modal || ui.celebration || ui.box || ui.screen === 'game' || isTyping()) return;
  openModal('<div class="ctr">' + petFigure('capi', null, 6, '', 'party') + '<h2 class="pf t-m mt">' + t('update.title') + '</h2><p class="mt">' + t('update.text') + '</p>' +
    (Update.version ? '<p class="sub mt">' + t('update.versions', { now: esc(APP.build), next: esc(Update.version) }) + '</p>' : '') +
    '<button class="btn teal mt" data-act="update-now" autofocus>' + t('common.ok') + '</button></div>', { locked: true });
}
ACTIONS['update-now'] = () => {
  if (S) save();
  if (Update.target === 'sw') return applyUpdate();
  if (Update.target === 'reload') location.reload();
  else location.replace(Update.target);
};
/** Site and PWA, still to download: waits up to a minute for the service worker to bring the new version, and reloads into it. Slower than
 * that (or the server still with the old files), the app goes on as it is and the modal comes back when the new version is here. */
async function applyUpdate() {
  openModal('<div class="ctr">' + petFigure('caramelo', null, 6, '', 'walk') + '<h2 class="pf t-m mt">' + t('update.loading') + '</h2><p class="sub mt">' + t('update.wait') + '</p></div>', { locked: true });
  sessionSet('tdh-update-tried', Update.version);
  const reg = await swRegistration();
  if (!reg) return location.reload();
  for (let s = 0; s < 60; s++) {
    if (newerVersion(await savedVersion() || '0', APP.build)) return location.reload();
    if (s % 3 === 0 && !reg.installing && !reg.waiting) reg.update().catch(() => {});
    await new Promise(done => setTimeout(done, 1000));
  }
  Update.target = Update.version = null;
  Update.last = Date.now() - Update.EVERY + Update.SOON;
  openModal('<div class="ctr">' + petFigure('caramelo', null, 6, '', 'idle') + '<h2 class="pf t-m mt">' + t('update.later') + '</h2><p class="mt">' + t('update.later.text') + '</p>' +
    '<button class="btn teal mt" data-act="modal-close" autofocus>' + t('common.ok') + '</button></div>');
}
ACTIONS['update-check'] = async () => {
  toast(t('update.checking'));
  const r = await checkUpdate(true);
  if (r === 'latest') toast(t('update.latest', { v: APP.build }));
  else if (r === 'offline') toast(t('update.offline'));
};
function startUpdates() {
  setTimeout(checkUpdate, 3000);
  setInterval(() => { checkUpdate(); offerUpdate(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
}
PANEL_ROWS.push({ group: 'about', order: 10, icon: 'refresh', label: () => t('update.check'), value: () => 'v' + APP.build, act: 'update-check' });
