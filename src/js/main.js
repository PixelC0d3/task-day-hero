'use strict';
/* Boot: load the saved state, pick the language and open the first screen. */

function boot() {
  S = Store.load();
  setLanguage((S && S.settings.lang) || detectLanguage());
  go(startScreen());
}
boot();
