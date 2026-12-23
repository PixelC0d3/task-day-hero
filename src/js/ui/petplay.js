'use strict';
/* The life of the characters (RF-V1-04): one clock moves every pet and kid on the screen, in the HTML and in the
 * canvases. A pose depends only on the time, the state and a seed, so redrawing a screen does not restart anyone and
 * two pets side by side never blink together. */

/* [frame of the state, height in art pixels, ms] */
const PET_STEPS = {
  idle: [[0, 0, 420], [1, 0, 260], [2, 0, 420], [3, 0, 260]],
  blink: [[0, 0, 60], [1, 0, 100], [0, 0, 60]],
  act: [[0, 0, 170], [1, 0, 260], [0, 0, 170], [1, 0, 260], [2, 0, 240]],
  happy: [[0, 0, 110], [1, -3, 60], [2, -8, 70], [2, -11, 110], [2, -8, 70], [1, -2, 50], [3, 0, 130], [0, 0, 60]],
  sad: [[0, 0, 900], [1, 0, 1000], [0, 0, 700], [2, 0, 130], [0, 0, 400], [1, 0, 900]],
  sleep: [[0, 0, 1100], [1, 0, 1100]],
  party: [[0, -3, 170], [1, 0, 130], [2, -3, 170], [1, 0, 130]],
  walk: [[0, 0, 130], [1, -1, 130], [2, 0, 130], [3, -1, 130]],
  eat: [[0, 0, 190], [1, 0, 150], [0, 0, 190], [1, 0, 260]],
  card: [[0, 0, 1000]],
};
/* without motion (prefers-reduced-motion): one good frame of each state */
const PET_STILL = { idle: 0, happy: 3, sad: 0, sleep: 0, party: 1, walk: 0, eat: 1, act: 0, blink: 1, card: 0 };
const PET_CLOSE = { sad: 'idle', sleep: 'idle', party: 'happy', walk: 'idle', happy: 'idle', eat: 'happy', act: 'idle', blink: 'idle', card: 'idle' };
/* kid: rest, breathe, blink, cheer (up = the arms up, still). The hat goes with the head. */
const KID_STEPS = { idle: [[0, 0, 640], [1, 0, 560]], walk: [[0, -1, 130], [1, 0, 130], [0, -2, 130], [1, 0, 130]], cheer: [[3, -4, 90], [3, -6, 110], [3, -4, 90], [0, 0, 120], [3, 0, 160]] };
const KID_HEAD = [0, 1, 0, -1];

/** What a pet has on, in drawing order (RF-ITM-03). worn = null, one id or a list; what it always wears (Capi's orange) comes off when there is a hat. */
const petOutfit = (id, worn) => {
  const list = [].concat(worn).map(x => ITEM[x]).filter(it => it && it.type === 'pet' && (!it.pet || it.pet === id));
  return PET[id].wears && !list.some(it => it.slot === 'head') ? list.concat({ id: PET[id].wears, slot: 'head' }) : list;
};

