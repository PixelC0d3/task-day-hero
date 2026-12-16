'use strict';
/* New version: while the app is open it checks whether a new version was published; a modal says so, and OK updates.
 * itch.io: every upload has an embed page (itch.io/embed-upload/<upload>) that always loads its newest build. The app
 *   opens it hidden; the copy of the app there reports its address and build (src/js/probe.js), and a different build
 *   is a new version. OK opens it on the app's own domain, where the saved data is (the same for every version).
 *   Nothing is sent: it is the same page anyone opens to play. Offline it just stays on this version.
 * PWA (sw.js): the browser downloads the new service worker; when it takes over, the same modal reloads the page. */

const Update = {
  EVERY: 30 * 60000, // checks on open, when the app comes back to the screen and while it stays open, at most this often
  WAIT: 20000,       // itch.io did not answer (slow or offline): try again later
  last: 0,
  busy: false,
  target: null,      // where the new version is (an address, or 'reload' for the PWA), once found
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
async function checkUpdate() {
  const upload = Update.upload();
  if (!upload || BUILD === 'dev' || Update.busy || Update.target || document.visibilityState !== 'visible') return;
  if (navigator.onLine === false || Date.now() - Update.last < Update.EVERY) return;
  Update.busy = true;
  Update.last = Date.now();
  const latest = await itchLatest(upload);
  Update.busy = false;
  if (latest && latest.build !== BUILD) { Update.target = latest.url; offerUpdate(); }
}
/** Shows the modal; while another modal, a celebration or a box is open it waits (retried every minute). */
function offerUpdate() {
  if (!Update.target || ui.modal || ui.celebration || ui.box) return;
  openModal('<div class="ctr"><h2 class="pf t-m">✨ ' + t('update.title') + '</h2><p class="mt">' + t('update.text') + '</p>' +
    '<button class="btn teal mt" data-act="update-now" autofocus>' + t('common.ok') + '</button></div>', { locked: true });
}
ACTIONS['update-now'] = () => {
  if (S) save();
  if (Update.target === 'reload') location.reload();
  else location.replace(Update.target);
};
function startUpdates() {
  setTimeout(checkUpdate, 3000);
  setInterval(() => { checkUpdate(); offerUpdate(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
}
