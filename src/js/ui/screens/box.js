'use strict';
/* Daily box: the house button (RF-CX-02), opening (T10, RF-CX-03), reveal (T11, RF-CX-04, RF-CX-06, RF-ITM-04)
 * and "What can I get?" (T12, RF-CX-05). ui.box = { stage: 'shake' | 'opening' | 'reveal', result } while open. */

const oldestBox = P => P.pendingBoxes.slice().sort((a, b) => (a.earnedOn < b.earnedOn ? -1 : 1))[0];
/* RF-V1-07: themed boxes get the season's decoration */
const seasonDeco = s => (s ? '<span class="season-deco">' + icon(s.deco[1]) + '</span>' : '');
const seasonTag = s => (s ? '<span class="season-tag">' + t('season.tag', { season: t('season.' + s.id) }) + '</span>' : '');
const seasonGarland = s => (s ? '<div class="garland" aria-hidden="true">' + [0, 1, 2, 1, 0, 1, 2].map(i => icon(s.deco[i])).join('') + '</div>' : '');
const oddsButton = () => '<button class="ibtn tx" data-act="box-odds">' + icon('dice') + t('box.odds') + '</button>';

function boxButton(P) {
  const today = Dates.today();
  const info = Engine.dayInfo(S, P, today);
  if (P.pendingBoxes.length) {
    const box = oldestBox(P);
    const season = Engine.boxSeason(box);
    const n = P.pendingBoxes.length;
    return '<div class="boxbtn ready"><button class="btn gold boxopen" data-act="box-open"><span class="boxart">' + sprite(box.tier, 4, 'wob') + seasonDeco(season) +
      (n > 1 ? '<span class="badge-n">' + n + '</span>' : '') + '</span><span class="grow">' + t('box.open') + '<small>' + t('tier.' + box.tier) + '</small>' + seasonTag(season) + '</span></button>' + oddsButton() + '</div>';
  }
  if (info.neutral) return '';
  const season = Engine.season(today);
  if (info.complete) return '<div class="boxbtn done"><span class="boxart">' + sprite(Engine.tierFor(P.streak).id + '_open', 4) + '<i class="lk">' + icon('check') + '</i></span><b class="grow">' + t('box.today.done') + '</b>' + oddsButton() + '</div>';
  const missing = Math.max(0, info.goal - info.approved), waiting = waitingToday(P);
  const next = Engine.tierFor(P.streak + 1).id;
  return '<div class="boxbtn locked"><span class="boxart">' + sprite(next, 4) + '<i class="lk">' + icon('lock_s') + '</i>' + seasonDeco(season) + '</span><span class="grow"><b>' + t('tier.' + next) + '</b><small>' +
    tn('box.missing', missing) + (waiting ? ' · ' + tn('box.waiting', waiting) : '') + '</small>' + seasonTag(season) + '</span>' + oddsButton() + '</div>';
}

/* ---------- opening ---------- */
ACTIONS['box-open'] = () => { if (currentProfile().pendingBoxes.length) { ui.box = { stage: 'shake', result: null }; showBox(); } };
ACTIONS['celeb-box'] = () => { if (ui.celeb) ui.celeb.queue.shift(); ACTIONS['box-open'](); }; // from the "day complete" card
function openBoxFromCelebration() { return true; }