const PetPlay = {
  now: () => performance.now(),
  seed: s => Array.from(String(s)).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7),
  /** A number from 0 to 1 that is always the same for the same place in time. */
  chance: (seed, k) => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); },
  states: id => PET_ANIMS[id].states || PET_STATES,
  /** The state itself, or the closest one the sheet has. */
  stateOf(id, want) {
    const have = this.states(id);
    let s = want || 'idle';
    while (s && !have[s]) s = PET_CLOSE[s];
    return s || Object.keys(have)[0];
  },
  loop(steps, t) {
    let left = ((t % steps.total) + steps.total) % steps.total;
    for (const s of steps) { if (left < s[2]) return s; left -= s[2]; }
    return steps[0];
  },
  /** [frame of the sheet, height] of a pet at the time t. ground: the jump is in the picture (the dolphin leaves her water). */
  pose(id, want, t, seed) { const p = this.poseOf(id, want, t, seed); return PET_ANIMS[id].ground ? [p[0], 0] : p; },
  poseOf(id, want, t, seed) {
    const st = this.stateOf(id, want), have = this.states(id), fits = s => have[s] && have[s][1] === PET_STATES[s][1];
    if (calmMotion()) return [have[st][0] + (fits(st) ? PET_STILL[st] : 0), 0];
    if (st === 'idle') { // sometimes a blink, sometimes the gesture of the pet
      const turn = 2600, at = t + seed * 173, k = Math.floor(at / turn), luck = this.chance(seed, k), from = at - k * turn - 300 - luck * 900;
      const extra = this.chance(seed, k + 0.5) < 0.2 ? 'act' : 'blink';
      if (from >= 0 && fits(extra) && from < PET_STEPS[extra].total) return this.at(have, extra, from);
    }
    // a state with another number of frames (a pack, or edited in the studio) just loops
    if (!fits(st)) return [have[st][0] + Math.floor((t + seed * 97) / 1000 * have[st][2]) % have[st][1], 0];
    return this.at(have, st, st === 'happy' || st === 'party' || st === 'eat' ? t : st === 'walk' ? t * (PET[id].pace || 1) : t + seed * 173);
  },
  at(have, st, t) { const s = this.loop(PET_STEPS[st], t); return [have[st][0] + s[0], s[1]]; },
  kidPose(state, t, seed) {
    if (calmMotion() || state === 'up') return [state === 'cheer' || state === 'up' ? 3 : 0, 0];
    if (state === 'cheer' || state === 'walk') return this.loop(KID_STEPS[state], t);
    const at = t + seed * 211, k = Math.floor(at / 3100);
    if (at - k * 3100 - this.chance(seed, k) * 2400 >= 0 && at - k * 3100 - this.chance(seed, k) * 2400 < 130) return [2, 0];
    return this.loop(KID_STEPS.idle, at);
  },
  /** Where an accessory goes in a frame: [x, y], in pixels of density 2. x = 0: hidden. What hangs from the neck stops at the feet. */
  point(id, slot, frame, item) {
    const a = PET_ANIMS[id], s = a[slot], k = 2 / (a.d || 2), it = slot === 'neck' && SPRITE[item];
    const [x, y] = s ? [s.charCodeAt(frame * 2) - 48, s.charCodeAt(frame * 2 + 1) - 48] : [a.w * k / 2, slot === 'head' ? 4 : a.h * k / 2];
    return [x, it ? Math.min(y, a.h * k + it.ay - it.h) : y];
  },
  /** How far what is on its back goes to the right of the pet's picture, in art pixels: a cape needs room beside the edge of the screen. */
  beyond(id, list) {
    const a = PET_ANIMS[id], it = list.find(x => x.slot === 'back'), s = it && SPRITE[it.id];
    return s ? this.point(id, 'back', 0)[0] - s.ax + s.w - a.w * 2 / (a.d || 2) : 0;
  },

  /* ---------- figures in the HTML ---------- */
  /** Moves a figure to its pose of now. */
  put(el, t) {
    const d = el.dataset, at = t - (el._t0 || 0);
    if (d.pet) {
      const [f, y] = this.pose(d.pet, d.st, at, +d.seed);
      if (el._f === f && el._y === y) return;
      el.style.setProperty('--f', f);
      el.style.setProperty('--dy', y);
      for (const acc of el.querySelectorAll('.acc')) { const [ax, ay] = this.point(d.pet, acc.dataset.slot, f, acc.dataset.i); acc.hidden = !ax; acc.style.setProperty('--x', ax); acc.style.setProperty('--y', ay); }
      el._f = f; el._y = y;
    } else {
      const [f, y] = this.kidPose(d.st, at, +d.seed);
      if (el._f === f && el._y === y) return;
      el.style.setProperty('--f', f);
      el.style.setProperty('--dy', y);
      el.style.setProperty('--hy', KID_HEAD[f]);
      el._f = f; el._y = y;
    }
  },
  /** Changes the state of a figure; with ms it goes back by itself. */
  set(el, state, ms) {
    if (!el) return;
    clearTimeout(el._back);
    if (el.dataset.st !== state || ms) el._t0 = this.now();
    if (ms) { const base = el._base || el.dataset.st; el._base = base; el._back = setTimeout(() => { el._base = null; this.set(el, base); }, ms); }
    el.dataset.st = state;
    this.put(el, this.now());
  },
  /** Called after every redraw (root = the new part) and by the clock. */
  tick(t, root) {
    House.tick(t);
    for (const el of (root || document).querySelectorAll('.petfig,.kidfig')) this.put(el, t);
    if (!root) Scenery.tick(t);
  },
  start() {
    let last = 0;
    const step = t => { requestAnimationFrame(step); if (t - last < 45) return; last = t; this.tick(this.now()); };
    requestAnimationFrame(step);
  },
  bodies: {},
  /** Draws a kid with what is on the head in a canvas, with the feet at (x, y). */
  kid(ctx, P, state, t, x, y) {
    const look = P.look || LOOK_PRESETS[P.avatar], key = JSON.stringify(look), it = P.equipped && ITEM[P.equipped.head], [f, dy] = this.kidPose(state, t, this.seed(P.name || 'kid'));
    const body = this.bodies[key] || (this.bodies[key] = Looks.compose(look)), left = Math.round(x) - 20, top = Math.round(y) - 43 + dy, hat = back => it && !!it.back === back && Pixels.draw(ctx, it.id, left - SPRITE[it.id].ax, top + (back ? 0 : KID_HEAD[f]) - SPRITE[it.id].ay);
    hat(true);
    ctx.drawImage(body, 0, f * 44, 40, 44, left, top, 40, 44);
    hat(false);
  },
  /** Draws a pet in a canvas, with its feet at (x, y). flip = looking right; frame = one frame of the sheet. */
  draw(ctx, id, state, t, x, y, o) {
    o = o || {};
    const a = PET_ANIMS[id], k = o.k || 1, z = k * 2 / (a.d || 2), w = a.w * z / k, [f, dy] = o.frame ? [o.frame, 0] : this.pose(id, state, t, o.seed == null ? this.seed(id) : o.seed);
    const left = x - w * k / 2, top = y - (a.h - 2) * z + (o.flat ? 0 : dy * k);
    if (Pixels.image(a.url).naturalWidth) Pixels.blit(ctx, Pixels.image(a.url), 0, f * a.h, a.w, a.h, left, top, z, o.flip);
    for (const it of petOutfit(id, o.acc)) {
      const [px, py] = this.point(id, it.slot, f, it.id), s = SPRITE[it.id];
      if (!px) continue;
      Pixels.draw(ctx, it.id, left + (o.flip ? w - px - (s.w - s.ax) : px - s.ax) * k, top + (py - s.ay) * k, k, o.flip);
    }
  },
};
for (const steps of [...Object.values(PET_STEPS), ...Object.values(KID_STEPS)]) steps.total = steps.reduce((n, s) => n + s[2], 0);
