'use strict';
/* Daily box: the house button (RF-CX-02), opening (T10, RF-CX-03), reveal (T11, RF-CX-04, RF-CX-06, RF-ITM-04)
 * and "What can I get?" (T12, RF-CX-05). ui.box = { stage: 'shake' | 'opening' | 'reveal', result } while open. */

const oldestBox = P => P.pendingBoxes.slice().sort((a, b) => (a.earnedOn < b.earnedOn ? -1 : 1))[0];
/* RF-V1-07: themed boxes get the season's decoration */
const seasonDeco = s => (s ? '<span class="season-deco" aria-hidden="true">' + s.deco[1] + '</span>' : '');
const seasonTag = s => (s ? '<small class="season-tag">' + s.deco[1] + ' ' + t('season.tag', { season: t('season.' + s.id) }) + '</small>' : '');
const seasonGarland = s => (s ? '<div class="garland" aria-hidden="true">' + [0, 1, 2, 1, 0, 1, 2].map(i => s.deco[i]).join('') + '</div>' : '');

function boxButton(P) {
  const today = Dates.today();
  const info = Engine.dayInfo(S, P, today);
  const odds = '<button class="btn ghost" data-act="box-odds">' + t('box.odds') + '</button>';
  if (P.pendingBoxes.length) {
    const box = oldestBox(P);
    const season = Engine.boxSeason(box);
    const n = P.pendingBoxes.length;
    return '<div class="boxbtn ready' + (season ? ' season s-' + season.id : '') + '"><button class="boxopen" data-act="box-open"><span class="boxart">' + sprite(box.tier, 4, 'wob') + seasonDeco(season) + '</span>' +
      (n > 1 ? '<span class="badge-n">' + n + '</span>' : '') + '<span><span class="pf">' + t('box.open') + '</span><small>' + t('tier.' + box.tier) + '</small>' + seasonTag(season) + '</span></button>' + odds + '</div>';
  }
  if (info.neutral) return '';
  const season = Engine.season(today);
  if (info.complete) return '<div class="boxbtn done">' + sprite(Engine.tierFor(P.streak).id, 3) + '<span class="b">✓ ' + t('box.today.done') + '</span>' + odds + '</div>';
  const missing = Math.max(0, info.goal - info.approved);
  const waiting = S.log.filter(e => e.profile === P.id && e.date === today && e.status === 'done' && e.required).length;
  const next = Engine.tierFor(P.streak + 1).id;
  return '<div class="boxbtn locked"><span class="lockbox">' + sprite(next, 3) + '<i>' + sprite('lock', 2) + '</i>' + seasonDeco(season) + '</span><span class="grow"><b>' + t('tier.' + next) + '</b><small>' +
    tn('box.missing', missing) + (waiting ? ' · ' + tn('box.waiting', waiting) : '') + '</small>' + seasonTag(season) + '</span>' + odds + '</div>';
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
      '<button class="boxtap" data-act="box-tap" aria-label="' + t('box.tap') + '">' + sprite(box.tier, 8) + '</button>' +
      '<p class="b">' + t(b.stage === 'shake' ? 'box.tap' : 'box.opening') + '</p>' + skip + '</div></div>';
  }
  ui.celebration = html;
  renderLayer();
  Sound.play(b.stage === 'reveal' ? 'reveal' : b.stage === 'opening' ? 'open' : 'shake');
  const f = $('#layer [autofocus]') || $('#layer .boxtap');
  if (f) f.focus();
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
function revealHtml(P, r) {
  const it = ITEM[r.item];
  const slot = Engine.slotOf(r.item);
  const useNow = !r.duplicate && slot && !Engine.isEquipped(P, r.item) && (!it.pet || it.pet === P.activePet);
  const more = P.pendingBoxes.length;
  const season = r.rarity === 'seasonal' ? SEASONS.find(s => s.id === r.season) : null;
  return '<div class="celeb reveal' + (season ? ' season s-' + season.id : '') + '" style="--ray:var(--' + r.rarity + ')" role="dialog" aria-modal="true" aria-labelledby="celeb-t"><div class="rays" aria-hidden="true"></div><div class="celeb-card">' +
    seasonGarland(season) + '<h2 class="pf t-l" id="celeb-t">' + t(r.duplicate ? 'box.dup.title' : season ? 'season.got' : 'box.new') + '</h2>' +
    '<div class="celeb-stage item">' + itemIcon(r.item, 7, 'popin') + '<span class="plus">+' + r.stars + sprite('star', 3) + '</span></div>' +
    '<p class="pf t-m">' + t('item.' + r.item) + '</p><p>' + rarityChip(r.rarity) + ' <span class="sub">' + t('itemtype.' + it.type) + '</span></p>' +
    (r.duplicate ? '<p class="b dup">' + t('box.dup', { n: r.dupStars }) + '</p>' : '') +
    (r.voucher ? '<div class="voucher">' + sprite('voucher', 3) + '<span><b>' + t('box.voucher') + '</b><br>' + esc(r.voucher.text) + '</span></div>' : '') +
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
  return '<div class="oddsbox season-odds">' + itemIcon(season.item, 3) + '<div class="grow"><b>' + season.deco[1] + ' ' + t('season.' + season.id) + ' · ' + t('item.' + season.item) + '</b><br><small>' +
    (owned ? t('season.owned') : t('season.odds', { date: until, n: Math.round(RULES.seasonChance * 100) })) + '</small></div></div>';
}
ACTIONS['box-odds'] = () => {
  const P = currentProfile();
  const pending = oldestBox(P);
  const cur = pending ? Engine.tier(pending.tier) : Engine.tierFor(P.streak + 1);
  const next = Engine.nextTier(pending ? pending.streakAt : P.streak + 1);
  openModal('<h2 class="pf t-m">' + t('box.odds') + '</h2><div class="oddsbox">' + sprite(cur.id, 4) + '<div class="grow"><b>' + t(pending ? 'box.odds.saved' : 'box.odds.next') + '</b><br>' + t('tier.' + cur.id) + '</div></div>' +
    oddsTable(cur) + seasonOdds(P, pending ? Engine.boxSeason(pending) : Engine.season()) + (next ? '<h3 class="lbl mt">' + t('box.odds.level', { box: t('tier.' + next.id), n: next.minStreak }) + '</h3><div class="oddsbox">' + sprite(next.id, 3) +
    '<div class="grow sub">' + tn('box.odds.days', Math.max(0, next.minStreak - P.streak)) + '</div></div>' + oddsTable(next) : '') +
    '<p class="sub mt">' + t('box.odds.dup') + '</p><button class="btn teal mt" data-act="modal-close" autofocus>' + t('common.ok') + '</button>');
};
