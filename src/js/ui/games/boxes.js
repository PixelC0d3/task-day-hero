'use strict';
/* RF-JOG-07 · Push the boxes: a garden seen from above. The kid walks with the arrows, by sliding the finger or by touching a
 * place, and pushes each box to a paw mark. No clock and no way to lose: a step can always be undone. */

/* The kid, small and seen from above: h hair, l its light, d its dark, s skin, e eyes, p cheeks, t and u the top, b the bottom, o the shoes, k the line. */
const MINI = {
  down: ['....kkkkkkkk....', '..kkhllllhhhkk..', '.khllhhhhhhhhhk.', '.khhhhhhhhhhhhk.', 'khhhhhhhhhhhhhhk', 'khhhsshhhhsshhhk', 'khdssssssssssdhk', 'khdsessssssesdhk', 'khdsessssssesdhk', '.kkspssssssspkk.', '...kssssssssk...'],
  up: ['....kkkkkkkk....', '..kkhllllhhhkk..', '.khllhhhhhhhhhk.', '.khhhhhhhhhhhhk.', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk', 'khdhhhhhhhhhhdhk', 'kddhhhhhhhhhhddk', '.kkddhhhhhhddkk.', '...kddddddddk...'],
  left: ['....kkkkkkkk....', '..kkhllllhhhkk..', '.khllhhhhhhhhhk.', '.khhhhhhhhhhhhhk', '.khhhhhhhhhhhhhk', '.kssshhhhhhhhhhk', '.ksssssshhhhhhdk', '.kesssssshhhhddk', '.kessssssdhhhddk', '.ksspssssdhhhdk.', '..kkssssskkkkk..'],
  body: ['....kkttttkk....', '...kttttttttk...', '..kstttttttusk..', '..kskttttttksk..'], side: ['....kktttkk.....', '....kttttttk....', '....kttsuttk....', '....kttsuttk....'], push: ['....kktttkk.....', '..kkkttttttk....', '.ksssssttttk....', '..kkkttttttk....'],
  pants: ['...kkbbbbbbkk...', '....kbbkkbbk....'], dress: ['...kbbbbbbbbk...', '..kbbbbbbbbbbk..'], walk: [['....kookkook....', '.....kk..kk.....'], ['....kookkbbk....', '.....kk.kook....'], ['....kbbkkook....', '....kook.kk.....']],
};
const Boxes = {
  st: null,
  stage: 0, // the one on the screen, or the next one; `who` = the kid it belongs to
  who: null,
  minis: {},
  best: P => Math.min((P.games && P.games.boxes) || 0, BOX_STAGES.length),
  start(root, ctx) {
    if (Boxes.who !== ctx.P.id) Object.assign(Boxes, { who: ctx.P.id, stage: 0 });
    const last = BOX_STAGES.length, best = Boxes.best(ctx.P), n = Boxes.stage = Math.max(1, Math.min(Boxes.stage || best + 1, best + 1, last));
    const s = Boxes.st = { root, ctx, n, best, g: GameRules.boxes.start(n - 1), cv: null, c: null, from: null, k: 1, queue: [], parts: [], over: false, land: null, push: false, step: 0 };
    root.innerHTML = '<canvas class="gcv"></canvas>' + gameBar('<button class="ibtn prev" data-act="bx-stage" data-v="-1" aria-label="' + t('game.stage.prev') + '"' + (n > 1 ? '' : ' disabled') + '>' + icon('left') + '</button><span class="cnt"><b class="pf t-m">' + t('game.stage', { n }) + '</b></span><button class="ibtn" data-act="bx-stage" data-v="1" aria-label="' + t('game.stage.next') + '"' + (n <= best && n < last ? '' : ' disabled') + '>' + icon('right') + '</button>') +
      '<div class="glow"></div>' + gamePlayer('pet', petFigure(ctx.pet, ctx.acc, 'var(--ps)'), false, '<span id="bx-say">' + t('game.boxes.tip') + '</span>') +
      '<div class="gpad arrows"><div class="col"><button class="ibtn tx" data-act="bx-undo">' + icon('undo') + t('game.boxes.undo') + '</button><button class="ibtn tx" data-act="bx-again">' + icon('refresh') + t('game.boxes.restart') + '</button></div>' + arrowPad() + '</div>';
    s.cv = $('.gcv', root);
    Boxes.fit();
    gameKeys(root, ctx.token, (k, down) => { if (down && BOX_WAYS[k]) { s.queue = []; Boxes.go(k); } }, { left: 170, right: 170, up: 170, down: 170 });
    gameSwipe(s.cv, ctx.token, 24, k => { s.queue = []; Boxes.go(k); }, (x, y) => Boxes.tap(x / s.c.z, y / s.c.z));
    Play.loop(ctx.token, ms => { Boxes.tick(ms / 1000); Boxes.draw(ms / 1000); });
  },
  /** The board goes in the middle of the room that the buttons leave. */
  fit() {
    const s = Boxes.st, { w, h, z, wide } = gameRoom(), W = Math.ceil(w / z), H = Math.ceil(h / z), top = $('.gbar', s.root).offsetHeight / z, low = wide ? H : $('.gp', s.root).offsetTop / z;
    s.c = { g: gameCanvas(s.cv, W, H, z), w: W, h: H, z };
    s.x0 = Math.round((W - s.g.w * 20) / 2);
    s.y0 = Math.round(Math.max(top - 4, top + (low - top - s.g.h * 20) / 2));
    s.land = null;
  },
  /** One step to a side. */
  go(way) {
    const s = Boxes.st, g = s.g, at = g.at, boxes = g.boxes.slice();
    if (s.over || s.k < 0.6) return;
    const did = GameRules.boxes.move(g, way);
    s.push = did === 'push';
    if (!did) { s.queue = []; return; }
    s.from = { at, boxes };
    s.k = 0;
    s.step++;
    Sound.play('tap');
    if (did !== 'push') return;
    const moved = g.boxes.find((b, i) => b !== boxes[i]), home = g.marks.has(moved), x = s.x0 + moved % g.w * 20 + 10, y = s.y0 + Math.floor(moved / g.w) * 20 + 16;
    Sparks.add(s.parts, x, y, home ? 16 : 5, home ? ['#FFE27A', '#FFFFFF', '#FF9CBC'] : ['#E8C79C', '#D2A878'], home ? 90 : 30);
    if (home) { Sound.play('star'); PetPlay.set($('.gp .petfig', s.root), 'happy', 1200); }
    if (GameRules.boxes.done(g)) return Boxes.finish();
    Boxes.say(GameRules.boxes.stuck(g) ? 'game.boxes.stuck' : 'game.boxes.tip');
  },
  say(key) { const el = $('#bx-say'); if (el && el.dataset.k !== key) { el.dataset.k = key; el.textContent = t(key); } },
  /** A touch: walks there, or pushes the box beside the kid. */
  tap(x, y) {
    const s = Boxes.st, g = s.g, cx = Math.floor((x - s.x0) / 20), cy = Math.floor((y - s.y0) / 20), to = cx + cy * g.w;
    if (s.over || cx < 0 || cy < 0 || cx >= g.w || cy >= g.h || g.walls.has(to)) return;
    const way = Object.keys(BOX_WAYS).find(k => g.at + BOX_WAYS[k][0] + BOX_WAYS[k][1] * g.w === to);
    s.queue = way ? [way] : GameRules.boxes.path(g, to) || [];
  },
  tick(dt) {
    const s = Boxes.st;
    if (s.k < 1) s.k = Math.min(1, s.k + dt * (calmMotion() ? 99 : 8));
    if (s.k >= 1 && s.queue.length) Boxes.go(s.queue.shift());
  },
  finish() {
    const s = Boxes.st, last = s.n >= BOX_STAGES.length;
    s.over = true;
    s.queue = [];
    Boxes.stage = last ? s.n : s.n + 1;
    PetPlay.set($('.gp .petfig', s.root), 'party');
    burst({ left: s.x0 * s.c.z, top: s.y0 * s.c.z, width: s.g.w * 20 * s.c.z, height: s.g.h * 20 * s.c.z }, 24);
    setTimeout(() => Play.alive(s.ctx.token) && Play.end('boxes', s.ctx, { win: true, value: { stage: s.n, again: s.n <= s.best }, title: t('game.stage.done', { n: s.n }), big: s.g.moves, label: t('game.moves'), text: last ? t('game.stage.all') : '', again: last ? '' : t('game.stage.next') }), 1100);
  },
  /** The small kid: view = down, up, left or right; step = 0 standing, 1 and 2 walking. */
  mini(look, view, step, push) {
    const key = [JSON.stringify(look), view, step, push].join();
    if (Boxes.minis[key]) return Boxes.minis[key];
    const L = LOOK_OPTIONS, side = view === 'left' || view === 'right', hair = L.hairColor[look.hairColor], skin = L.skin[look.skin], top = L.cloth[look.top], cap = look.hair === 'cap';
    const c = Boxes.minis[key] = document.createElement('canvas'), g = gameCanvas(c, 20, 21, 1), put = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x + 2, y, w, h); };
    const colors = { k: '#2E1D29', h: hair[0], l: hair[1], d: hair[0], s: skin[0], e: L.eyes[look.eyes], p: skin[2], t: top[0], u: top[1], b: L.cloth[look.bottom][0], o: L.shoes[look.shoes] };
    if (view === 'right') { g.translate(20, 0); g.scale(-1, 1); }
    const rows = MINI[side ? 'left' : view].concat(side ? (push ? MINI.push : MINI.side) : MINI.body, look.outfit === 'pants' ? MINI.pants : MINI.dress, MINI.walk[step]);
    // what goes behind the head: long hair, pigtails and puffs
    if (look.hair === 'long') { put(side ? 8 : 0, 6, side ? 8 : 16, 9, '#2E1D29'); put(side ? 9 : 1, 6, side ? 6 : 14, 8, hair[0]); }
    if (look.hair === 'pigtails') for (const x of side ? [12] : [-2, 14]) { put(x, 6, 4, 8, '#2E1D29'); put(x + 1, 7, 2, 6, hair[0]); }
    if (look.hair === 'puffs') for (const x of side ? [9] : [-1, 11]) { put(x, 0, 6, 6, '#2E1D29'); put(x + 1, 1, 4, 4, hair[0]); }
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') put(x, y, 1, 1, cap && y > 0 && y < 5 && 'hld'.includes(ch) ? top[ch === 'l' ? 0 : 1] : colors[ch]); }));
    if (look.hair === 'long' && view === 'up') { put(2, 10, 12, 4, hair[0]); put(3, 14, 10, 1, '#2E1D29'); }
    if (cap && view !== 'up') put(side ? -1 : 2, 5, side ? 8 : 12, 1, '#2E1D29');
    return c;
  },
  /** The garden: grass with trees and bushes, and the path between them. Painted once. */
  garden() {
    const s = Boxes.st, { w, h } = s.c, { g } = s, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const p = painter(c.getContext('2d'), w, h), wall = i => g.walls.has(i), X = i => s.x0 + i % g.w * 20, Y = i => s.y0 + Math.floor(i / g.w) * 20;
    p.r(0, 0, w, h, '#86C95C');
    for (let i = 0; i < w * h / 160; i++) { const x = chance(61, i) * w, y = chance(62, i) * h; p.r(x, y, 1, 2, i % 3 ? '#6CB24B' : '#A9DE76'); p.r(x + 1, y + 1, 1, 1, i % 3 ? '#6CB24B' : '#A9DE76'); }
    const cells = Array.from({ length: g.w * g.h }, (_, i) => i), open = cells.filter(i => !wall(i));
    // only what the kid can reach is path
    const seen = new Set([g.at]);
    for (const i of seen) for (const [dx, dy] of Object.values(BOX_WAYS)) if (!wall(i + dx + dy * g.w)) seen.add(i + dx + dy * g.w);
    for (const i of open.filter(i => seen.has(i))) { p.r(X(i) - 1, Y(i) - 1, 22, 22, '#4E8F3E'); p.r(X(i) - 1, Y(i) + 20, 22, 1, '#B5E682'); }
    for (const i of open.filter(i => seen.has(i))) {
      const x = X(i), y = Y(i);
      p.r(x, y, 20, 20, (i % g.w + Math.floor(i / g.w)) % 2 ? '#F4D9B4' : '#F0D0A6');
      for (let k = 0; k < 3; k++) p.r(x + 2 + chance(63 + k, i) * 15, y + 2 + chance(66 + k, i) * 15, 2, 1, k ? '#DDB688' : '#FBE9CC');
      if (wall(i - g.w)) { p.r(x, y, 20, 7, '#A8703F'); p.r(x, y, 20, 2, '#5C9F47'); p.r(x, y + 6, 20, 1, '#7A4A2A'); for (let k = 3; k < 20; k += 6) p.r(x + k, y + 2, 1, 4, '#8A5630'); }
      if (wall(i - 1)) p.r(x, y, 1, 20, '#CFA678');
    }
    for (const i of open.filter(i => g.marks.has(i))) { const x = X(i) + 10, y = Y(i) + 11; p.o(x, y, 8, 7, '#C2456E'); p.o(x, y, 7, 6, '#FF9CBC'); p.o(x, y + 2, 3, 2, '#FFF1F5'); for (const [dx, dy] of [[-4, -1], [-2, -4], [1, -4], [3, -1]]) p.r(x + dx, y + dy, 2, 2, '#FFF1F5'); }
    // the hedges of the board, and trees around it
    for (const i of cells) {
      const luck = chance(71 + s.n, i), x = X(i), y = Y(i);
      if (!wall(i) || (i >= g.w && !wall(i - g.w) && seen.has(i - g.w) && luck > 0.45)) { if (wall(i) && luck > 0.8) p.s('flower', x + 4, y + 18); continue; }
      p.s(luck < 0.5 ? 'bx_hedge' : luck < 0.84 && i >= g.w && wall(i - g.w) ? 'bx_tree' : 'bush', luck >= 0.84 || (luck >= 0.5 && !(i >= g.w && wall(i - g.w))) ? x - 7 : x - 1, y + 20);
    }
    for (let y = -6, k = 0; y < h + 30; y += 26, k++) for (let x = -14; x < w; x += 24, k++) {
      if (x + 22 < s.x0 - 4 || x > s.x0 + g.w * 20 + 4 || y < s.y0 - 6 || y - 34 > s.y0 + g.h * 20) { const luck = chance(81, k); if (luck < 0.34) p.s(luck < 0.12 ? 'bx_tree' : luck < 0.22 ? 'bush' : 'flower', x + luck * 20, y); }
    }
    return c;
  },
  draw(dt) {
    const s = Boxes.st, { g } = s, { w, h } = s.c, ctx = s.c.g, p = painter(ctx, w, h), k = s.k, now = PetPlay.now();
    if (!s.land && Pixels.image(SPRITE_SHEET.url).naturalWidth) s.land = Boxes.garden();
    if (s.land) ctx.drawImage(s.land, 0, 0);
    const place = (a, b) => { const x0 = a % g.w, y0 = Math.floor(a / g.w), x1 = b % g.w, y1 = Math.floor(b / g.w); return [s.x0 + (x0 + (x1 - x0) * k) * 20, s.y0 + (y0 + (y1 - y0) * k) * 20]; };
    const things = g.boxes.map((b, i) => { const [x, y] = place(s.from ? s.from.boxes[i] : b, b); return { y, draw() { p.r(x + 1, y + 18, 19, 2, 'rgba(94,55,34,.35)'); p.s(g.marks.has(b) && k >= 1 ? 'bx_done' : 'bx_box', x - 1, y + 20); } }; });
    const [x, y] = place(s.from ? s.from.at : g.at, g.at), walk = k < 1 ? 1 + s.step % 2 : 0, look = s.ctx.P.look || LOOK_PRESETS[s.ctx.P.avatar];
    things.push({ y: y + 0.5, draw() { p.o(x + 10, y + 17, 7, 2, 'rgba(94,55,34,.35)'); ctx.drawImage(Boxes.mini(look, s.over ? 'down' : g.face, s.over ? 0 : walk, s.push && !s.over), Math.round(x), Math.round(y) - 2 - (k < 1 && k > 0.3 && k < 0.7 ? 1 : 0) - (s.over ? Math.round(Math.abs(Math.sin(now / 130)) * 5) : 0)); } });
    things.sort((a, b) => a.y - b.y).forEach(q => q.draw());
    s.parts = Sparks.draw(ctx, s.parts, dt);
  },
};
ACTIONS['bx-stage'] = d => { Boxes.stage += +d.v; Play.restart(); };
ACTIONS['bx-again'] = () => { Boxes.stage = Boxes.st.n; Play.restart(); };
ACTIONS['bx-undo'] = () => {
  const s = Boxes.st;
  if (s.over || !GameRules.boxes.undo(s.g)) return;
  Object.assign(s, { from: null, k: 1, queue: [], push: false });
  Sound.play('tap');
  Boxes.say(GameRules.boxes.stuck(s.g) ? 'game.boxes.stuck' : 'game.boxes.tip');
};
GAME.boxes = { id: 'boxes', start: Boxes.start, fit: Boxes.fit, own: true };
