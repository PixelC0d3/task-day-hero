'use strict';
/* RF-JOG-08 · The little snake: it comes out of its hole, eats the fruits from the smallest number to the biggest and goes into the
 * other hole. It waits for the first arrow. Easy: nothing hurts, and it stops at the walls. Hard: three hearts, stones and numbers that jump. */

const SNAKE_HEARTS = 3;
const Snake = {
  st: null,
  hard: false,
  art: {},
  start(root, ctx) {
    root.innerHTML = '<canvas class="gcv"></canvas>' + gameBar(gameLevels('sn-level', [['easy', 'easy'], ['hard', 'hard']], Snake.hard ? 'hard' : 'easy')) +
      '<div class="cnts">' + gameCount('sn-n', 'game.fruits', 0) + gameCount('sn-r', 'game.snake.round', 1) + (Snake.hard ? '<span class="cnt" id="sn-h"></span>' : '') + '</div><div class="glow"></div>' +
      '<div class="snlow">' + gamePlayer('pet', petFigure(ctx.pet, ctx.acc, 'var(--ps)'), false, '<span id="sn-say"></span>') + '<div class="gpad arrows">' + arrowPad() + '</div></div>';
    const s = Snake.st = { root, ctx, cv: $('.gcv', root), c: null, g: null, u: 0, tail: null, turns: [], eaten: 0, hearts: SNAKE_HEARTS, go: false, safe: 0, in: 0, bite: 0, over: false, parts: [], land: null };
    $('#sn-say').textContent = t('game.snake.first'); // the longest text: the board leaves room for it
    Snake.fit();
    Snake.round(1);
    gameKeys(root, ctx.token, (k, down) => { if (down && GameRules.snake.ways[k]) Snake.turn(k); });
    gameSwipe(s.cv, ctx.token, 22, Snake.turn);
    Play.loop(ctx.token, ms => { Snake.tick(ms); Snake.draw(ms / 1000); });
  },
  /** s.k = pixels of the art of each square. */
  fit() {
    const s = Snake.st, { w, h, z, wide } = gameRoom(), W = Math.ceil(w / z), H = Math.ceil(h / z), R = GameRules.snake, top = ($(wide ? '.gbar' : '.cnts', s.root).getBoundingClientRect().bottom - s.root.getBoundingClientRect().top) / z, low = wide ? H - 2 : $('.snlow', s.root).offsetTop / z;
    s.c = { g: gameCanvas(s.cv, W, H, z), w: W, h: H, z };
    s.k = Math.max(10, Math.min(20, Math.floor((W - 8) / R.W), Math.floor((low - top - 8) / R.H)));
    s.x0 = Math.round((W - s.k * R.W) / 2);
    s.y0 = Math.round(top + (low - top - s.k * R.H) / 2);
    s.land = null;
  },
  round(n) {
    const s = Snake.st;
    Object.assign(s, { g: GameRules.snake.round(n, Snake.hard), u: 1, tail: null, turns: [], go: false, in: 0, land: null });
    Snake.hud();
    Snake.say(n > 1 ? '' : 'game.snake.first');
  },
  hud() {
    const s = Snake.st, el = $('#sn-h');
    $('#sn-n').textContent = s.eaten;
    $('#sn-r').textContent = Snake.hard ? s.g.round : s.g.round + '/' + GameRules.snake.ROUNDS;
    if (el) { el.setAttribute('aria-label', t('game.lives', { n: s.hearts })); el.innerHTML = Array.from({ length: SNAKE_HEARTS }, (_, i) => icon('heart_s', i < s.hearts ? '' : 'off')).join(''); }
  },
  /** What the pet says: a text, or the number to eat now. */
  say(key) {
    const s = Snake.st, next = GameRules.snake.next(s.g), text = key ? t(key) : next ? t('game.snake.next', { n: next[2] }) : t('game.snake.hole');
    if ($('#sn-say').textContent !== text) $('#sn-say').textContent = text;
  },
  turn(way) {
    const s = Snake.st;
    if (s.over || s.in) return;
    s.go = true;
    if (s.turns.length < 2 && s.turns[s.turns.length - 1] !== way) s.turns.push(way);
  },
  hurt() {
    const s = Snake.st;
    if (!Snake.hard || s.safe > 0) return false;
    s.hearts -= 1;
    s.safe = 1200;
    Sound.play('wrong');
    Snake.hud();
    if (s.hearts <= 0) Snake.end();
    return true;
  },
  tick(ms) {
    const s = Snake.st, g = s.g, pace = GameRules.snake.speed(g.round, Snake.hard);
    s.safe = Math.max(0, s.safe - ms);
    s.bite = Math.max(0, s.bite - ms);
    if (s.over) return;
    if (s.in) { // it slides into the hole
      s.in += ms;
      while (s.in > 60 && g.body.length > 1) { s.in -= 60; g.body.pop(); s.tail = null; }
      if (g.body.length <= 1 && s.in > 500) { if (!Snake.hard && g.round >= GameRules.snake.ROUNDS) Snake.end(); else Snake.round(g.round + 1); }
      return;
    }
    if (!s.go) return;
    s.u += ms / pace;
    if (s.u < 1) return;
    const tail = g.body[g.body.length - 1], grows = g.grow > 0, did = GameRules.snake.step(g, s.turns.shift() || g.way), head = g.body[0], at = Snake.at(head);
    if (did === 'bump') {
      s.u = 1;
      s.tail = null;
      if (Snake.hurt() && !s.over) { Sparks.add(s.parts, at[0], at[1], 14, ['#FFFFFF', '#FFE27A'], 80); g.grow = Math.min(g.body.length + g.grow, 12); g.body = [g.start]; g.way = 'right'; s.turns = []; s.go = false; }
      return;
    }
    s.u = 0;
    s.tail = grows ? null : tail;
    if (did === 'wrong') { Snake.hurt(); Sound.play('pop'); PetPlay.set($('.gp .petfig', s.root), 'sad', 900); Snake.say(); }
    if (did === 'eat' || did === 'last') {
      s.eaten += 1;
      s.bite = 260;
      Sparks.add(s.parts, at[0], at[1], 12, ['#FF9C86', '#FFE27A', '#FFFFFF'], 75);
      Sound.play(did === 'last' ? 'star' : 'pop');
      PetPlay.set($('.gp .petfig', s.root), 'happy', 700);
      Snake.hud();
      Snake.say();
    }
    if (did === 'in') { s.in = 1; s.u = 1; s.tail = null; Sound.play('star'); Sparks.add(s.parts, at[0], at[1], 18, ['#FFE27A', '#FFFFFF', '#8BDD62'], 90); }
  },
  end() {
    const s = Snake.st;
    s.over = true;
    PetPlay.set($('.gp .petfig', s.root), 'party');
    setTimeout(() => Play.alive(s.ctx.token) && Play.end('snake', s.ctx, { win: true, value: s.eaten, title: t('game.snake.end'), big: s.eaten, label: t('game.fruits') }), 700);
  },
  /** The middle of a square. */
  at: ([x, y]) => { const s = Snake.st; return [s.x0 + (x + 0.5) * s.k, s.y0 + (y + 0.5) * s.k]; },
  /** Something painted once: a disc of the body, or a fruit with its number. */
  once(key, w, h, paint) {
    if (!Snake.art[key]) { const c = document.createElement('canvas'); paint(painter(gameCanvas(c, w, h, 1), w, h)); Snake.art[key] = c; }
    return Snake.art[key];
  },
  disc: (r, color) => Snake.once(r + color, r * 2 + 1, r * 2 + 1, p => { for (let y = -r; y <= r; y++) { const half = Math.round(Math.sqrt(r * r + r * 0.6 - y * y)); p.r(r - half, r + y, half * 2 + 1, 1, color); } }),
  fruit: (n, gold) => Snake.once('fruit' + n + gold, 23, 20, p => {
    p.s(gold ? 'sn_gold' : 'sn_red', 2, 20);
    pixelText(p.ctx, n, 12, 16);
  }),
  garden() {
    const s = Snake.st, { w, h } = s.c, k = s.k, R = GameRules.snake, c = document.createElement('canvas'), bw = k * R.W, bh = k * R.H;
    c.width = w; c.height = h;
    const p = painter(c.getContext('2d'), w, h);
    p.r(0, 0, w, h, '#6DB653');
    for (let i = 0; i < w * h / 170; i++) p.r(chance(91, i) * w, chance(92, i) * h, 2, 1, i % 2 ? '#5AA045' : '#8CCB6A');
    for (let i = 0, y = -4; y < h + 20; y += 25) for (let x = -10; x < w; x += 27, i++) { const luck = chance(93, i); if (luck < 0.5 && (x + 36 < s.x0 || x > s.x0 + bw + 2 || y < s.y0 - 4 || y - 20 > s.y0 + bh)) p.s(luck < 0.16 ? 'bush' : luck < 0.22 ? 'mushrooms' : 'flower', x + luck * 12, y); }
    p.r(s.x0 - 5, s.y0 - 5, bw + 10, bh + 10, '#5E3A2C'); p.r(s.x0 - 4, s.y0 - 4, bw + 8, bh + 8, '#C48A57'); p.r(s.x0 - 4, s.y0 - 4, bw + 8, 1, '#E3B27E'); p.r(s.x0 - 1, s.y0 - 1, bw + 2, bh + 2, '#5E3A2C');
    for (let y = 0; y < R.H; y++) for (let x = 0; x < R.W; x++) p.r(s.x0 + x * k, s.y0 + y * k, k, k, (x + y) % 2 ? '#A5DD7E' : '#97D46E');
    for (let i = 0; i < 40; i++) p.r(s.x0 + 2 + chance(94, i) * (bw - 5), s.y0 + 2 + chance(95, i) * (bh - 5), 1, 2, i % 2 ? '#82C25B' : '#C0EC9A');
    const hole = cell => { const [x, y] = Snake.at(cell); p.o(x, y + 1, k * 0.52, k * 0.42, '#7A4A2A'); p.o(x, y, k * 0.5, k * 0.4, '#C48A57'); p.o(x, y + 1, k * 0.38, k * 0.29, '#3A2218'); };
    hole(s.g.start);
    for (const cell of s.g.stones) { const [x, y] = Snake.at(cell); p.s('sn_stone', x - 9, y + 8); }
    return c;
  },
  draw(dt) {
    const s = Snake.st, { g, k } = s, { w, h } = s.c, ctx = s.c.g, p = painter(ctx, w, h), now = PetPlay.now(), next = GameRules.snake.next(g);
    if (!s.land && Pixels.image(SPRITE_SHEET.url).naturalWidth) s.land = Snake.garden();
    if (s.land) ctx.drawImage(s.land, 0, 0);
    if (g.hole) {
      const [x, y] = Snake.at(g.hole), big = calmMotion() ? 1 : Math.floor(now / 220) % 2;
      p.o(x, y + 1, k * 0.6 + big, k * 0.5 + big, '#FFE27A'); p.o(x, y + 1, k * 0.52, k * 0.42, '#7A4A2A'); p.o(x, y, k * 0.5, k * 0.4, '#C48A57'); p.o(x, y + 1, k * 0.38, k * 0.29, '#3A2218');
      if (!s.in) Pixels.draw(ctx, 'turn', x - 8, y - k - 6 - big * 2);
    }
    for (const f of g.fruits) { // the one to eat now jumps
      const [x, y] = Snake.at(f), hop = f === next && !Snake.hard && !calmMotion() ? Math.round(Math.abs(Math.sin(now / 260)) * 3) : 0;
      p.o(x, y + 7, 6, 1.6, 'rgba(46,60,29,.3)');
      ctx.drawImage(Snake.fruit(f[2], f[2] % 2 ? '' : 'g'), Math.round(x) - 11, Math.round(y) - 12 - hop);
    }
    // the body, from the tail to the head
    const c = g.body.map(Snake.at), mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], u = Math.min(1, s.u), head = c.length > 1 ? mix(c[1], c[0], u) : c[0];
    const line = [head, ...c.slice(1)], r = Math.round(k * 0.33);
    if (s.tail) line.push(mix(Snake.at(s.tail), c[c.length - 1], u));
    const dots = [];
    for (let i = 1, left = 0; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let at = left; at < d; at += 2) dots.push(mix(a, b, at / d)); left = (2 - (d - left) % 2) % 2; }
    if (s.safe <= 0 || Math.floor(now / 90) % 2) {
      const size = i => Math.max(2, Math.round(Math.min(r, 2 + (dots.length - i) * 0.5)));
      const put = (disc, q) => ctx.drawImage(disc, Math.round(q[0]) - (disc.width >> 1), Math.round(q[1]) - (disc.height >> 1));
      for (let i = dots.length - 1; i >= 0; i--) put(Snake.disc(size(i) + 1, '#1F3C78'), dots[i]);
      for (let i = dots.length - 1; i >= 0; i--) { put(Snake.disc(size(i), Math.floor(i / 3) % 3 ? '#3F86DC' : '#FFD84F'), dots[i]); if (size(i) > 3) put(Snake.disc(1, Math.floor(i / 3) % 3 ? '#8CC8F8' : '#FFF3B0'), [dots[i][0] - 1, dots[i][1] - 2]); }
      if (!s.in) {
        const [dx, dy] = GameRules.snake.ways[s.turns[0] || g.way], [x, y] = head.map(Math.round), R2 = r + 2;
        if (Math.floor(now / 300) % 4 === 0 && !s.bite) p.r(x + dx * (R2 + 2) - (dx ? 1 : 0), y + dy * (R2 + 2) - (dy ? 1 : 0), dx ? 4 : 2, dy ? 4 : 2, '#F0628C');
        put(Snake.disc(R2 + 1, '#1F3C78'), [x, y]); put(Snake.disc(R2, '#3F86DC'), [x, y]); put(Snake.disc(2, '#8CC8F8'), [x - 2, y - 3]);
        for (const side of [-1, 1]) { const ex = x + dx * 2 + (dy ? side * 3 : 0), ey = y + dy * 2 + (dx ? side * 3 : 0); put(Snake.disc(2, '#FFFFFF'), [ex, ey]); p.r(ex + dx, ey + dy, 2, 2, '#2E1D29'); }
        if (s.bite) p.o(x + dx * 5, y + dy * 5, 2, 2, '#7A1F33');
      }
    }
    s.parts = Sparks.draw(ctx, s.parts, dt);
  },
};
ACTIONS['sn-level'] = d => { Snake.hard = d.v === 'hard'; Play.restart(); };
GAME.snake = { id: 'snake', start: Snake.start, fit: Snake.fit, own: true };
