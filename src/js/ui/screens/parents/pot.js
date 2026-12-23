'use strict';
/* Family pot for the parents (RF-V1-02): start it (goal + prize), follow it, mark the prize as given, or cancel it. */

/** The pot in the Rewards tab: how it is going, or what it is for. */
const potSummary = () => panelCard('jar', t('pot.title'), (S.pot.active ? '<p><b>' + esc(S.pot.prize) + '</b></p><p class="sub">' + t('pot.progress', { a: formatNumber(S.pot.progress), b: formatNumber(S.pot.goal) }) + '</p><span class="bar"><b style="width:' + Math.round(S.pot.progress / S.pot.goal * 100) + '%"></b></span>' :
  '<p class="sub">' + t('pot.setup.text') + '</p>') + '<button class="btn navy mt" data-act="go-pot">' + t(S.pot.active ? 'pot.open' : 'pot.start') + '</button>');
ACTIONS['go-pot'] = () => { ui.potGoal = S.pot.goal; go('pot'); };
PANEL_CARDS.push({
  order: 21,
  render() {
    if (!S.pot.active || !S.pot.done) return '';
    return panelCard('jar', t('pot.done.title'), '<p>' + t('pot.done.text', { day: formatDate(S.pot.doneAt.slice(0, 10)), prize: '<b>' + esc(S.pot.prize) + '</b>' }) + '</p>' +
      '<button class="btn teal mt" data-act="pot-deliver">' + t('pot.deliver') + '</button>');
  },
});

SCREENS.pot = {
  parent: true,
  tab: 'rewards',
  render() {
    if (!parentsUnlocked()) return '';
    const pot = S.pot;
    let body;
    if (pot.active) {
      const shares = Engine.potShares(S).map(x => '<li>' + faceBadge(x.P) + '<span class="grow">' + esc(x.P.name) + '</span><b>' + formatNumber(x.stars) + '</b>' + icon('star_s') + '</li>').join('');
      body = '<div class="card"><div class="row">' + potJar(pot, true) + '<div class="grow"><h2>' + esc(pot.prize) + '</h2><p class="b">' + t('pot.progress', { a: formatNumber(pot.progress), b: formatNumber(pot.goal) }) + '</p>' +
        '<span class="bar"><b style="width:' + Math.round((pot.progress / pot.goal) * 100) + '%"></b></span></div></div>' +
        (pot.done ? '<p class="b mt">' + t('pot.done.text', { day: formatDate(pot.doneAt.slice(0, 10)), prize: '<b>' + esc(pot.prize) + '</b>' }) + '</p><button class="btn teal mt" data-act="pot-deliver">' + t('pot.deliver') + '</button>' : '') +
        '<h3 class="lbl mt">' + t('pot.by') + '</h3><ul class="rows">' + shares + '</ul>' +
        (pot.done ? '' : '<button class="btn ghost mt" data-act="pot-cancel">' + t('pot.cancel') + '</button>') + '</div>';
    } else {
      const goal = ui.potGoal || pot.goal;
      const goals = RULES.potGoals.map(g => '<button data-act="pot-goal" data-v="' + g + '" aria-pressed="' + (goal === g) + '">' + formatNumber(g) + '</button>').join('');
      body = '<div class="card"><p class="sub">' + t('pot.setup.text') + '</p><h3 class="lbl mt">' + t('pot.goal') + '</h3><div class="seg">' + goals + '</div>' +
        '<h3 class="lbl mt">' + t('pot.prize.label') + '</h3><input class="field" id="pot-prize" maxlength="' + RULES.rewardTextMax + '" placeholder="' + t('pot.placeholder') + '" autocomplete="off" value="' + esc(ui.potPrize || '') + '">' +
        '<div class="chips mt">' + ['pot.idea.1', 'pot.idea.2', 'pot.idea.3'].map(k => '<button class="chip" data-act="pot-idea" data-v="' + esc(t(k)) + '">' + t(k) + '</button>').join('') + '</div>' +
        '<button class="btn gold mt2" data-act="pot-start">' + t('pot.start') + '</button></div>' +
        (pot.last ? '<p class="sub mt">' + t('pot.last', { prize: esc(pot.last.prize), day: formatDate(pot.last.deliveredAt.slice(0, 10)) }) + '</p>' : '');
    }
    return '<div class="page">' + parentHeader(t('pot.title'), 'tab-back') + body + '</div>';
  },
};
ACTIONS['pot-goal'] = d => { ui.potGoal = Number(d.v); ui.potPrize = $('#pot-prize').value; render(); };
ACTIONS['pot-idea'] = d => { $('#pot-prize').value = d.v; };
ACTIONS['pot-start'] = () => {
  if (!Engine.startPot(S, ui.potGoal || S.pot.goal, $('#pot-prize').value)) { toast(t('pot.invalid')); $('#pot-prize').focus(); return; }
  ui.potPrize = '';
  commit();
  toast(t('pot.started'));
};
ACTIONS['pot-cancel'] = () => askModal(t('pot.cancel'), '<p>' + t('pot.cancel.confirm') + '</p>', 'pot-cancel-ok', t('pot.cancel'), 'rose', null, 'common.back');
ACTIONS['pot-cancel-ok'] = () => { Engine.cancelPot(S); closeModal(); commit(); toast(t('pot.canceled')); };
ACTIONS['pot-deliver'] = () => { if (Engine.deliverPot(S)) { commit(); toast(t('pot.delivered')); } };
