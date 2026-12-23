'use strict';
/* Boot: load the saved state, pick the language and open the first screen. */

function boot() {
  Dev.load(); // the simulated date must be set before anything reads the clock
  S = Store.load();
  setLanguage((S && S.settings.lang) || detectLanguage());
  const art = Pixels.load();
  render(); // "loading" while the pictures load
  PetPlay.start();
  registerServiceWorker(); // PWA: offline + install (pwa.js)
  startUpdates(); // new version published: a modal offers it (update.js)
  Promise.all([art, Looks.load()]).then(() => { tick(); go(startScreen()); devBoot(); importFromItch(); joinFromLink(); syncNow(); });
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
