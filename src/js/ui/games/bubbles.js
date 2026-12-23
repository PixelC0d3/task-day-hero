'use strict';
/* RF-JOG-05 · Bubble pop at bath time: bubbles with treats rise; a tap pops them (+1, the golden ones +3). 40 seconds, no way
 * to lose, so even the little ones can play. The companion jumps in the tub on every pop. */

const BUBBLE_ITEMS = ['heart', 'bone_treat', 'fruit_treat', 'paw', 'special_treat'];
const BUBBLE_TIME = 40;
const Bubbles = {
  st: null,
  skins: {},
  start(root, ctx) {
    root.innerHTML = '<canvas class="gcv"></canvas>' + gameBar(gameCount('bb-score', 'game.score', 0) + '<span class="cnt time"><small>' + t('game.time') + '</small><span class="bar"><b id="bb-time" style="width:100%"></b></span></span>') +
      '<p class="bubble gtip">' + t('game.bubbles.tip') + '</p>';
    const cv = $('.gcv', root);
    const s = Bubbles.st = { ctx, cv, c: null, list: [], parts: [], score: 0, time: BUBBLE_TIME, spawn: 0, hop: -9999, wait: GAME_WAIT, over: false };
    Bubbles.fit();
    cv.addEventListener('pointerdown', e => {
      if (s.over || !Play.alive(ctx.token)) return;
      const r = cv.getBoundingClientRect();
      Bubbles.tap((e.clientX - r.left) / s.c.z, (e.clientY - r.top) / s.c.z);
    });
    Play.loop(ctx.token, ms => { Bubbles.step(ms / 1000); Bubbles.draw(ms / 1000); });
  },
  fit() {
    const s = Bubbles.st, { w, h, z } = gameRoom(), W = Math.ceil(w / z), H = Math.ceil(h / z);
    s.c = { g: gameCanvas(s.cv, W, H, z), w: W, h: H, z };
  },
  step(dt) {
    const s = Bubbles.st, { w, h } = s.c;
    if (s.wait > 0) { s.wait -= dt; return; }
    if (s.over) return;
    const before = Math.ceil(s.time);
    s.time -= dt;
    const bar = $('#bb-time');
    if (bar) bar.style.width = Math.max(0, s.time / BUBBLE_TIME * 100) + '%';
    if (s.time < 5 && Math.ceil(s.time) < before) { Sound.play('tap'); if (bar) bar.classList.add('hurry'); }
    if (s.time <= 0) {
      s.over = true;
      const n = s.score;
      setTimeout(() => Play.alive(s.ctx.token) && Play.end('bubbles', s.ctx, { win: true, value: n, title: t('game.bubbles.end'), big: formatNumber(n), label: t('game.score') }), 400);
      return;
    }
    const busy = 1 - s.time / BUBBLE_TIME; // more and faster bubbles as the time goes
    s.spawn -= dt;
    if (s.spawn <= 0) {
      s.spawn = 0.75 - busy * 0.4;
      const r = 13 + Math.floor(Math.random() * 7);
      s.list.push({ x: r + 4 + Math.random() * (w - 2 * r - 8), y: h + r, r, vy: (45 + Math.random() * 35 + busy * 60) * h / 560, ph: Math.random() * 6, gold: Math.random() < 0.12, item: BUBBLE_ITEMS[Math.floor(Math.random() * BUBBLE_ITEMS.length)] });
    }
    for (const b of s.list) { b.y -= b.vy * dt; b.ph += dt * 2.2; }
    s.list = s.list.filter(b => b.y > -b.r);
  },
  tap(x, y) {
    const s = Bubbles.st;
    // the top bubble under the finger, with a little extra room for small fingers
    for (let i = s.list.length - 1; i >= 0; i--) {
      const b = s.list[i], bx = b.x + Math.sin(b.ph) * 3;
      if (Math.hypot(x - bx, y - b.y) > b.r + 5) continue;
      s.list.splice(i, 1);
      const pts = b.gold ? 3 : 1, r = s.cv.getBoundingClientRect(), z = s.c.z;
      s.score += pts;
      $('#bb-score').textContent = s.score;
      Sparks.add(s.parts, bx, b.y, b.gold ? 18 : 11, b.gold ? ['#FFE792', '#FFC53D', '#FFFFFF'] : ['#FFFFFF', '#8FDCF5', '#CDF3FF'], b.gold ? 95 : 70);
      floatText({ left: r.left + bx * z, top: r.top + (b.y - 8) * z, width: 0, height: 0 }, '+' + pts + (b.gold ? icon('crown') : ''));
      if (PetPlay.now() - s.hop > 460) s.hop = PetPlay.now();
      Sound.play(b.gold ? 'star' : 'pop');
      return;
    }
  },
  /** A bubble of r pixels, painted once. */
  skin(r, gold) {
    const key = r + (gold ? 'g' : '');
    if (!Bubbles.skins[key]) {
      const c = Bubbles.skins[key] = document.createElement('canvas'), n = r * 2 + 1, g = gameCanvas(c, n, n, 1);
      const [line, rim, body] = gold ? ['#C97A17', '#FFF3B0', 'rgba(255,205,80,.5)'] : ['#3A87C8', '#E8FAFF', 'rgba(175,228,255,.5)'];
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        if (d > r + 0.3) continue;
        const shine = (d > r - 5 && d < r - 2.4 && x + y < -r * 0.95) || Math.hypot(x - r * 0.52, y - r * 0.52) < 1.3;
        g.fillStyle = shine ? '#FFFFFF' : d > r - 0.7 ? line : d > r - 1.7 ? rim : body;
        g.fillRect(x + r, y + r, 1, 1);
      }
    }
    return Bubbles.skins[key];
  },
  draw(dt) {
    const s = Bubbles.st, { g, w, h } = s.c, now = PetPlay.now(), c = Math.round(w / 2);
    Scenery.paint(g, 'g_bubbles', w, h, now);
    const jump = now - s.hop;
    PetPlay.draw(g, s.ctx.pet, s.over ? 'party' : jump < 600 ? 'happy' : 'idle', jump < 600 && !s.over ? jump : now, c, h - 33, { acc: s.ctx.acc });
    Pixels.draw(g, 'tub', c - 57, h - 46);
    for (const b of s.list) {
      const x = Math.round(b.x + Math.sin(b.ph) * 3), y = Math.round(b.y), name = b.gold ? 'crown' : b.item, it = SPRITE[name];
      g.drawImage(Bubbles.skin(b.r, b.gold), x - b.r, y - b.r);
      Pixels.draw(g, name, x - it.w / 2, y - it.h / 2);
    }
    s.parts = Sparks.draw(g, s.parts, dt);
  },
};
GAME.bubbles = { id: 'bubbles', start: Bubbles.start, fit: Bubbles.fit, own: true, action: true };
