'use strict';
/* T22 · Parents' panel. Other features register cards and settings rows:
 *   PANEL_CARDS.push({ order, render() → html })        top of the panel (alerts, approvals, week summary…)
 *   PANEL_ROWS.push({ order, icon, label(), value(), act }) settings list; icon = name of a sprite */

const PANEL_CARDS = [];
const PANEL_ROWS = [];

/** Top of every parents' page: back (or the way to the kids) and the title. */
function parentHeader(title, backAct) {
  return '<header class="phead card">' + (backAct ? '<button class="ibtn" data-act="' + backAct + '" aria-label="' + t('common.back') + '">' + icon('back') + '</button>' : icon('parent')) +
    '<h1 class="pf t-m grow">' + title + '</h1>' + (backAct ? '' : '<button class="btn sm" data-act="panel-exit">' + panelExitLabel() + '</button>') + '</header>';
}
/** A block of a parents' page. */
const panelCard = (pic, title, body, cls) => '<section class="card' + (cls ? ' ' + cls : '') + '"><h2 class="ct">' + (pic ? icon(pic) : '') + title + '</h2>' + body + '</section>';
SCREENS.panel = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    const cards = PANEL_CARDS.slice().sort((a, b) => a.order - b.order).map(c => c.render()).filter(Boolean).join('');
    const rows = PANEL_ROWS.slice().sort((a, b) => a.order - b.order).map(r => '<button class="prow" data-act="' + r.act + '">' + icon(r.icon) +
      '<span class="grow">' + r.label() + '</span><span class="val">' + (r.value ? r.value() : '') + '</span></button>').join('');
    return '<div class="page wide">' + parentHeader(t('panel.title')) + '<div class="pgrid"><div class="col">' + cards + '</div>' +
      '<div>' + panelCard('gear', t('panel.settings'), '<div class="rows">' + rows + '</div>') + '</div></div>' + appFooter() + '</div>';
  },
};
/* RF-PAI-05: leaving locks and goes back to the kids (panel-exit, in ui/device.js). */
ACTIONS['panel-back'] = () => go('panel');

PANEL_ROWS.push({ order: 90, icon: 'key', label: () => t('pin.change'), act: 'pin-change' });
