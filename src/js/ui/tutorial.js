'use strict';
/* RF-V1-01 · Capi's guided tour on the first visit to the house: a spotlight on each part, one tip at a time.
 * ui.tour = { steps, i } while it runs. The kid can skip it; the "?" button on the house shows it again. */

const TOUR_STEPS = [
  ['hello', null],
  ['tasks', '#tasks'],
  ['stars', '#hud .stats .pill'],
  ['coins', '#hud .coins'],
  ['goal', '.casa .goal'],
  ['box', '#box-slot .boxbtn'],
  ['streak', '#hud .hud2 .stats'],
  ['decor', '#to-decor'],
  ['nav', '.nav'],
  ['bye', null],
];

/** First visit only. Profiles that already played before the tour existed skip it. */
function tourNeeded(P) {
  if (!P || P.tutorialDone) return false;
  if (P.stats.tasksApproved || P.stats.boxesOpened) { P.tutorialDone = true; save(); return false; }
  return true;
}
function startTour() {
  // parts missing today (no box, a rest day…) are left out
  ui.tour = { steps: TOUR_STEPS.filter(([, sel]) => !sel || $(sel)), i: 0 };
  showTour();
}
function showTour() {
  const P = currentProfile();
  const tour = ui.tour;
  if (!tour || !P) return;
  const [key, sel] = tour.steps[tour.i];
  const target = sel && $(sel);
  if (target) target.scrollIntoView({ block: innerHeight < 480 ? 'start' : 'center', behavior: 'auto' }); // lying phone: room for the bubble
  const last = tour.i === tour.steps.length - 1;
  ui.celebration = '<div class="tour' + (target ? '' : ' center') + '" role="dialog" aria-modal="true" aria-labelledby="tour-t"><div class="tour-spot" aria-hidden="true"></div>' +
    '<div class="tour-bubble card"><span class="ctr">' + petFigure('capi', null, 4, '', 'happy') + '<br><small class="sub">' + t('tour.step', { a: tour.i + 1, b: tour.steps.length }) + '</small></span><div class="grow"><p class="b" id="tour-t">' +
    t('tour.' + key, { name: esc(P.name), done: t('home.done') }) + '</p><div class="row tour-nav">' + (last ? '' : '<button class="btn ghost sm" data-act="tour-skip" data-back>' + t('tour.skip') + '</button>') +
    '<button class="btn ' + (last ? 'gold' : 'teal') + ' sm" data-act="tour-next"' + (last ? ' data-back' : '') + ' autofocus>' + t(last ? 'tour.go' : 'tour.next') + '</button></div></div></div></div>';
  renderLayer();
  placeTour();
  const b = $('#layer .tour [autofocus]');
  if (b) b.focus();
}
/** Puts the spotlight on the target and the bubble where it fits: below, above, beside, or in the middle. */
function placeTour() {
  const tour = ui.tour;
  const spot = $('#layer .tour-spot');
  const bubble = $('#layer .tour-bubble');
  if (!tour || !spot || !bubble) return;
  const sel = tour.steps[tour.i][1];
  const target = sel && $(sel);
  const vw = innerWidth;
  const vh = innerHeight;
  const gap = 12;
  const edge = gap + parseFloat(getComputedStyle($('#app')).paddingLeft); // clear of the camera of a lying phone
  const w = Math.min(380, vw - 2 * edge);
  bubble.style.width = w + 'px';
  const h = bubble.offsetHeight;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  if (!target) {
    Object.assign(bubble.style, { left: (vw - w) / 2 + 'px', top: Math.max(gap, (vh - h) / 2) + 'px' });
    return;
  }
  const r = target.getBoundingClientRect();
  const pad = 6;
  const box = { left: Math.max(4, r.left - pad), top: Math.max(4, r.top - pad), right: Math.min(vw - 4, r.right + pad), bottom: Math.min(vh - 4, r.bottom + pad) };
  Object.assign(spot.style, { left: box.left + 'px', top: box.top + 'px', width: box.right - box.left + 'px', height: box.bottom - box.top + 'px' });
  const midX = clamp((box.left + box.right) / 2 - w / 2, edge, vw - w - edge);
  let left = midX;
  let top;
  if (vh - box.bottom >= h + 2 * gap) top = box.bottom + gap;
  else if (box.top >= h + 2 * gap) top = box.top - gap - h;
  else if (vw - box.right >= w + gap + edge) { left = box.right + gap; top = clamp((box.top + box.bottom) / 2 - h / 2, gap, vh - h - gap); }
  else if (box.left >= w + gap + edge) { left = box.left - gap - w; top = clamp((box.top + box.bottom) / 2 - h / 2, gap, vh - h - gap); }
  else top = vh - h - gap; // a target bigger than the screen: the bubble sits at the bottom, over it
  Object.assign(bubble.style, { left: left + 'px', top: top + 'px' });
}
function endTour() {
  const P = currentProfile();
  ui.tour = null;
  ui.celebration = null;
  renderLayer();
  if (P && !P.tutorialDone) { P.tutorialDone = true; save(); }
  startCelebrations(P);
}
ACTIONS['tour-next'] = () => {
  if (!ui.tour) return;
  if (ui.tour.i >= ui.tour.steps.length - 1) return endTour();
  ui.tour.i++;
  showTour();
};
ACTIONS['tour-skip'] = () => endTour();
ACTIONS.tour = () => { if (!ui.celeb && !ui.box) startTour(); };
window.addEventListener('resize', () => { if (ui.tour) placeTour(); });
