'use strict';
/* RF-JOG-05 · Pet volleyball on the beach: the kid's companion (left) against another pet (right). The ball must not touch
 * the sand on your side; the first to 5 points wins. Hold the arrows to walk and jump (buttons or keyboard). "Easy" is for who
 * runs after the ball (4 to 6 years); "hard" is for who knows where it will fall. */

/* The court of the physics, in its own units: s.k turns them into pixels of the art. A pet is a circle of PR for the ball. */
const VB = { W: 320, G: 240, NET: 160, NET_TOP: 180, PR: 28, BR: 9, WIN: 5, FALL: 0.22 };
const VB_HOME = [VB.W * 0.22, VB.W * 0.78];
/* ball: its speed, and how much it grows on each turn of the rally. walk: the steps of the rival. miss: the chance of the rival going to the
 * wrong place, and how much it grows on each turn. smash: the chance of a jump with a low and fast ball. help: the kid's pet reaches farther,
 * takes some steps to the ball by itself and always sends it forward, and the rival plays high, near the kid, and better when the kid is ahead.
 * It is for who tries the arrows: jumping alone does not win, and until the kid is ahead the pet does not walk away from a ball that comes. */
const VB_LEVELS = {
  easy: { ball: 0.85, faster: 0, walk: 2.4, miss: 0.1, tired: 0.08, smash: 0, help: 1 },
  hard: { ball: 1.15, faster: 0.045, walk: 3.6, miss: 0.025, tired: 0.018, smash: 0.3, help: 0 },
};
const Volley = {
  st: null,
  hard: false,
  start(root, ctx) {
    const others = PETS.map(p => p.id).filter(id => id !== ctx.pet), rival = others[Math.floor(Math.random() * others.length)];
    root.innerHTML = '<canvas class="gcv"></canvas>' + gameBar(gameLevels('vb-level', [['easy', 'easy'], ['hard', 'hard']], Volley.hard ? 'hard' : 'easy')) +
      '<div class="vscore pf" aria-live="polite">' + faceBadge(ctx.P) + '<b id="vb-a">0</b><i>x</i><b id="vb-b">0</b>' + petFace(rival) + '</div><p class="vgoal">' + t('game.volley.to', { n: VB.WIN }) + '</p>' +
      '<div class="gpad">' + padBtn('left', 'go', 'game.key.left', 'sky') + padBtn('right', 'go', 'game.key.right', 'sky') + padBtn('jump', 'go', 'game.key.jump', 'gold') + '</div>';
    const s = Volley.st = {
      root, ctx, cv: $('.gcv', root), rival, keys: {}, score: [0, 0], pause: 0, over: false, wait: GAME_WAIT * 60, acc: 0, parts: [], spin: 0,
      p: [{ x: VB_HOME[0], y: VB.G, vx: 0, vy: 0 }, { x: VB_HOME[1], y: VB.G, vx: 0, vy: 0 }], ball: null,
    };
    Volley.fit();
    Volley.serve(0);
    gameKeys(root, ctx.token, (k, down) => { s.keys[k === 'up' ? 'jump' : k] = down; });
    Play.loop(ctx.token, ms => {
      s.acc += ms;
      while (s.acc >= 1000 / 60) { s.acc -= 1000 / 60; if (s.wait > 0) s.wait -= 1; else Volley.step(); }
      Volley.draw(ms / 1000);
    });
  },
  /** The court takes the width of the phone; on a wide screen it is centered. s.y = the line of the feet. */
  fit() {
    const s = Volley.st, { w, h, z, wide } = gameRoom(), W = Math.ceil(w / z), H = Math.ceil(h / z);
    s.k = Math.min(0.8, W / VB.W, (H - 57) / (VB.G - VB.PR)); // the highest ball stays on a low screen
    s.lift = 42 / s.k - VB.PR; // the pets are taller than their circle: the feet go lower, so the ball touches the head
    const court = (VB.G + s.lift) * s.k, spare = Math.max(0, H - court - (160 + 116) / z);
    s.y = Math.round(wide ? H - 15 : H - 116 / z - Math.max(8, spare * 0.4));
    s.x0 = Math.round((W - VB.W * s.k) / 2);
    s.c = { g: gameCanvas(s.cv, W, H, z), w: W, h: H, z };
  },
  X: x => Volley.st.x0 + x * Volley.st.k,
  Y: y => Volley.st.y - (VB.G + Volley.st.lift - y) * Volley.st.k,
  /** The ball falls over the head of who serves. */
  serve(side) {
    const s = Volley.st;
    s.p[0].x = VB_HOME[0]; s.p[1].x = VB_HOME[1];
    s.ball = { x: VB_HOME[side], y: 70, vx: 0, vy: 0 };
    s.turns = 0;
    Volley.think();
  },
  level: () => VB_LEVELS[Volley.hard ? 'hard' : 'easy'],
  /** How many points the kid is ahead. */
  lead: () => Volley.st.score[0] - Volley.st.score[1],
  pace: () => { const L = Volley.level(); return L.ball * (1 + L.faster * Volley.st.turns) + L.help * 0.05 * Math.max(0, Volley.lead()); },
  /** One frame of a ball: it falls, comes back from the walls, jumps over the top of the net and climbs or comes back from its side. */
  fly(b, k) {
    b.vy += VB.FALL * k;
    b.x += b.vx * k;
    b.y += b.vy * k;
    if (b.x < VB.BR) { b.x = VB.BR; b.vx = Math.abs(b.vx) * 0.9; }
    if (b.x > VB.W - VB.BR) { b.x = VB.W - VB.BR; b.vx = -Math.abs(b.vx) * 0.9; }
    if (Math.abs(b.x - VB.NET) < 3 + VB.BR && b.y + VB.BR > VB.NET_TOP) {
      if (b.y < VB.NET_TOP && b.vy > 0) { b.y = VB.NET_TOP - VB.BR; b.vy = -Math.abs(b.vy) * 0.7; } else { b.x = b.x < VB.NET ? VB.NET - 3 - VB.BR : VB.NET + 3 + VB.BR; if (b.vy > -3) b.vx = -b.vx * 0.7; }
    }
  },
  /** Where the ball will be when it comes down to the height y. */
  falls(y) {
    const b = Object.assign({}, Volley.st.ball);
    for (let n = 0; n < 400 && (b.y < y || b.vy < 0); n++) Volley.fly(b, 1);
    return b.x;
  },
  step() {
    const s = Volley.st, b = s.ball, L = Volley.level(), floor = VB.G + s.lift - VB.BR;
    if (s.pause > 0 || s.over) { // the point is over: the ball jumps on the sand
      Volley.fly(b, 1);
      if (b.y > floor) { b.y = floor; b.vy *= -0.45; b.vx *= 0.7; }
      s.pause -= 1;
      if (s.pause === 0 && !s.over) Volley.serve(s.lastPoint);
      return;
    }
    Volley.fly(b, Volley.pace());
    s.spin += b.vx / 14;
    // the kid's pet
    const me = s.p[0], to = Volley.falls(VB.G - VB.PR);
    me.vx = (s.keys.left ? -3.4 : 0) + (s.keys.right ? 3.4 : 0);
    s.tried = s.keys.left || s.keys.right ? 0 : (s.tried == null ? 999 : s.tried + 1);
    if (L.help && s.tried < 120 && b.vy > 0 && to < VB.NET) {
      const gap = to - 6 - me.x, stay = Volley.lead() < 1;
      if (stay && me.vx * gap < 0) me.vx *= 0.2;
      if (Math.abs(gap) > 5) me.vx += Math.sign(gap) * (1.2 + 0.6 * Math.max(0, -Volley.lead())); else if (stay) me.vx = 0;
    }
    if (s.keys.jump && me.y >= VB.G) { me.vy = -8.6; Volley.dust(me.x, 5); }
    Volley.ai(to);
    for (let i = 0; i < 2; i++) {
      const p = s.p[i], air = p.y < VB.G;
      p.x += p.vx;
      p.vy += 0.55;
      p.y = Math.min(VB.G, p.y + p.vy);
      if (p.y >= VB.G) { p.vy = 0; if (air) Volley.dust(p.x, 7); }
      const lo = i ? VB.NET + 3 + VB.PR : VB.PR, hi = i ? VB.W - VB.PR : VB.NET - 3 - VB.PR;
      p.x = Math.max(lo, Math.min(hi, p.x));
    }
    s.p.forEach((p, i) => Volley.hit(b, p, i));
    if (b.y >= floor) Volley.point(b.x < VB.NET ? 1 : 0);
  },
  dust(x, n) { const s = Volley.st; Sparks.add(s.parts, Volley.X(x), s.y - 1, n, ['#FBEBC0', '#E2B56C', '#F6DDA2'], 34); },
  hit(b, p, rival) {
    const s = Volley.st, L = Volley.level(), R = VB.PR + VB.BR + (rival ? 0 : L.help * 8);
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
    if (d >= R || dy > 0 || d === 0) return;
    const nx = dx / d, ny = dy / d;
    b.x = p.x + nx * R;
    b.y = p.y + ny * R;
    const rel = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny;
    if (rel >= 0) return;
    if (rival) Volley.shoot(b, p);
    else {
      b.vx = (b.vx - 2 * rel * nx) * 0.8 + p.vx * 0.5 + nx * 2;
      b.vy = Math.min(b.vy - 2 * rel * ny, -6); // every touch sends the ball up, so the rallies last
      if (L.help) b.vx = Math.max(0.6, Math.min(2.6, b.vx + 1.7));
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 10) { b.vx *= 10 / sp; b.vy *= 10 / sp; }
      s.turns += 1;
      Volley.think();
    }
    Sparks.add(s.parts, Volley.X(b.x), Volley.Y(b.y), 6, ['#FFFFFF', '#FFE792'], 45);
    Sound.play('pop');
  },
  /** The rival decides what to do with the next ball. */
  think() {
    const s = Volley.st, L = Volley.level(), luck = Math.random(), miss = Math.max(0.03, L.miss + L.tired * s.turns - L.help * 0.1 * Volley.lead());
    s.off = luck < miss / 2 ? -52 : luck < miss ? 50 : 9;
    s.smash = Math.random() < L.smash;
  },
  /** The ball of the rival, by where it has to come down: near the kid on "easy", far on "hard". */
  shoot(b, p) {
    const s = Volley.st, me = s.p[0].x, wild = Math.random(), low = s.smash && p.y < VB.G - 15;
    const to = Volley.hard ? (me > 79 ? 14 + wild * 24 : 122 + wild * 24) : s.tried >= 120 ? (me > 80 ? 30 + wild * 12 : 118 + wild * 12) : Math.max(36, Math.min(128, me + (wild - 0.5) * (70 + 30 * Math.max(0, Volley.lead()))));
    b.vy = low ? -2 - wild * 2 : -7 - wild * 1.6;
    b.vx = (to - b.x) * VB.FALL / (-b.vy + Math.sqrt(b.vy * b.vy + 2 * VB.FALL * Math.max(0, VB.G - VB.PR - b.y)));
  },
  /** The rival walks to where the ball will fall (x) and jumps for a smash. */
  ai(x) {
    const s = Volley.st, p = s.p[1], b = s.ball, target = x > VB.NET ? x + s.off : VB_HOME[1];
    p.vx = Math.abs(p.x - target) < 4 ? 0 : Math.sign(target - p.x) * Volley.level().walk;
    if (s.smash && p.y >= VB.G && b.vy > 0 && Math.abs(b.x - p.x) < 30) {
      const c = Object.assign({}, b);
      for (let n = 0; n < 8; n++) Volley.fly(c, Volley.pace());
      if (c.y > 146) p.vy = -8.4;
    }
  },
  point(side) {
    const s = Volley.st, el = $(side ? '#vb-b' : '#vb-a'), Pet = petWithArticle(s.rival, true);
    s.score[side] += 1;
    s.lastPoint = side;
    s.pause = 80;
    Volley.dust(s.ball.x, 14);
    Sound.play(side === 0 ? 'star' : 'wrong');
    el.textContent = s.score[side];
    el.classList.remove('popin'); void el.offsetWidth; el.classList.add('popin');
    const r = s.cv.getBoundingClientRect();
    floatText({ left: r.left, width: r.width, top: r.top + Volley.Y(70) * s.c.z }, side === 0 ? t('game.volley.you') : t('game.volley.pet', { Pet }));
    if (side === 0) burst(el, 12);
    if (s.score[side] >= VB.WIN) {
      s.over = true;
      setTimeout(() => Play.alive(s.ctx.token) && Play.end('volley', s.ctx, { win: side === 0, title: side === 0 ? t('game.win') : t('game.lose', { Pet }), big: '<span class="vscore">' + faceBadge(s.ctx.P) + s.score[0] + '<i>x</i>' + s.score[1] + petFace(s.rival) + '</span>' }), 1100);
    }
  },
  /** The ball, painted once for each of 12 turns. */
  skins: {},
  skin(r) {
    const n = ((Math.round(Volley.st.spin / Math.PI * 6) % 12) + 12) % 12, key = r + ':' + n;
    if (!Volley.skins[key]) {
      const c = Volley.skins[key] = document.createElement('canvas'), g = gameCanvas(c, r * 2 + 1, r * 2 + 1, 1), cos = Math.cos(n * Math.PI / 6), sin = Math.sin(n * Math.PI / 6);
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y), v = (y * cos - x * sin) / r, dark = x + y > r * 0.75;
        if (d > r + 0.3) continue;
        g.fillStyle = d > r - 0.7 ? '#2E1D29' : v > 0.3 ? (dark ? '#2A5BAE' : '#4C9BEA') : v < -0.3 ? (dark ? '#DE8A17' : '#FFC53D') : dark ? '#D9D3E0' : '#FFFFFF';
        g.fillRect(x + r, y + r, 1, 1);
      }
    }
    return Volley.skins[key];
  },
  draw(dt) {
    const s = Volley.st, { g, w, h } = s.c, now = PetPlay.now(), p = painter(g, w, h), { X, Y } = Volley;
    Scenery.paint(g, 'g_volley', w, h, now, false, s.y);
    // the court: a rope on the sand and the net
    const n = Math.round(X(VB.NET)), top = Math.round(Y(VB.NET_TOP));
    for (const y of [s.y - 5, s.y + 6]) p.r(X(0), y, VB.W * s.k, 1, '#3F8FD8');
    if (s.x0 > 20) for (const x of [X(0) - 2, X(VB.W)]) { p.r(x, s.y - 62, 2, 68, '#7A4526'); p.r(x + 2, s.y - 62, 12, 8, x < w / 2 ? '#35BFAE' : '#F58A3C'); }
    p.r(n - 2, top, 4, s.y - top + 4, '#2E1D29'); p.r(n - 1, top, 2, s.y - top + 3, '#C98A55');
    for (let y = top + 4; y < s.y - 14; y += 4) { p.r(n - 4, y, 8, 1, '#FFFFFF'); p.r(n - 4, y, 1, 4, '#FFFFFF'); p.r(n + 3, y, 1, 4, '#FFFFFF'); }
    p.r(n - 5, top - 2, 10, 6, '#2E1D29'); p.r(n - 4, top - 1, 8, 4, '#FFFFFF');
    const b = s.ball, shade = 'rgba(94,55,34,.28)', to = !Volley.hard && s.pause <= 0 ? Volley.falls(VB.G + s.lift - VB.BR) : VB.W;
    if (to < VB.NET) { // easy: a target on the sand, where the ball will fall
      const big = calmMotion() ? 0 : Math.floor(now / 260) % 2;
      p.o(X(to), s.y + 1, 13 + big, 4, '#B23A52'); p.o(X(to), s.y + 1, 11 + big, 3, '#FFFFFF'); p.o(X(to), s.y + 1, 7, 2, '#F0628C'); p.o(X(to), s.y + 1, 3, 1, '#FFFFFF');
    }
    p.o(X(b.x), s.y + 1, 5, 1.4, shade);
    s.p.forEach((q, i) => {
      const id = i ? s.rival : s.ctx.pet, air = q.y < VB.G, end = s.pause > 0;
      p.o(X(q.x), s.y + 1, 15 - (VB.G - q.y) / 9, 2, shade);
      // in the air the picture of the jump stays still (300 ms of "happy")
      if (Math.abs(q.vx) > 0.1 && s.wait <= 0) q.walk = now;
      const state = end ? (s.lastPoint === i ? 'party' : 'sad') : air ? 'happy' : now - q.walk < 160 ? 'walk' : 'idle'; // a short step does not tremble
      const leap = air && !end && PET_ANIMS[id].air; // the dolphin jumps out of her water, that stays on the sand
      if (leap) PetPlay.draw(g, id, '', now, X(q.x), s.y + 1, { frame: leap + 1 });
      PetPlay.draw(g, id, state, air && !end ? 300 : now, X(q.x), Y(q.y + s.lift) + 1, { flip: !i, acc: i ? null : s.ctx.acc, flat: !end, frame: leap });
    });
    s.parts = Sparks.draw(g, s.parts, dt);
    const r = Math.round(VB.BR * s.k);
    g.drawImage(Volley.skin(r), Math.round(X(b.x)) - r, Math.round(Y(b.y)) - r);
  },
};
ACTIONS['vb-level'] = d => { Volley.hard = d.v === 'hard'; Play.restart(); };
GAME.volley = { id: 'volley', start: Volley.start, fit: Volley.fit, own: true, action: true };
