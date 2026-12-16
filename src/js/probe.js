'use strict';
/* Runs first. Update check on itch.io (src/js/ui/update.js): the running app opens the itch.io embed page of its
 * upload, hidden, and that page always loads the newest version. So this copy may be that hidden one: then it only
 * tells the app its address and build, and stops here, before the rest of the app loads. */

const BUILD = 'dev'; // tools/build.mjs writes a hash of the build here: two builds differ when their hashes differ
const PROBE = (() => {
  // opened directly, or inside the itch.io game page: the normal app
  if (window.parent === window || window.parent.parent === window.parent) return false;
  const app = window.parent.parent; // the window that opened the embed page
  let ours;
  try { ours = !!app.TDH_PROBING; }
  // the app is on the other itch.io domain (html. and html-classic.itch.zone), so it cannot be read; a normal embed of
  // the game on another site is one level less deep than this
  catch (e) { ours = app !== window.top; }
  if (!ours) return false;
  try { app.postMessage({ tdhProbe: { url: location.href, build: BUILD } }, '*'); } catch (e) { /* the app gives up on its own */ }
  window.stop();
  return true;
})();
