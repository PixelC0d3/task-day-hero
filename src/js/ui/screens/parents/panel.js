'use strict';
/* T22 · Parents' area: the menu (RF-PAI-07), its first tab (how today is going) and the settings tab. Other features register:
 *   PANEL_CARDS.push({ order, render() → html })                    first tab: alerts, approvals, today, week…
 *   PANEL_ROWS.push({ tab, group, order, icon, label(), value(), act })  a line that opens or changes something, in a tab
 *                                                                   ('settings' when it is not said); icon = name of a sprite */

const PANEL_CARDS = [];
const PANEL_ROWS = [];

/* The menu, like the kids' one: at the bottom (phone) or at the side (tablet and PC). A screen with `tab` opens inside it (core.js);
 * the ones with a "Save" bar (a task, the templates, a kid's look) use the whole screen. */
const PARENT_NAV = [['panel', 'home'], ['tasks', 'list'], ['rewards', 'gift'], ['family', 'users'], ['report', 'chart'], ['settings', 'gear']];
function parentShell(active, inner) {
  const n = Engine.pending(S).length;
  return '<div class="shell"><nav class="nav" aria-label="' + t('panel.title') + '">' + PARENT_NAV.map(([id, pic]) => '<button data-act="nav" data-s="' + id + '"' + (active === id ? ' aria-current="page"' : '') + '>' +
    icon(pic) + t('pnav.' + id) + (id === 'panel' && n ? '<span class="badge-n">' + n + '</span>' : '') + '</button>').join('') + '</nav><div class="main">' + inner + '</div></div>';
}
/** Top of every parents' page: back (or the way out, to the kids) and the title; one very long word (a family's name) gets smaller letters. */
function parentHeader(title, backAct) {
  return '<header class="phead card">' + (backAct ? '<button class="ibtn" data-act="' + backAct + '" data-back aria-label="' + t('common.back') + '">' + icon('back') + '</button>' : icon('parent')) +
    '<h1 class="pf t-m grow' + (/\S{10}/.test(title) ? ' tight' : '') + '">' + title + '</h1>' + (backAct ? '' : '<button class="btn sm" data-act="panel-exit">' + panelExitLabel() + '</button>') + '</header>';
}
/** Everyone, or the list of one kid: the chips on top of the report, the tasks and the templates. note(id) goes after the name. */
const kidChips = (act, on, note) => '<div class="kchips" role="group" aria-label="' + t('report.who') + '">' + [null, ...S.profiles].map(P => '<button class="chip kchip" data-act="' + act + '" data-id="' + (P ? P.id : 'all') +
  '" aria-pressed="' + (on === (P ? P.id : 'all')) + '">' + (P ? faceBadge(P) + '<span>' + esc(P.name) + '</span>' + (note ? note(P.id) : '') : t('report.all')) + '</button>').join('') + '</div>';
/** A task with a box to tick, the whole row as the button. state: 'true', 'false' or 'mixed' (only some of the kids). */
const tickRow = (state, pic, name, note, attrs, cls, end) => '<button class="tplrow grow ' + (cls || '') + '" role="checkbox" aria-checked="' + state + '" ' + attrs + '><span class="box" aria-hidden="true">' + (state === 'true' ? icon('check_s') : '') + '</span>' +
  taskArt(pic) + '<span class="grow"><b>' + name + '</b>' + (note ? '<small>' + note + '</small>' : '') + '</span>' + (end || '') + '</button>';
/** A block of a parents' page. */
const panelCard = (pic, title, body, cls) => '<section class="card' + (cls ? ' ' + cls : '') + '"><h2 class="ct">' + (pic ? icon(pic) : '') + title + '</h2>' + body + '</section>';
/** The lines registered for a tab (and a group of it). */
const panelRows = (tab, group) => '<div class="rows">' + PANEL_ROWS.filter(r => (r.tab || 'settings') === tab && r.group === group).sort((a, b) => a.order - b.order).map(r => '<button class="prow" data-act="' + r.act + '">' +
  icon(r.icon) + '<span class="grow">' + r.label() + '</span><span class="val">' + (r.value ? r.value() : '') + '</span>' + icon('right', 'go') + '</button>').join('') + '</div>';

SCREENS.panel = {
  parent: true,
  tab: 'panel',
  render() {
    if (!parentsUnlocked()) return '';
    // two columns when there is room: what asks for something now, and what is only to follow
    const cards = now => PANEL_CARDS.filter(c => (c.order < 20) === now).sort((a, b) => a.order - b.order).map(c => c.render()).filter(Boolean).join('');
    return '<div class="page wide">' + parentHeader(S.familyName ? esc(S.familyName) : t('panel.title')) + '<div class="pgrid"><div class="col">' + cards(true) + '</div><div class="col">' + cards(false) + '</div></div>' + appFooter() + '</div>';
  },
};
/* How each kid is doing today; a tap opens the kid's report. */
PANEL_CARDS.push({
  order: 12,
  render() {
    if (!S.profiles.length) return panelCard('users', t('today.title'), '<p>' + t('family.nokids') + '</p><button class="btn sm navy mt" data-act="nav" data-s="family">' + t('today.kids') + '</button>');
    const today = Dates.today();
    return panelCard('calendar', t('today.title') + '<span class="sub">' + t('weekday.full.' + Dates.weekday(today)) + '</span>', '<div class="rows">' + S.profiles.map(P => {
      const d = Engine.dayInfo(S, P, today), done = Math.min(d.approved, d.goal), waiting = Engine.pending(S).filter(e => e.profile === P.id).length;
      const text = d.rest ? t('today.rest') : !d.total ? t('today.none') : d.complete ? t('today.done') : t('today.count', { a: done, b: d.goal });
      return '<button class="kidday" data-act="today-kid" data-p="' + P.id + '">' + faceBadge(P) + '<span class="grow"><b>' + esc(P.name) + '</b><small>' + text + (waiting ? ' · <em>' + t('players.pending', { n: waiting }) + '</em>' : '') + '</small>' +
        (d.neutral ? '' : '<span class="bar"><b style="width:' + Math.round(done / d.goal * 100) + '%"></b></span>') + '</span><span class="nums">' + kidNumbers(P) + '</span></button>';
    }).join('') + '</div>');
  },
});
ACTIONS['today-kid'] = d => { ui.reportKid = d.p; go('report'); };
/** Stars, coins and streak of a kid, for the parents' lists. */
const kidNumbers = P => [['star_s', P.starsTotal, t('common.stars')], ['coin_s', P.coins, t('common.coins')], ['fire_s', P.streak, t('nav.streak')]].map(([pic, n, label]) =>
  '<span role="img" title="' + label + '" aria-label="' + label + ': ' + formatNumber(n) + '">' + formatNumber(n) + icon(pic) + '</span>').join('');

/* The settings tab, by subject. */
const SETTINGS_GROUPS = [['device', 'phone'], ['kids', 'games'], ['safety', 'lock'], ['about', 'star']];
SCREENS.settings = {
  parent: true,
  tab: 'settings',
  render: () => (parentsUnlocked() ? '<div class="page wide">' + parentHeader(t('pnav.settings')) + '<div class="pgrid">' + SETTINGS_GROUPS.map(([id, pic]) => panelCard(pic, t('settings.' + id), panelRows('settings', id))).join('') + '</div></div>' : ''),
};
/* Back from a page opened inside a tab. */
ACTIONS['tab-back'] = () => go(SCREENS[ui.screen].tab);

PANEL_ROWS.push({ group: 'safety', order: 10, icon: 'key', label: () => t('pin.change'), act: 'pin-change' });
