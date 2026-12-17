'use strict';
/* T22 · Parents' panel. Other features register cards and settings rows:
 *   PANEL_CARDS.push({ order, render() → html })        top of the panel (alerts, approvals, week summary…)
 *   PANEL_ROWS.push({ order, icon, label(), value(), act }) settings list */

const PANEL_CARDS = [];
const PANEL_ROWS = [];

function parentHeader(title, backAct) {
  return '<header class="phead"><button class="ibtn" data-act="' + (backAct || 'panel-exit') + '" aria-label="' + t(backAct ? 'common.back' : 'panel.exit') + '">' +
    (backAct ? '‹' : '⏏') + '</button><h1 class="pf t-m">' + title + '</h1>' +
    (backAct ? '' : '<button class="btn sm" data-act="panel-exit">' + t('panel.exit') + '</button>') + '</header>';
}
SCREENS.panel = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    const cards = PANEL_CARDS.slice().sort((a, b) => a.order - b.order).map(c => c.render()).filter(Boolean).join('');
    const rows = PANEL_ROWS.slice().sort((a, b) => a.order - b.order).map(r => '<button class="prow" data-act="' + r.act + '"><span class="ic" aria-hidden="true">' + r.icon +
      '</span><span class="nm">' + r.label() + '</span><span class="val">' + (r.value ? r.value() : '') + '</span><span aria-hidden="true">›</span></button>').join('');
    return '<div class="page wide">' + parentHeader(t('panel.title')) + '<div class="pgrid"><div class="col">' + cards + '</div>' +
      '<div class="col"><h2 class="lbl">' + t('panel.settings') + '</h2><div class="plist">' + rows + '</div></div></div>' + appFooter() + '</div>';
  },
};
/* RF-PAI-05: leaving goes back to "Who is playing?" and locks. */
ACTIONS['panel-exit'] = () => { ui.parentSession = null; go('players'); };
ACTIONS['panel-back'] = () => go('panel');

PANEL_ROWS.push({ order: 90, icon: '🔒', label: () => t('pin.change'), act: 'pin-change' });