function showBox() {
  const P = currentProfile();
  const b = ui.box;
  if (!b || !P) return;
  let html;
  if (b.stage === 'reveal') html = revealHtml(P, b.result);
  else {
    const box = b.result ? b.result.box : oldestBox(P);
    const season = Engine.boxSeason(box);
    const skip = P.stats.boxesOpened > 0 && b.stage === 'shake' ? '<button class="btn ghost" data-act="box-skip">' + t('box.skip') + ' »</button>' : '';
    html = '<div class="celeb boxing ' + b.stage + (season ? ' season s-' + season.id : '') + '" role="dialog" aria-modal="true" aria-labelledby="celeb-t"><div class="rays" aria-hidden="true"></div><div class="celeb-card">' +
      seasonGarland(season) + '<h2 class="pf t-l" id="celeb-t">' + t('tier.' + box.tier) + '</h2>' + seasonTag(season) +
      '<button class="boxtap" data-act="box-tap" aria-label="' + t('box.tap') + '">' + sprite(box.tier + (b.stage === 'shake' ? '' : '_open'), 8) + '</button>' +
      '<p class="b">' + t(b.stage === 'shake' ? 'box.tap' : 'box.opening') + '</p>' + skip + '</div></div>';
  }
  ui.celebration = html;
  renderLayer();
  Sound.play(b.stage === 'reveal' ? 'reveal' : b.stage === 'opening' ? 'open' : 'shake');
  const f = $('#layer [autofocus]') || $('#layer .boxtap');
  if (f) f.focus();
  if (b.stage === 'reveal') setTimeout(() => burst($('#layer .celeb-stage.item'), 24), 550);
}
/** The draw happens on the tap and is saved at once; the animation only shows it (≈ 3 s in all). */
function drawBox() {
  const P = currentProfile();
  const res = Engine.openBox(S, P);
  save();
  return res;
}
ACTIONS['box-tap'] = () => {
  const b = ui.box;
  if (!b || b.stage !== 'shake') return;
  b.result = drawBox();
  if (!b.result) return closeBox();
  b.stage = 'opening';
  showBox();
  setTimeout(() => { if (ui.box === b) { b.stage = 'reveal'; showBox(); } }, prefersReducedMotion() ? 50 : 1100);
};
ACTIONS['box-skip'] = () => {
  const b = ui.box;
  if (!b || b.stage !== 'shake') return;
  b.result = drawBox();
  if (!b.result) return closeBox();
  b.stage = 'reveal';
  showBox();
};
/** The prize, as big as the screen allows, over its open box: both with the same pixel. The front of the box is drawn again on top, so the prize comes from inside. */
function prizeStage(r) {
  const it = ITEM[r.item], a = it.type === 'background' ? { w: 45, h: 28 } : PET_ANIMS[it.art] || SPRITE[it.art || r.item], h = 12 + Math.max(12, a.h);
  const tall = innerHeight > 699, z = Math.max(3, Math.min(tall ? 8 : 6, Math.floor(210 / a.w), Math.floor((tall ? 250 : 186) / h))), box = cls => sprite(r.box.tier + '_open', z * 2, cls);
  return '<div class="celeb-stage item" style="--z:' + z + 'px;height:' + (48 + z * h) + 'px">' + box('bx') + itemIcon(r.item, z * 2, 'it') + box('bx fr') + plusStars(r.stars) + '</div>';
}
function revealHtml(P, r) {
  const it = ITEM[r.item];
  const slot = Engine.slotOf(r.item);
  const useNow = !r.duplicate && slot && !Engine.isEquipped(P, r.item) && (!it.pet || it.pet === P.activePet);
  const more = P.pendingBoxes.length;
  const season = r.rarity === 'seasonal' ? SEASONS.find(s => s.id === r.season) : null;
  return '<div class="celeb reveal' + (season ? ' season s-' + season.id : '') + '" style="--ray:var(--' + r.rarity + ')" role="dialog" aria-modal="true" aria-labelledby="celeb-t"><div class="rays" aria-hidden="true"></div><div class="celeb-card">' +
    seasonGarland(season) + '<h2 class="pf t-l" id="celeb-t">' + t(r.duplicate ? 'box.dup.title' : season ? 'season.got' : 'box.new') + '</h2>' +
    prizeStage(r) +
    '<p class="pf t-m">' + t('item.' + r.item) + '</p><p>' + rarityChip(r.rarity) + ' <span class="sub">' + t('itemtype.' + it.type) + '</span></p>' +
    (r.duplicate ? '<p class="b dup">' + t('box.dup', { n: r.dupStars }) + '</p>' : '') +
    (r.voucher ? '<div class="voucher fact">' + icon('ticket') + '<span><b>' + t('box.voucher') + '</b><br>' + esc(r.voucher.text) + '</span></div>' : '') +
    '<div class="row ctr gap">' + (useNow ? '<button class="btn gold" data-act="box-use" autofocus>' + t('box.use') + '</button>' : '') +
    (more ? '<button class="btn teal" data-act="box-next"' + (useNow ? '' : ' autofocus') + '>' + t('box.next', { n: more }) + '</button>' : '') +
    '<button class="btn' + (useNow || more ? ' ghost' : ' gold') + '" data-act="box-close"' + (useNow || more ? '' : ' autofocus') + '>' + t(useNow ? 'box.keep' : 'celeb.yay') + '</button></div></div></div>';
}
ACTIONS['box-use'] = () => {
  const P = currentProfile();
  if (ui.box && ui.box.result && Engine.equip(P, ui.box.result.item)) { save(); toast(t('box.used', { item: t('item.' + ui.box.result.item) })); }
  P.pendingBoxes.length ? ACTIONS['box-next']() : closeBox();
};
ACTIONS['box-next'] = () => { ui.box = { stage: 'shake', result: null }; showBox(); };
ACTIONS['box-close'] = () => closeBox();
function closeBox() {
  ui.box = null;
  ui.celebration = null;
  if (ui.celeb && ui.celeb.queue.length) showCelebration();
  else { ui.celeb = null; render(); } // the house redraws and shows any new pet unlocked by the box stars
}
const prefersReducedMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- T12 · What can I get? (RF-CX-05) ---------- */
function oddsTable(tier) {
  return '<div class="odds">' + RARITIES.filter(r => tier.odds[r]).map(r => '<div class="orow">' + rarityChip(r) +
    '<span class="bar"><b style="width:' + tier.odds[r] + '%;background:var(--' + r + ')"></b></span><b>' + tier.odds[r] + '%</b></div>').join('') +
    '<p class="sub">' + t('box.range', { a: tier.stars[0], b: tier.stars[1] }) + '</p></div>';
}
/** RF-V1-07: the season line of T12 (the season of the saved box, or today's). */
function seasonOdds(P, season) {
  if (!season) return '';
  const owned = Engine.owns(P, season.item);
  const until = formatDate(Dates.today().slice(0, 4) + '-' + season.to);
  return '<div class="oddsbox season-odds">' + itemIcon(season.item, 4) + '<div class="grow"><b>' + t('season.' + season.id) + ' · ' + t('item.' + season.item) + '</b><br><small>' +
    (owned ? t('season.owned') : t('season.odds', { date: until, n: Math.round(RULES.seasonChance * 100) })) + '</small></div></div>';
}
ACTIONS['box-odds'] = () => {
  const P = currentProfile();
  const pending = oldestBox(P);
  const cur = pending ? Engine.tier(pending.tier) : Engine.tierFor(P.streak + 1);
  const next = Engine.nextTier(pending ? pending.streakAt : P.streak + 1);
  openModal('<h2 class="pf t-m">' + t('box.odds') + '</h2><div class="oddsbox">' + sprite(cur.id, 4) + '<div class="grow"><b>' + t(pending ? 'box.odds.saved' : 'box.odds.next') + '</b><br>' + t('tier.' + cur.id) + '</div></div>' +
    oddsTable(cur) + seasonOdds(P, pending ? Engine.boxSeason(pending) : Engine.season()) + (next ? '<div class="oddsbox">' + sprite(next.id, 4) + '<div class="grow"><b>' + t('box.odds.level', { box: t('tier.' + next.id), n: next.minStreak }) + '</b><br><small>' +
    tn('box.odds.days', Math.max(0, next.minStreak - P.streak)) + '</small></div></div>' + oddsTable(next) : '') +
    '<p class="sub mt">' + t('box.odds.dup') + '</p><button class="btn teal mt" data-act="modal-close" autofocus>' + t('common.ok') + '</button>');
};
