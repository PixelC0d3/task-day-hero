'use strict';
/* Boot: load the saved state, pick the language and open the first screen. */

/** The opening (index.html) stays on the screen for this long, or until the pictures are here. */
const OPENING_MS = 900;
function opening() {
  const paint = performance.getEntriesByName('first-contentful-paint')[0], now = performance.now();
  return new Promise(done => setTimeout(done, (paint ? paint.startTime : now) + OPENING_MS - now));
}

function boot() {
  Dev.load(); // the simulated date must be set before anything reads the clock
  S = Store.load();
  setLanguage((S && S.settings.lang) || detectLanguage());
  if (!S) iconDone(); // installed now, with the icon of now (pwa.js)
  const art = Pixels.load();
  PetPlay.start();
  registerServiceWorker(); // PWA: offline + install (pwa.js)
  startUpdates(); // new version published: a modal offers it (update.js)
  Promise.all([art, Looks.load(), opening()]).then(() => { tick(); go(startScreen()); devBoot(); importFromItch(); joinFromLink(); syncNow(); });
}
/** RF-SEQ-06 / RN-19: processes past days on open, every minute and when the app comes back to the screen. */
function tick() {
  if (!S) return;
  const before = JSON.stringify(S);
  Engine.tick(S);
  if (JSON.stringify(S) === before) return;
  save();
  if (!ui.modal && !ui.celeb && !ui.box && ['home', 'players', 'panel', 'approve'].includes(ui.screen)) render();
}
setInterval(tick, 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick(); });
// the hidden copy opened only to find the newest version (probe.js) does not start
if (!PROBE) boot();
