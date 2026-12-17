'use strict';
/* T1 · Welcome (RF-PER-01). Shown when there is no saved data: parents create the family, kids join it (RF-PER-08). */

SCREENS.welcome = {
  render: () => '<div class="page mid ctr">' +
    '<h1 class="pf logo">' + esc(APP.name) + '<small>' + t('app.tagline') + '</small></h1>' +
    '<div class="mt2"><span class="bubble">' + t('welcome.who') + '</span></div>' +
    '<div class="parade">' + sprite('caramelo', 4, 'hop') + sprite('capi', 6, 'hop') + sprite('mingau', 4, 'hop') + '</div>' +
    '<div class="choices">' +
    '<button class="choice" data-act="start-parent"><b>👨‍👩‍👧 ' + t('welcome.parent') + '</b><span>' + t('welcome.parent.text') + '</span></button>' +
    (Cloud.available() ? '<button class="choice" data-act="family-join-kid"><b>🧒 ' + t('welcome.kid') + '</b><span>' + t('welcome.kid.text') + '</span></button>' : '') +
    '</div><p class="sub small mt">' + t('welcome.privacy') + '</p>' + languageSwitch() +
    '<div id="install-slot">' + installButton() + '</div>' + appFooter() +
  '</div>',
};

/** Quick language choice (RF-V1-06); parents can also change it in the settings. */
function languageSwitch() {
  return '<div class="lang-switch" role="group">' + APP.languages.map(l =>
    '<button data-act="set-lang" data-l="' + l + '" aria-pressed="' + (LANG === l) + '">' + I18N[l]['lang.name'] + '</button>').join('') + '</div>';
}
ACTIONS['set-lang'] = d => {
  if (!S) S = newState();
  S.settings.lang = d.l;
  setLanguage(d.l);
  commit();
};
