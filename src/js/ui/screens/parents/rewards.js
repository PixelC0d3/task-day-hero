'use strict';
/* Rewards: star multiplier and the vouchers list (RF-PAI-03); vouchers earned by each kid, marked as used by the parents (RF-ITM-06, RF-CX-07). */

const fmtMult = m => '×' + formatNumber(m);
PANEL_ROWS.push({ order: 50, icon: '🎟️', label: () => t('rewards.title'), value: () => fmtMult(S.settings.starMultiplier) + ' · ' + S.rewards.filter(r => r.active).length, act: 'go-rewards' });
ACTIONS['go-rewards'] = () => go('rewards');
PANEL_CARDS.push({
  order: 20,
  render() {
    const open = S.profiles.flatMap(P => P.vouchers.filter(v => !v.used).map(v => ({ P, v })));
    if (!open.length) return '';
    return '<div class="pcardp"><h2>🎟️ ' + t('rewards.toUse') + '</h2><ul class="vuse">' + open.map(({ P, v }) => '<li>' + faceBadge(P) + '<span class="grow"><b>' + esc(v.text) + '</b><small>' +
      esc(P.name) + ' · ' + formatDate(v.earnedOn) + '</small></span><button class="btn sm teal" data-act="voucher-use" data-p="' + P.id + '" data-v="' + v.id + '">✓ ' + t('rewards.use') + '</button></li>').join('') + '</ul></div>';
  },
});
ACTIONS['voucher-use'] = d => { if (Engine.useVoucher(S, d.p, d.v)) { commit(); toast(t('rewards.used')); } };

SCREENS.rewards = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    const mult = RULES.multipliers.map(m => '<button data-act="mult" data-v="' + m + '" aria-pressed="' + (S.settings.starMultiplier === m) + '">' + fmtMult(m) + '</button>').join('');
    const list = S.rewards.map(r => '<li class="' + (r.active ? '' : 'off') + '"><button class="tog" role="switch" data-act="reward-tog" data-r="' + r.id + '" aria-checked="' + r.active + '"><span class="txt">' + esc(r.text) +
      '</span><span class="sw"></span></button><button class="ibtn sm" data-act="reward-del" data-r="' + r.id + '" aria-label="' + t('common.delete') + '">🗑</button></li>').join('');
    const earned = S.profiles.map(P => P.vouchers.length ? '<div class="vgroup"><b>' + faceBadge(P) + ' ' + esc(P.name) + '</b><ul class="vuse">' + P.vouchers.slice().reverse().map(v =>
      '<li class="' + (v.used ? 'used' : '') + '"><span class="grow">' + esc(v.text) + '<small>' + formatDate(v.earnedOn) + (v.used ? ' · ' + t('rewards.usedOn', { day: formatDate(v.usedAt.slice(0, 10)) }) : '') + '</small></span>' +
      (v.used ? '<span class="tag">✓</span>' : '<button class="btn sm teal" data-act="voucher-use" data-p="' + P.id + '" data-v="' + v.id + '">✓ ' + t('rewards.use') + '</button>') + '</li>').join('') + '</ul></div>' : '').join('');
    return '<div class="page">' + parentHeader(t('rewards.title'), 'panel-back') +
      '<div class="pcardp"><h2>⭐ ' + t('rewards.mult') + '</h2><p class="sub">' + t('rewards.mult.text') + '</p><div class="seg mt">' + mult + '</div></div>' +
      '<div class="pcardp mt"><h2>🎟️ ' + t('rewards.list') + '</h2><p class="sub">' + t('rewards.list.text', { days: VOUCHER_MILESTONES.join(', ') }) + '</p>' +
      '<ul class="rlist mt">' + (list || '<li class="sub">' + t('rewards.empty') + '</li>') + '</ul>' +
      '<div class="row gap mt"><input class="field grow" id="reward-new" maxlength="' + RULES.rewardTextMax + '" placeholder="' + t('rewards.placeholder') + '" autocomplete="off"><button class="btn navy" data-act="reward-add">+ ' + t('rewards.add') + '</button></div>' +
      '<div class="chips mt">' + ['rewards.idea.1', 'rewards.idea.2', 'rewards.idea.3', 'rewards.idea.4'].map(k => '<button class="chip" data-act="reward-idea" data-v="' + esc(t(k)) + '">' + t(k) + '</button>').join('') + '</div></div>' +
      (earned ? '<div class="pcardp mt"><h2>' + t('rewards.earned') + '</h2>' + earned + '</div>' : '') + '</div>';
  },
};
ACTIONS.mult = d => { if (Engine.setMultiplier(S, d.v)) { commit(); toast(t('rewards.mult.saved', { m: fmtMult(S.settings.starMultiplier) })); } };
ACTIONS['reward-add'] = () => { if (Engine.addReward(S, $('#reward-new').value)) commit(); else $('#reward-new').focus(); };
ACTIONS['reward-idea'] = d => { $('#reward-new').value = d.v; };
ACTIONS['reward-tog'] = d => { Engine.toggleReward(S, d.r); commit(); };
ACTIONS['reward-del'] = d => { Engine.removeReward(S, d.r); commit(); };
