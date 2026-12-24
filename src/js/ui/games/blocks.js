'use strict';
/* RF-JOG-04 · Falling blocks over the city: turn and fit the pieces to fill rows. A light outline shows where the piece will
 * land, the speed grows every 8 rows, and the companion cheers on each row. Buttons, swipes or the keyboard. */

/* light, main and dark of each shape */
const BLOCK_COLORS = [null, ['#A5F3E4', '#35BFAE', '#187A78'], ['#FFF0A0', '#FFC53D', '#C97A17'], ['#DFB9FF', '#A765E0', '#6A35A0'], ['#CDF7A6', '#6CC552', '#35803C'],
  ['#FFC3D5', '#F0628C', '#A92F5E'], ['#B5E2FF', '#4C9BEA', '#2A5BAE'], ['#FFD9AC', '#F58A3C', '#B5521C']];
const Blocks = {
  st: null,
  start(root, ctx) {
    const R = GameRules.blocks;
    root.innerHTML = gameBar(gameCount('bk-score', 'game.score', 0) + gameCount('bk-lines', 'game.lines', 0) + gameCount('bk-level', 'game.level', 1)) +
      '<div class="bkrow"><div class="bkbox"><canvas></canvas></div><div class="bkside"><div class="bknext"><small>' + t('game.next') + '</small><canvas></canvas></div>' + petFigure(ctx.pet, ctx.acc, 'var(--ps)') + '</div></div>' +
      '<div class="gpad">' + padBtn('left', 'go', 'game.key.left', 'sky') + padBtn('up', 'spin', 'game.key.turn', 'rose') + padBtn('right', 'go', 'game.key.right', 'sky') +
      padBtn('down', 'go', 'game.key.down', 'sky') + padBtn('jump', 'land', 'game.key.drop', 'gold') + '</div>';
    const s = Blocks.st = { root, ctx, cv: $('.bkbox canvas', root), pet: $('.petfig', root), parts: [], board: R.empty(R.W, R.H), bag: [], cur: null, next: null, score: 0, lines: 0, level: 1, acc: 0, fast: false, over: false, wait: GAME_WAIT * 1000, flash: [] };
    s.next = Blocks.take();
    Blocks.fit();
    Blocks.spawn();
    gameKeys(root, ctx.token, Blocks.key, { left: 130, right: 130 });
    Blocks.swipes(s.cv);
    Play.loop(ctx.token, ms => {
      if (s.wait > 0) s.wait -= ms;
      else if (!s.over) {
        s.acc += ms;
        if (s.acc >= (s.fast ? 45 : R.speed(s.level))) { s.acc = 0; Blocks.fall(); }
      }
      Blocks.draw(ms / 1000);
    });
  },
  /** The biggest square that leaves room for the buttons and for the side with the next piece and the pet. */
  fit() {
    const s = Blocks.st, R = GameRules.blocks, { w, h, z, wide } = gameRoom();
    const tall = !wide && h >= 740, side = wide ? 480 : 42 * z + 24;
    s.root.classList.toggle('tall', tall);
    const below = wide ? 28 : $('.gpad', s.root).offsetHeight + 20;
    s.cell = Math.max(7, Math.floor(Math.min((w - side) / R.W, (h - 64 - below) / R.H) / z));
    s.z = z;
    const pet = $('.bkside .fig', s.root).style, back = !wide && +pet.getPropertyValue('--r'); // a cape or wings would go past the edge of a phone
    pet.setProperty('--s', back ? 'calc(var(--ps)*.75)' : 'var(--ps)');
    pet.left = back ? -back + 'px' : '';
    s.w = s.cell * R.W; s.h = s.cell * R.H;
    s.g = gameCanvas(s.cv, s.w, s.h, z);
    s.n = gameCanvas($('.bknext canvas', s.root), 38, 24, z);
    s.shown = '';
  },
  take() {
    const s = Blocks.st;
    if (!s.bag.length) s.bag = GameRules.blocks.bag();
    return s.bag.pop();
  },
  spawn() {
    const s = Blocks.st, R = GameRules.blocks;
    s.cur = R.piece(s.next, R.W);
    s.next = Blocks.take();
    if (!R.fits(s.board, s.cur)) {
      s.over = true;
      const score = s.score;
      setTimeout(() => Play.alive(s.ctx.token) && Play.end('blocks', s.ctx, { win: true, value: score, title: t('game.blocks.over'), big: formatNumber(score), label: t('game.score'), text: tn('game.rows', s.lines) }), 700);
    }
  },
  move(dx, dy) {
    const s = Blocks.st, q = Object.assign({}, s.cur, { x: s.cur.x + dx, y: s.cur.y + dy });
    if (!GameRules.blocks.fits(s.board, q)) return false;
    s.cur = q;
    return true;
  },
  fall() {
    const s = Blocks.st, R = GameRules.blocks;
    if (Blocks.move(0, 1)) return;
    s.board = R.lock(s.board, s.cur);
    const full = s.board.map((r, y) => (r.every(Boolean) ? y : -1)).filter(y => y >= 0), rows = s.board;
    const c = R.clear(s.board);
    s.board = c.board;
    if (c.lines) {
      const won = R.points(c.lines, s.level), level = s.level;
      s.lines += c.lines;
      s.score += won;
      s.level = 1 + Math.floor(s.lines / 8);
      s.flash = full.map(y => ({ y, life: 1 }));
      for (const y of full) rows[y].forEach((v, x) => Sparks.add(s.parts, (x + 0.5) * s.cell, (y + 0.5) * s.cell, 3, BLOCK_COLORS[v], 60));
      Sound.play(c.lines > 1 ? 'approve' : 'star');
      const r = s.cv.getBoundingClientRect();
      floatText({ left: r.left, width: r.width, top: r.top + full[0] * s.cell * s.z - 20 }, s.level > level ? t('game.level') + ' ' + s.level + '!' : '+' + formatNumber(won));
      ['score', 'lines', 'level'].forEach(k => { const el = $('#bk-' + k); if (el) el.textContent = formatNumber(s[k]); });
      s.pet._base = null;
      PetPlay.set(s.pet, c.lines > 1 ? 'party' : 'happy', c.lines > 1 ? 1800 : 1300);
    } else Sound.play('tap');
    // worried while the pile is high
    const top = s.board.findIndex(r => r.some(Boolean)), mood = top >= 0 && top < 6 ? 'sad' : 'idle';
    if (s.pet._base) s.pet._base = mood; else if (s.pet.dataset.st !== mood) PetPlay.set(s.pet, mood);
    Blocks.spawn();
  },
  key(k, down) {
    const s = Blocks.st;
    if (s && k === 'down' && !down) s.fast = false; // also behind a sheet
    if (!s || s.over || ui.modal) return;
    if (k === 'down') { s.fast = down; return; }
    if (!down) return;
    if (k === 'left' || k === 'right') Blocks.move(k === 'left' ? -1 : 1, 0);
    else if (k === 'up') { const q = GameRules.blocks.turn(s.board, s.cur); if (q) s.cur = q; }
    else if (k === 'jump') {
      while (Blocks.move(0, 1));
      s.acc = 9999;
      s.wait = 0;
      if (s.cv.animate && !calmMotion()) s.cv.parentNode.animate([{ transform: 'translateY(' + 2 * s.z + 'px)' }, { transform: 'none' }], 110);
    }
  },
  /** Swipe sideways to move, tap to turn, swipe down quickly to drop. */
  swipes(cv) {
    let start = null;
    cv.addEventListener('pointerdown', e => { start = { x: e.clientX, y: e.clientY, lx: e.clientX, at: Date.now(), moved: false }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!start) return;
      const step = Blocks.st.cell * Blocks.st.z;
      while (Math.abs(e.clientX - start.lx) >= step) { const d = Math.sign(e.clientX - start.lx); Blocks.key(d < 0 ? 'left' : 'right', true); start.lx += d * step; start.moved = true; }
    });
    cv.addEventListener('pointerup', e => {
      if (!start) return;
      const dy = e.clientY - start.y, quick = Date.now() - start.at < 300;
      if (!start.moved && dy > 50 && quick) Blocks.key('jump', true);
      else if (!start.moved && Math.abs(dy) < 12 && quick) Blocks.key('up', true);
      start = null;
    });
  },
  cellAt(g, x, y, a, color, ghost) {
    const [hi, main, lo] = BLOCK_COLORS[color], r = (c, dx, dy, w, h) => { g.fillStyle = c; g.fillRect(x + dx, y + dy, w, h); };
    if (ghost) {
      g.globalAlpha = 0.65;
      r(hi, 1, 1, a - 2, 1); r(hi, 1, a - 2, a - 2, 1); r(hi, 1, 1, 1, a - 2); r(hi, a - 2, 1, 1, a - 2);
      g.globalAlpha = 0.12;
      r(hi, 2, 2, a - 4, a - 4);
      g.globalAlpha = 1;
      return;
    }
    r('#1A1230', 0, 0, a, a);
    r(lo, 1, 1, a - 2, a - 2);
    r(hi, 1, 1, a - 3, a - 3);
    r(main, 2, 2, a - 4, a - 4);
    if (a > 9) { r(hi, 3, 3, 2, 1); r(hi, 3, 3, 1, 2); r(lo, 3, a - 3, a - 5, 1); }
  },
  draw(dt) {
    const s = Blocks.st, { g, w, h, cell } = s, R = GameRules.blocks;
    for (let x = 0; x < R.W; x++) { g.fillStyle = x % 2 ? '#2B2149' : '#30264F'; g.fillRect(x * cell, 0, cell, h); }
    s.board.forEach((row, y) => row.forEach((v, x) => { if (v) Blocks.cellAt(g, x * cell, y * cell, cell, v); }));
    if (s.cur && !s.over) {
      let gy = s.cur.y;
      while (R.fits(s.board, Object.assign({}, s.cur, { y: gy + 1 }))) gy += 1;
      const each = (y0, ghost) => s.cur.m.forEach((r, y) => r.forEach((v, x) => { if (v && y0 + y >= 0) Blocks.cellAt(g, (s.cur.x + x) * cell, (y0 + y) * cell, cell, s.cur.color, ghost); }));
      each(gy, true);
      each(s.cur.y, false);
    }
    for (const f of s.flash) { g.fillStyle = 'rgba(255,250,215,' + f.life + ')'; g.fillRect(0, f.y * cell, w, cell); f.life -= dt * 4; }
    s.flash = s.flash.filter(f => f.life > 0);
    s.parts = Sparks.draw(g, s.parts, dt);
    if (s.over) { g.fillStyle = 'rgba(26,18,48,.55)'; g.fillRect(0, 0, w, h); }
    if (s.shown === s.next) return;
    s.shown = s.next;
    const m = BLOCK_SHAPES[s.next].filter(r => r.some(Boolean)), ox = (38 - m[0].length * 9) >> 1, oy = (24 - m.length * 9) >> 1;
    s.n.clearRect(0, 0, 38, 24);
    m.forEach((r, y) => r.forEach((v, x) => { if (v) Blocks.cellAt(s.n, ox + x * 9, oy + y * 9, 9, Object.keys(BLOCK_SHAPES).indexOf(s.next) + 1); }));
  },
};
GAME.blocks = { id: 'blocks', start: Blocks.start, fit: Blocks.fit, action: true };
