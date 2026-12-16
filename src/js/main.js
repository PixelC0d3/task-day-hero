'use strict';
/* Boot: load the saved state, pick the language and open the first screen. */

function boot() {
  S = Store.load();
  setLanguage((S && S.settings.lang) || detectLanguage());
  render(); // "loading" while the character layers load
  Looks.load().then(() => go(startScreen()));
}
boot();
