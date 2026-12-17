'use strict';
/* RF-JOG-05 · Pet volleyball on the beach: the kid's companion (left) against another pet (right). The ball must not touch
 * the sand on your side; the first to 5 points wins. Hold ◀ ▶ to walk and ⤒ to jump (or the arrow keys and space). */

const VB = { W: 320, H: 270, G: 240, NET: 160, NET_TOP: 180, PR: 28, BR: 9, WIN: 5 };
const VB_HOME = [VB.W * 0.22, VB.W * 0.78];
const Volley = {
  st: null,
  start(root, ctx) {
    root.innerHTML = '<div class="gbar"><span class="gwho">' + faceBadge(ctx.P) + '<b id="vb-a">0</b></span><span class="sub">' + t('game.volley.to', { n: VB.WIN }) + '</span>' +
      '<span class="gwho"><b id="vb-b">0</b><span id="vb-rival"></span></span></div><div class="vbwrap"></div>' +
      '<div class="gpad">' + padBtn('left', '◀', 'game.key.left') + padBtn('jump', '▲', 'game.key.jump') + padBtn('right', '▶', 'game.key.right') + '</div>' +
      '<div class="seg mt" role="group" aria-label="' + t('game.level') + '">' + ['easy', 'hard'].map(k => '<button data-act="vb-level" data-v="' + k + '" aria-pressed="' + (Volley.hard === (k === 'hard')) + '">' + t('game.' + k) + '</button>').join('') + '</div>';
    const wrap = root.querySelector('.vbwrap');
    const w = Math.min(560, wrap.clientWidth || 340);
    const c = gameCanvas(wrap, w, Math.round(w * VB.H / VB.W), 'vbcv');
    const others = PETS.map(p => p.id).filter(id => id !== ctx.pet);
    const rival = others[Math.floor(Math.random() * others.length)];
    root.querySelector('#vb-rival').innerHTML = petFigure(rival, null, 2);
    [ctx.pet, rival].forEach(spriteImage);
    const s = Volley.st = {
      ctx, c, k: w / VB.W, rival, keys: {}, score: [0, 0], pause: 0, msg: '', over: false, acc: 0, last: 0,
      p: [{ x: VB_HOME[0], y: VB.G, vx: 0, vy: 0 }, { x: VB_HOME[1], y: VB.G, vx: 0, vy: 0 }], ball: null,
    };
    Volley.serve(0);
    gameKeys(root, ctx.token, (k, down) => { s.keys[k === 'up' ? 'jump' : k] = down; });
    const frame = now => {
      if (!Play.alive(ctx.token) || Volley.st !== s) return;
      s.acc += Math.min(100, s.last ? now - s.last : 0);
      s.last = now;
      while (s.acc >= 1000 / 60) { s.acc -= 1000 / 60; if (!ui.modal) Volley.step(); }
      Volley.draw();
      if (!s.over) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },
  hard: false,
  /** The ball falls over the head of who serves. */
  serve(side) {
    const s = Volley.st;
    s.p[0].x = VB_HOME[0]; s.p[1].x = VB_HOME[1];
    s.ball = { x: VB_HOME[side], y: 70, vx: 0, vy: 0 };
  },
  step() {
    const s = Volley.st;
    if (s.pause > 0) {
      s.pause -= 1;
      if (s.pause === 0 && !s.over) { s.msg = ''; Volley.serve(s.lastPoint); }
      return;
    }
    // the kid's pet
    const me = s.p[0];
    me.vx = (s.keys.left ? -3.4 : 0) + (s.keys.right ? 3.4 : 0);
    if (s.keys.jump && me.y >= VB.G) me.vy = -8.6;
    Volley.ai();
    for (let i = 0; i < 2; i++) {
      const p = s.p[i];
      p.x += p.vx;
      p.vy += 0.55;
      p.y = Math.min(VB.G, p.y + p.vy);
      if (p.y >= VB.G) p.vy = 0;
      const lo = i ? VB.NET + 3 + VB.PR : VB.PR, hi = i ? VB.W - VB.PR : VB.NET - 3 - VB.PR;
      p.x = Math.max(lo, Math.min(hi, p.x));
    }
    const b = s.ball;
    b.vy += 0.22;
    b.x += b.vx;
    b.y += b.vy;
    for (const p of s.p) Volley.hit(b, p);
    if (b.x < VB.BR) { b.x = VB.BR; b.vx = Math.abs(b.vx) * 0.9; }
    if (b.x > VB.W - VB.BR) { b.x = VB.W - VB.BR; b.vx = -Math.abs(b.vx) * 0.9; }
    // the net: from above it bounces up, from the side it bounces back
    if (Math.abs(b.x - VB.NET) < 3 + VB.BR && b.y + VB.BR > VB.NET_TOP) {
      if (b.y < VB.NET_TOP && b.vy > 0) { b.y = VB.NET_TOP - VB.BR; b.vy = -Math.abs(b.vy) * 0.7; } else { b.x = b.x < VB.NET ? VB.NET - 3 - VB.BR : VB.NET + 3 + VB.BR; b.vx = -b.vx * 0.7; }
    }
    if (b.y + VB.BR >= VB.G) Volley.point(b.x < VB.NET ? 1 : 0);
  },
  hit(b, p) {
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
    if (d >= VB.PR + VB.BR || dy > 0 || d === 0) return;
    const nx = dx / d, ny = dy / d;
    b.x = p.x + nx * (VB.PR + VB.BR);
    b.y = p.y + ny * (VB.PR + VB.BR);
    const rel = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny;
    if (rel >= 0) return;
    b.vx -= 2 * rel * nx;
    b.vy -= 2 * rel * ny;
    b.vx = b.vx * 0.8 + p.vx * 0.5 + nx * 2;
    b.vy = Math.min(b.vy, -6); // every touch sends the ball up, so the rallies last
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 10) { b.vx *= 10 / sp; b.vy *= 10 / sp; }
    Sound.play('pop');
  },
  /** The other pet walks to where the ball will fall, a little to its right, and jumps when the ball is close. */
  ai() {
    const s = Volley.st, p = s.p[1], b = s.ball;
    let target = VB_HOME[1];
    if (b.x > VB.NET - 40 || b.vx > 0) {
      let x = b.x, y = b.y, vx = b.vx, vy = b.vy;
      for (let n = 0; n < 240 && y < VB.G - VB.PR; n++) { vy += 0.22; x += vx; y += vy; if (x < VB.BR || x > VB.W - VB.BR) vx = -vx; }
      if (x > VB.NET) target = x + 9;
    }
    const speed = Volley.hard ? 3.3 : 2.4;
    p.vx = Math.abs(p.x - target) < 4 ? 0 : Math.sign(target - p.x) * speed;
    const near = Math.abs(b.x - p.x) < 34 && b.y < p.y - 40 && b.y > p.y - 120 && b.vy > -1;
    if (near && p.y >= VB.G && Math.random() < (Volley.hard ? 0.25 : 0.06)) p.vy = -8.4;
  },
  point(side) {
    const s = Volley.st;
    s.score[side] += 1;
    s.lastPoint = side;
    $('#vb-a').textContent = s.score[0];
    $('#vb-b').textContent = s.score[1];
    s.msg = side === 0 ? t('game.volley.you') : t('game.volley.pet', { Pet: petWithArticle(s.rival, true) });
    s.pause = 70;
    s.ball.y = VB.G - VB.BR;
    s.ball.vx = s.ball.vy = 0;
    Sound.play(side === 0 ? 'star' : 'wrong');
    if (side === 0) burst(s.c.cv, 10);
    if (s.score[side] >= VB.WIN) {
      s.over = true;
      const P = s.ctx.P, text = esc(P.name) + ' ' + s.score[0] + ' × ' + s.score[1] + ' ' + t('pet.' + s.rival);
      setTimeout(() => Play.alive(s.ctx.token) && Play.end('volley', s.ctx, { win: side === 0, title: side === 0 ? t('game.win') : t('game.lose', { Pet: petWithArticle(s.rival, true) }), text }), 900);
    }
  },
  draw() {
    const s = Volley.st, g = s.c.g, dpr = Math.min(3, window.devicePixelRatio || 1);
    g.setTransform(dpr * s.k, 0, 0, dpr * s.k, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, VB.G);
    sky.addColorStop(0, '#9FD8F0');
    sky.addColorStop(1, '#E6F6FB');
    g.fillStyle = sky;
    g.fillRect(0, 0, VB.W, VB.G);
    g.fillStyle = '#F3DDA6';
    g.fillRect(0, VB.G, VB.W, VB.H - VB.G);
    g.fillStyle = '#E2C584';
    for (let x = 6; x < VB.W; x += 22) g.fillRect(x, VB.G + 8 + (x % 3) * 5, 4, 2);
    g.fillStyle = '#FFF4C2';
    g.beginPath(); g.arc(VB.W - 40, 36, 18, 0, Math.PI * 2); g.fill();
    // net
    g.fillStyle = '#7A5A3A';
    g.fillRect(VB.NET - 3, VB.NET_TOP, 6, VB.G - VB.NET_TOP);
    g.fillStyle = '#fff';
    g.fillRect(VB.NET - 4, VB.NET_TOP - 3, 8, 5);
    // players: the kid's pet looks right (the sheets look left), with a soft shadow
    s.p.forEach((p, i) => {
      g.fillStyle = 'rgba(0,0,0,.12)';
      g.beginPath(); g.ellipse(p.x, VB.G + 2, 22 * (1 - (VB.G - p.y) / 200), 4, 0, 0, Math.PI * 2); g.fill();
      drawSprite(g, i ? s.rival : s.ctx.pet, p.x, p.y + 1, 2.7, i === 0);
    });
    // ball
    const b = s.ball;
    g.fillStyle = 'rgba(0,0,0,.12)';
    g.beginPath(); g.ellipse(b.x, VB.G + 2, 7, 2.5, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(b.x, b.y, VB.BR, 0, Math.PI * 2);
    g.fillStyle = '#fff'; g.fill();
    g.lineWidth = 2; g.strokeStyle = '#2B2420'; g.stroke();
    g.beginPath(); g.arc(b.x - 4, b.y, VB.BR - 2, -0.9, 0.9); g.strokeStyle = '#F2B632'; g.stroke();
    g.beginPath(); g.arc(b.x + 4, b.y, VB.BR - 2, Math.PI - 0.9, Math.PI + 0.9); g.strokeStyle = '#2F74C6'; g.stroke();
    if (s.msg) {
      g.font = 'bold 20px ui-rounded, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 5; g.strokeStyle = '#fff'; g.strokeText(s.msg, VB.W / 2, 80);
      g.fillStyle = '#2B2420'; g.fillText(s.msg, VB.W / 2, 80);
    }
  },
};
ACTIONS['vb-level'] = d => { Volley.hard = d.v === 'hard'; Play.restart(); };
GAME.volley = { id: 'volley', start: Volley.start };
