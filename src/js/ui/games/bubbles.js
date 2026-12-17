'use strict';
/* RF-JOG-05 · Bubble pop: bubbles with treats rise; a tap pops them (+1, the golden ones +3). 40 seconds, no way to lose,
 * so even the little ones can play. The companion jumps at the bottom on every pop. */

const BUBBLE_ITEMS = ['heart', 'bone_treat', 'fruit_treat', 'paw', 'special_treat'];
const BUBBLE_TIME = 40;
const Bubbles = {
  st: null,
  start(root, ctx) {
    root.innerHTML = '<div class="gbar"><span>' + t('game.score') + ' <b id="bb-score">0</b></span><span class="gtime"><i id="bb-time" style="width:100%"></i></span></div><div class="bbwrap"></div>' +
      '<p class="sub ctr">' + t('game.bubbles.tip') + '</p>';
    const wrap = root.querySelector('.bbwrap');
    const w = Math.min(560, wrap.clientWidth || 340), h = Math.round(Math.min(Math.max(window.innerHeight - 250, 320), 560));
    const c = gameCanvas(wrap, w, h, 'bbcv');
    const s = Bubbles.st = { ctx, c, list: [], parts: [], texts: [], score: 0, time: BUBBLE_TIME, spawn: 0, hop: 0, last: 0, over: false };
    BUBBLE_ITEMS.concat(ctx.pet).forEach(spriteImage);
    c.cv.addEventListener('pointerdown', e => {
      if (s.over || !Play.alive(ctx.token)) return;
      const r = c.cv.getBoundingClientRect();
      Bubbles.tap(e.clientX - r.left, e.clientY - r.top);
    });
    const frame = now => {
      if (!Play.alive(ctx.token) || Bubbles.st !== s) return;
      const dt = Math.min(0.05, s.last ? (now - s.last) / 1000 : 0);
      s.last = now;
      Bubbles.step(dt);
      Bubbles.draw();
      if (!s.over) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },
  step(dt) {
    const s = Bubbles.st, { w, h } = s.c;
    s.time -= dt;
    const timeBar = $('#bb-time');
    if (timeBar) timeBar.style.width = Math.max(0, s.time / BUBBLE_TIME * 100) + '%';
    if (s.time <= 0 && !s.over) {
      s.over = true;
      const n = s.score;
      setTimeout(() => Play.alive(s.ctx.token) && Play.end('bubbles', s.ctx, { win: true, value: n, title: t('game.bubbles.end'), text: tn('game.points', n) }), 400);
      return;
    }
    const busy = 1 - s.time / BUBBLE_TIME; // more and faster bubbles as the time goes
    s.spawn -= dt;
    if (s.spawn <= 0) {
      s.spawn = 0.75 - busy * 0.4;
      const r = 24 + Math.random() * 14;
      s.list.push({ x: r + Math.random() * (w - 2 * r), y: h + r, r, vy: 45 + Math.random() * 35 + busy * 60, ph: Math.random() * 6, gold: Math.random() < 0.12, item: BUBBLE_ITEMS[Math.floor(Math.random() * BUBBLE_ITEMS.length)] });
    }
    for (const b of s.list) { b.y -= b.vy * dt; b.ph += dt * 2.2; }
    s.list = s.list.filter(b => b.y > -b.r);
    for (const p of s.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; }
    s.parts = s.parts.filter(p => p.life > 0);
    for (const tx of s.texts) { tx.y -= 40 * dt; tx.life -= dt; }
    s.texts = s.texts.filter(tx => tx.life > 0);
    s.hop = Math.max(0, s.hop - dt * 3);
  },
  tap(x, y) {
    const s = Bubbles.st;
    // the top bubble under the finger, with a little extra room for small fingers
    for (let i = s.list.length - 1; i >= 0; i--) {
      const b = s.list[i], bx = b.x + Math.sin(b.ph) * 6;
      if (Math.hypot(x - bx, y - b.y) > b.r + 10) continue;
      s.list.splice(i, 1);
      const pts = b.gold ? 3 : 1;
      s.score += pts;
      $('#bb-score').textContent = s.score;
      for (let k = 0; k < 10; k++) {
        const a = Math.PI * 2 * k / 10;
        s.parts.push({ x: bx, y: b.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120 - 40, life: 0.45, gold: b.gold });
      }
      s.texts.push({ x: bx, y: b.y, n: '+' + pts, life: 0.8 });
      s.hop = 1;
      Sound.play(b.gold ? 'star' : 'pop');
      return;
    }
  },
  draw() {
    const s = Bubbles.st, { g, w, h } = s.c;
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#CDEFF7');
    sky.addColorStop(1, '#F3FBFF');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#BFE3B9';
    g.fillRect(0, h - 26, w, 26);
    for (const b of s.list) {
      const x = b.x + Math.sin(b.ph) * 6;
      g.beginPath();
      g.arc(x, b.y, b.r, 0, Math.PI * 2);
      g.fillStyle = b.gold ? 'rgba(247,183,51,.35)' : 'rgba(255,255,255,.45)';
      g.fill();
      g.lineWidth = 2.5;
      g.strokeStyle = b.gold ? '#E0A21E' : 'rgba(47,116,198,.55)';
      g.stroke();
      drawSprite(g, b.gold ? 'star' : b.item, x, b.y + b.r * 0.45, b.gold ? 3 : 2.5);
      g.beginPath();
      g.arc(x - b.r * 0.38, b.y - b.r * 0.4, b.r * 0.18, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,.9)';
      g.fill();
    }
    for (const p of s.parts) {
      g.globalAlpha = Math.max(0, p.life / 0.45);
      g.fillStyle = p.gold ? '#F2B632' : '#7FC8E8';
      g.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    g.globalAlpha = 1;
    g.font = 'bold 22px ui-rounded, sans-serif';
    g.textAlign = 'center';
    for (const tx of s.texts) {
      g.globalAlpha = Math.min(1, tx.life * 2);
      g.lineWidth = 4;
      g.strokeStyle = '#fff';
      g.strokeText(tx.n, tx.x, tx.y);
      g.fillStyle = '#8A5A00';
      g.fillText(tx.n, tx.x, tx.y);
    }
    g.globalAlpha = 1;
    drawSprite(g, s.ctx.pet, w / 2, h - 10 - Math.sin(s.hop * Math.PI) * 26, 4);
  },
};
GAME.bubbles = { id: 'bubbles', start: Bubbles.start };
