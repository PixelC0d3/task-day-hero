'use strict';
/* RF-JOG-09 · Fishing: the pet asks and the kid casts the hook with a touch on the water. Easy: fish of a color. Hard: fish whose
 * numbers add up to the order. What nobody asked goes back to the water. The time only runs after the first cast. */

const Fishing = {
  st: null,
  hard: false,
  start(root, ctx) {
    const R = GameRules.fishing;
    root.innerHTML = '<canvas class="gcv"></canvas>' + gameBar(gameLevels('fs-level', [['easy', 'easy'], ['hard', 'hard']], Fishing.hard ? 'hard' : 'easy')) +
      '<div class="cnts">' + gameCount('fs-n', 'game.orders', '0/' + R.ORDERS) + '<span class="cnt time"><small>' + t('game.time') + '</small><span class="bar"><b id="fs-time" style="width:100%"></b></span></span></div>' +
      '<div class="bubble fssay" id="fs-say" role="status"></div><p class="bubble fstip" id="fs-tip">' + t('game.fishing.tip') + '</p>';
    const s = Fishing.st = { root, ctx, cv: $('.gcv', root), c: null, order: null, n: 0, time: R.TIME, go: false, lanes: [], hook: { way: 'idle', x: 0, y: 0, got: null, aim: null }, fall: [], rings: [], parts: [], pet: ['idle', 0], cheer: 0, talk: 0, pick: null, over: false, sky: null };
    Fishing.fit();
    Fishing.next();
    Fishing.stock();
    s.cv.addEventListener('pointerdown', e => {
      const r = s.cv.getBoundingClientRect();
      if (Play.alive(ctx.token)) { s.pick = null; Fishing.cast((e.clientX - r.left) / s.c.z, (e.clientY - r.top) / s.c.z); }
    });
    gameKeys(root, ctx.token, (k, down) => { if (down) Fishing.key(k); });
    Play.loop(ctx.token, ms => { Fishing.step(ms / 1000); Fishing.draw(ms / 1000); });
  },
  /** s.sea = where the water begins; s.raft = the left side of the raft. The pet is at its left, the kid with the rod at its right. */
  fit() {
    const s = Fishing.st, { w, h, z, wide } = gameRoom(), W = Math.ceil(w / z), H = Math.ceil(h / z), top = ($(wide ? '.gbar' : '.cnts', s.root).getBoundingClientRect().bottom - s.root.getBoundingClientRect().top) / z;
    const old = s.c;
    s.c = { g: gameCanvas(s.cv, W, H, z), w: W, h: H, z };
    s.sea = Math.round(wide ? Math.max(H * 0.5, top + 76) : clamp(H * 0.44, top + 92, top + 150));
    s.raft = wide ? Math.round(W * 0.5 - 78) : 5;
    s.sky = null;
    const say = $('#fs-say'), z1 = n => Math.round(n * z) + 'px', px = s.raft + 23;
    say.className = 'bubble fssay' + (wide ? ' side' : '');
    Object.assign(say.style, wide ? { left: 'auto', right: z1(W - s.raft + 4), top: z1(s.sea - 50), bottom: 'auto' } : { left: '10px', right: 'auto', top: 'auto', bottom: z1(H - s.sea + 60) });
    say.style.setProperty('--tail', px * z - 14 + 'px');
    $('#fs-tip').style.top = z1(s.sea + (H - s.sea) * 0.42);
    // the lanes of the fish, from just under the raft to the sand
    const y0 = s.sea + 27, y1 = H - 24, n = Math.max(2, Math.min(7, Math.floor((y1 - y0) / 21) + 1));
    s.lanes = Array.from({ length: n }, (_, i) => Object.assign(s.lanes[i] || { fish: [], way: i % 2 ? 1 : -1, v: 13 + Math.random() * 13, gap: 0 }, { y: Math.round(y0 + (y1 - y0) * i / (n - 1)) }));
    if (old) for (const l of s.lanes) for (const f of l.fish) { f.x *= W / old.w; f.y = l.y; } // the phone was turned
    if (s.hook.way === 'idle') Fishing.rest();
  },
  water: () => Fishing.st.lanes.flatMap(l => l.fish),
  /** The end of the rod. */
  tip() { const s = Fishing.st, up = s.cheer > 0; return [s.raft + (up ? 118 : 128), s.sea - (up ? 72 : 52) + Fishing.bob()]; },
  bob: () => (calmMotion() ? 0 : Math.round(Math.sin(PetPlay.now() / 850) * 1.4)),
  rest() { const s = Fishing.st, [x, y] = Fishing.tip(); Object.assign(s.hook, { way: 'idle', x, y: y + 12, got: null, aim: null }); },

  /* ---------- the order, in the bubble of the pet ---------- */
  next() {
    const s = Fishing.st;
    s.order = GameRules.fishing.order(s.n, Fishing.hard);
    s.pet = ['idle', 0];
    Fishing.ask();
  },
  ask() {
    const s = Fishing.st, o = s.order;
    s.talk = 0;
    if (!o) return;
    if (o.sum) return Fishing.say('<b class="pf t-m">' + t('game.fishing.sum', { n: o.sum }) + '</b><span class="fssum">' + o.got.map(f => '<b>' + f.n + '</b> + ').join('') + '<i>?</i></span>');
    Fishing.say(o.want.map(w => { const left = GameRules.fishing.left(o, w.kind); return '<span class="fswant' + (left ? '' : ' ok') + '"><span class="vh">' + left + ' × ' + t('game.fish.' + w.kind) + '. </span><b class="pf" aria-hidden="true">' + (left || icon('check')) + '</b>' + sprite('fs_' + w.kind, 4) + '</span>'; }).join(''));
  },
  say(html, seconds) { $('#fs-say').innerHTML = html; if (seconds) Fishing.st.talk = seconds; },

  /* ---------- the fish ---------- */
  /** Fills the lanes at the start. */
  stock() { const s = Fishing.st; for (const l of s.lanes) for (let x = 14 + Math.random() * 60; x < s.c.w - 10; x += 60 + Math.random() * 90) Fishing.hatch(l, x); },
  hatch(l, x) {
    const s = Fishing.st, all = Fishing.water(), boot = s.go && !all.some(f => f.boot) && Math.random() < 0.12;
    l.fish.push({ x, y: l.y, lane: l, ph: Math.random() * 6, ...(boot ? { boot } : s.order ? GameRules.fishing.fish(s.order, Fishing.hard, all) : { kind: FISH[Math.floor(Math.random() * 4)], n: 1 + Math.floor(Math.random() * 9) }) });
    l.gap = 62 + Math.random() * 84;
  },
  swim(dt) {
    const s = Fishing.st, { w } = s.c;
    for (const l of s.lanes) {
      for (const f of l.fish) f.x += l.way * l.v * dt * (f.boot ? 0.7 : 1);
      l.fish = l.fish.filter(f => (l.way > 0 ? f.x < w + 18 : f.x > -18));
      const door = l.way > 0 ? -16 : w + 16;
      if (l.fish.every(f => Math.abs(f.x - door) > l.gap)) Fishing.hatch(l, door);
    }
  },

  /* ---------- the hook ---------- */
  /** Throws the hook to a place of the water; a touch on a fish goes after that fish. */
  cast(x, y) {
    const s = Fishing.st, h = s.hook;
    if (s.over || h.way !== 'idle' || !s.order || y < s.sea - 6) return;
    const near = Fishing.water().map(f => [Math.hypot(f.x - x, (f.y - y) * 1.2), f]).sort((a, b) => a[0] - b[0])[0];
    Object.assign(h, { way: 'out', aim: near && near[0] < 22 ? near[1] : null, to: [x, clamp(y, s.sea + 14, s.c.h - 14)], got: null });
    s.go = true;
    $('#fs-tip').hidden = true;
    Sound.play('tap');
  },
  /** The keyboard: the arrows go from fish to fish, and the space bar casts. */
  key(k) {
    const s = Fishing.st, seen = Fishing.water().filter(f => f.x > 10 && f.x < s.c.w - 10), at = seen.includes(s.pick) ? s.pick : null;
    if (k === 'jump' && at) return Fishing.cast(at.x, at.y);
    const from = at || { x: s.raft + 100, y: s.sea }, side = !at || k === 'up' || k === 'down' ? 'y' : 'x', other = side === 'x' ? 'y' : 'x', sign = at && (k === 'left' || k === 'up') ? -1 : 1;
    const to = seen.filter(f => (f[side] - from[side]) * sign > 3).sort((a, b) => Math.abs(a[side] - from[side]) + 2 * Math.abs(a[other] - from[other]) - Math.abs(b[side] - from[side]) - 2 * Math.abs(b[other] - from[other]))[0];
    if (to) s.pick = to;
  },
  hold(f) { const s = Fishing.st; f.lane.fish = f.lane.fish.filter(x => x !== f); Object.assign(s.hook, { got: f, way: 'back' }); if (s.pick === f) s.pick = null; Sound.play('pop'); Sparks.add(s.parts, f.x, f.y, 8, ['#D5FBF0', '#FFFFFF'], 50); },
  reel(dt) {
    const s = Fishing.st, h = s.hook, tip = Fishing.tip();
    if (h.way === 'idle') { h.x = tip[0]; h.y = tip[1] + 12; return; }
    const alive = h.aim && h.aim.lane.fish.includes(h.aim), to = h.way === 'back' ? [tip[0], tip[1] + 12] : alive ? [h.aim.x + h.aim.lane.way * 11, h.aim.y] : h.to, far = Math.hypot(to[0] - h.x, to[1] - h.y), go = (h.way === 'out' ? 330 : h.got ? 210 : 330) * dt, wet = h.y > s.sea;
    if (far > go) { h.x += (to[0] - h.x) / far * go; h.y += (to[1] - h.y) / far * go; } else { h.x = to[0]; h.y = to[1]; }
    if (wet !== h.y > s.sea) s.rings.push([h.x, 0]);
    if (h.way === 'out') { // it takes the first one it touches; on the easy level, only the one that was chosen
      const touched = Fishing.water().find(f => (alive && !Fishing.hard ? f === h.aim && far <= go : Math.abs(f.x - h.x) < 12 && Math.abs(f.y - h.y) < 9));
      if (touched) Fishing.hold(touched); else if (far <= go) h.way = 'back';
    } else if (far <= go) { const f = h.got; Fishing.rest(); if (f) Fishing.land(f, tip); }
  },
  /** What came out of the water: for the order, or back to the water. */
  land(f, [x, y]) {
    const s = Fishing.st, did = f.boot || !s.order ? 'no' : GameRules.fishing.take(s.order, f);
    if (did === 'no') {
      s.fall.push({ f, x, y: y + 14, vx: 34 + Math.random() * 30, vy: -70 });
      s.pet = ['sad', 1.1];
      Sound.play('wrong');
      return Fishing.say('<b>' + t('game.fishing.no') + '</b>', 1.3);
    }
    s.fall.push({ f, x, y: y + 14, to: [s.raft + 23, s.sea - 24], u: 0 }); // it jumps to the pet
    if (did === 'ok') { s.pet = ['happy', 0.9]; Sound.play('pop'); return Fishing.ask(); }
    s.order = null;
    s.n += 1;
    s.cheer = 1.4;
    s.pet = ['party', 9];
    $('#fs-n').textContent = s.n + '/' + GameRules.fishing.ORDERS;
    Sound.play('star');
    Sparks.add(s.parts, s.raft + 23, s.sea - 40, 18, ['#FFE27A', '#FFFFFF', '#FF9CBC', '#8BDD62'], 90);
    Fishing.say('<b>' + t('game.fishing.ok') + '</b>', 1.4);
  },
  step(dt) {
    const s = Fishing.st, R = GameRules.fishing, before = Math.ceil(s.time), bar = $('#fs-time');
    Fishing.swim(dt);
    Fishing.reel(dt);
    s.cheer = Math.max(0, s.cheer - dt);
    if (s.pet[1] > 0 && (s.pet[1] -= dt) <= 0) s.pet = ['idle', 0];
    for (const f of s.fall) { if (f.to) f.u += dt * 2.2; else { f.vy += 300 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.y > s.sea + 4) { f.gone = true; s.rings.push([f.x, 0]); Sparks.add(s.parts, f.x, s.sea, 8, ['#D5FBF0', '#FFFFFF'], 60); } } }
    s.fall = s.fall.filter(f => !f.gone && !(f.to && f.u >= 1));
    s.rings = s.rings.map(([x, a]) => [x, a + dt]).filter(r => r[1] < 0.6);
    if (s.over) return;
    if (s.talk > 0 && (s.talk -= dt) <= 0) { if (s.order) Fishing.ask(); else if (s.n >= R.ORDERS) return Fishing.end(); else Fishing.next(); }
    if (!s.go) return;
    s.time -= dt;
    bar.style.width = Math.max(0, s.time / R.TIME * 100) + '%';
    if (s.time < 5 && Math.ceil(s.time) < before) { Sound.play('tap'); bar.classList.add('hurry'); }
    if (s.time <= 0) Fishing.end();
  },
  end() {
    const s = Fishing.st, all = s.n >= GameRules.fishing.ORDERS;
    s.over = true;
    setTimeout(() => Play.alive(s.ctx.token) && Play.end('fishing', s.ctx, { win: true, value: s.n, title: t(all ? 'game.fishing.all' : 'game.fishing.end'), big: s.n, label: t('game.orders') }), 500);
  },

  /* ---------- the picture ---------- */
  /** The sky, and what does not move in front of the clouds: painted once per size. */
  paint() {
    const s = Fishing.st, { w, h } = s.c, y = s.sea, layer = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return painter(c.getContext('2d'), w, h); }, sky = layer(), p = layer();
    sky.b(0, y, SKY.day);
    lake(p, y);
    p.s('fs_cabin', w - 62, y + 2);
    p.b(y, h - 8, ['#4CC0B0', '#37A79F', '#288C8D', '#1D7079', '#155767']);
    for (let i = 0; i < 5; i++) { const x = w * (0.1 + i * 0.21); for (let k = 0; k < h - y - 30; k += 2) p.r(x + k * 0.35, y + 6 + k, 7 - k / 40, 1, 'rgba(210,255,240,.07)'); }
    p.o(w * 0.3, h + 4, w * 0.5, 14, '#C9A66B'); p.o(w * 0.85, h + 5, w * 0.42, 17, '#C9A66B'); p.r(0, h - 7, w, 7, '#DDBE84');
    for (let i = 0; i < w / 6; i++) p.r(chance(31, i) * w, h - 7 + chance(32, i) * 6, 2, 1, i % 2 ? '#C9A66B' : '#F0DCAC');
    for (let i = 0, x = 6; x < w; i++, x += 26 + chance(33, i) * 34) { const kind = i % 4; if (kind === 1) p.s('shell', x, h - 2); else if (kind === 3) p.s('starfish', x, h - 1); else for (let k = 0; k < 3; k++) for (let j = 0; j < 12 + k * 5; j++) p.r(x + k * 5 + Math.round(Math.sin(j / 3 + k) * 1.4), h - 6 - j, 2, 1, k % 2 ? '#2FA36B' : '#1F8259'); }
    Object.assign(s, { sky: sky.ctx.canvas, land: p.ctx.canvas });
  },
  /** A fish with its middle at (x, y); the tail moves. On the hard level, with its number. */
  fish(p, f, x, y, right, now) {
    if (f.boot) return p.s('fs_boot', x - 10, y + 11);
    const a = SPRITE['fs_' + f.kind], img = Pixels.image(SPRITE_SHEET.url), wag = calmMotion() ? 0 : Math.round(Math.sin(now / 95 + f.ph)), left = Math.round(x) - 13, top = Math.round(y) - 9;
    if (!img.naturalWidth) return;
    Pixels.blit(p.ctx, img, a.u, a.v, 18, a.h, right ? left + 8 : left, top, 1, right);
    Pixels.blit(p.ctx, img, a.u + 18, a.v, 8, a.h, right ? left : left + 18, top + wag, 1, right);
    if (Fishing.hard) pixelText(p.ctx, f.n, Math.round(x) + (right ? -1 : 2), Math.round(y) + 4);
  },
  draw(dt) {
    const s = Fishing.st, { w, h } = s.c, ctx = s.c.g, p = painter(ctx, w, h), now = PetPlay.now(), y = s.sea, bob = Fishing.bob(), P = s.ctx.P, { hook } = s, calm = calmMotion();
    if (!s.sky && Pixels.image(SPRITE_SHEET.url).naturalWidth) Fishing.paint();
    if (!s.sky) return;
    ctx.drawImage(s.sky, 0, 0);
    fair(p, calm ? 0 : now, w > h ? [w * 0.62, 40, 9] : [w * 0.86, y - 84, 9], [[y - 62, 300, 20], [y - 84, 420, 130]]);
    ctx.drawImage(s.land, 0, 0);
    for (let i = 0; i < 9; i++) { const u = calm ? chance(41, i) : (now / (5200 + i * 700) + chance(41, i)) % 1, bx = chance(42, i) * w + Math.sin(u * 9 + i) * 3, by = h - 12 - u * (h - y - 16); p.o(bx, by, 2, 2, 'rgba(213,251,240,.5)'); p.r(bx - 1, by - 1, 1, 1, '#FFFFFF'); }
    for (const l of s.lanes) for (const f of l.fish) Fishing.fish(p, f, f.x, f.y + (calm ? 0 : Math.sin(now / 500 + f.ph) * 1.5), l.way > 0, now);
    if (hook.way === 'idle' && Fishing.water().includes(s.pick)) { const f = s.pick; for (const a of [-1, 1]) for (const b of [-1, 1]) { p.r(f.x + a * 17 - (a > 0 ? 5 : 0), f.y + b * 12, 6, 2, '#FFE27A'); p.r(f.x + a * 17, f.y + b * 12 - (b > 0 ? 4 : 0), 2, 6, '#FFE27A'); } }
    // the raft, with the sail behind everyone
    const deck = y - 10 + bob;
    p.s('fs_sail', s.raft + 42, y + 4 + bob);
    p.s('fs_raft', s.raft, y + 12 + bob);
    PetPlay.draw(ctx, s.ctx.pet, s.pet[0], now, s.raft + 23, deck, { acc: s.ctx.acc, flip: true });
    PetPlay.kid(ctx, P, s.cheer > 0 ? 'cheer' : 'idle', now, s.raft + 90, deck);
    const tip = Fishing.tip(), hand = s.cheer > 0 ? [s.raft + 107, deck - 28] : [s.raft + 103, deck - 13];
    pixelLine(p, hand[0] - 3, hand[1] + 4, tip[0], tip[1], '#4A2A1C', 3); pixelLine(p, hand[0] - 2, hand[1] + 4, tip[0], tip[1], '#C48A57', 1);
    p.r(hand[0] - 3, hand[1] - 1, 5, 5, '#2E1D29'); p.r(hand[0] - 2, hand[1], 3, 3, LOOK_OPTIONS.skin[(P.look || LOOK_PRESETS[P.avatar]).skin][0]);
    for (let x = -14 + (calm ? 0 : now / 110 % 15); x < w; x += 15) { p.r(x, y + 1, 9, 1, '#D5FBF0'); p.r(x + 6, y + 3, 6, 1, 'rgba(213,251,240,.6)'); }
    for (const [x, a] of s.rings) { const r = 3 + a * 26; p.r(x - r, y + 1, r * 2, 1, '#FFFFFF'); p.r(x - r + 3, y + 3, r * 2 - 6, 1, 'rgba(255,255,255,.7)'); }
    // the line: dark on the sky, light in the water
    const cut = hook.y > y ? (y - tip[1]) / (hook.y - tip[1]) : 1, mx = tip[0] + (hook.x - tip[0]) * cut, my = tip[1] + (hook.y - tip[1]) * cut;
    pixelLine(p, tip[0], tip[1], mx, my, '#4F5B82');
    if (cut < 1) pixelLine(p, mx, my, hook.x, hook.y, '#E9FFF8');
    if (hook.got) Fishing.fish(p, hook.got, hook.x + (hook.got.lane.way > 0 ? -10 : 10), hook.y + 4, hook.got.lane.way > 0, now);
    const hx = Math.round(hook.x), hy = Math.round(hook.y);
    p.r(hx - 1, hy - 1, 3, 3, '#2E1D29'); p.r(hx, hy, 1, 5, '#F4F8FF'); p.r(hx - 3, hy + 5, 3, 1, '#F4F8FF'); p.r(hx - 4, hy + 3, 1, 2, '#F4F8FF'); if (!hook.got) { p.r(hx - 5, hy + 1, 3, 3, '#F0628C'); p.r(hx - 5, hy + 1, 1, 1, '#FFC2D3'); }
    for (const f of s.fall) { const at = f.to ? [f.x + (f.to[0] - f.x) * f.u, f.y + (f.to[1] - f.y) * f.u - Math.sin(f.u * Math.PI) * 26] : [f.x, f.y]; Fishing.fish(p, f.f, at[0], at[1], !f.to, now); }
    s.parts = Sparks.draw(ctx, s.parts, dt);
  },
};
ACTIONS['fs-level'] = d => { Fishing.hard = d.v === 'hard'; Play.restart(); };
GAME.fishing = { id: 'fishing', start: Fishing.start, fit: Fishing.fit, own: true };
