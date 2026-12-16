'use strict';
/* Settings: language (RF-V1-06), full screen (RF-AJU-01) and credits (RF-AJU-02). */

PANEL_ROWS.push({ order: 70, icon: '🌐', label: () => t('prefs.lang'), value: () => I18N[LANG]['lang.name'], act: 'pref-lang' });
ACTIONS['pref-lang'] = () => openModal('<h2 class="pf t-m">' + t('prefs.lang') + '</h2><div class="seg mt">' + APP.languages.map(l =>
  '<button data-act="pref-lang-set" data-l="' + l + '" aria-pressed="' + (LANG === l) + '">' + I18N[l]['lang.name'] + '</button>').join('') + '</div>' +
  '<button class="btn ghost mt" data-act="modal-close">' + t('common.close') + '</button>');
ACTIONS['pref-lang-set'] = d => { S.settings.lang = d.l; setLanguage(d.l); closeModal(); commit(); };

/* Full screen also works inside the itch.io iframe (it allows fullscreen). Hidden where the browser cannot do it (iPhone) or when installed. */
const Fullscreen = {
  supported: () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !(window.matchMedia && matchMedia('(display-mode: standalone)').matches),
  active: () => !!(document.fullscreenElement || document.webkitFullscreenElement),
  toggle() {
    const el = document.documentElement;
    if (Fullscreen.active()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const req = el.requestFullscreen || el.webkitRequestFullscreen; if (req) Promise.resolve(req.call(el)).catch(() => toast(t('prefs.full.fail'))); }
  },
};
ACTIONS.fullscreen = () => Fullscreen.toggle();
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { if (!ui.modal) render(); }));
function fullscreenButton() {
  return Fullscreen.supported() ? '<button class="ibtn" data-act="fullscreen" aria-label="' + t(Fullscreen.active() ? 'prefs.full.off' : 'prefs.full.on') + '">' + (Fullscreen.active() ? '🗗' : '⛶') + '</button>' : '';
}
PANEL_ROWS.push({ order: 80, icon: '⛶', label: () => t('prefs.full'), value: () => (Fullscreen.supported() ? t(Fullscreen.active() ? 'common.yes' : 'common.no') : t('prefs.full.na')), act: 'fullscreen' });

PANEL_ROWS.push({ order: 100, icon: 'ℹ️', label: () => t('credits.title'), value: () => 'v' + APP.build, act: 'go-credits' });
ACTIONS['go-credits'] = () => go('credits');
SCREENS.credits = {
  parent: true,
  render() {
    // credits of third-party pet sheets come from their JSON (tools/pet_sheet.py --credit)
    const sheets = Object.entries(PET_ANIMS).filter(([, a]) => a.credit).map(([id, a]) => ({ what: t('credits.petAnim', { pet: t('pet.' + id) }), who: a.credit.who, license: a.credit.license || '', url: a.credit.url }));
    const rows = CREDITS.concat(sheets).map(c => '<div class="credit"><b>' + (hasKey(c.what) ? t(c.what) : esc(c.what)) + '</b><span>' + esc(c.who) + '</span><small>' + (c.license && hasKey(c.license) ? t(c.license) : esc(c.license || '')) +
      (c.url ? ' · <a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.url.replace(/^https?:\/\//, '')) + '</a>' : '') + '</small></div>').join('');
    return '<div class="page">' + parentHeader(t('credits.title'), parentsUnlocked() ? 'panel-back' : 'credits-back') +
      '<div class="ctr mt"><div class="parade">' + ['caramelo', 'capi', 'mingau'].map(id => sprite(id, 4, 'hop')).join('') + '</div><h2 class="pf t-l mt">' + esc(APP.name) + '</h2><p class="sub">v' + APP.build + '</p></div>' +
      '<div class="plist mt2">' + rows + '</div><p class="sub mt2">' + t('credits.privacy') + '</p><p class="sub mt">' + t('credits.free') + '</p></div>';
  },
};
ACTIONS['credits-back'] = () => go(startScreen());
