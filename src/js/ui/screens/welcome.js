'use strict';
/* T1 · Welcome (RF-PER-01). Shown when there is no saved data: parents create the family, kids join it (RF-PER-08). */

SCREENS.welcome = {
  render: () => '<header class="cover">' + Scenery.html('backyard') + '<h1 class="pf logo">' + esc(APP.name).replace(' ', '<br>') + '</h1><p class="bubble">' + t('app.tagline') + '</p>' + parade('var(--ps)') + '</header>' +
    '<div class="page ctr"><h2 class="pf t-m">' + t('welcome.who') + '</h2><div class="choices mt">' +
    choiceCard('parent', t('welcome.parent'), t('welcome.parent.text'), 'data-act="start-parent"') +
    (Cloud.available() ? choiceCard('kid', t('welcome.kid'), t('welcome.kid.text'), 'data-act="family-join-kid"') : '') +
    '</div><p class="sub small mt">' + t('welcome.privacy') + '</p>' + languageSwitch() +
    '<div id="install-slot">' + installButton() + '</div>' + appFooter() + '</div>',
};
/** The three first pets side by side: the cover and the page about the app. */
const parade = scale => '<div class="parade">' + ['caramelo', 'capi', 'mingau'].map(id => petFigure(id, null, scale)).join('') + '</div>';

/** Quick language choice (RF-V1-06); parents can also change it in the settings. */
function languageSwitch() {
  return '<div class="seg lang" role="group">' + APP.languages.map(l =>
    '<button data-act="set-lang" data-l="' + l + '" aria-pressed="' + (LANG === l) + '">' + I18N[l]['lang.name'] + '</button>').join('') + '</div>';
}
ACTIONS['set-lang'] = d => {
  if (!S) S = newState();
  S.settings.lang = d.l;
  setLanguage(d.l);
  commit();
};
