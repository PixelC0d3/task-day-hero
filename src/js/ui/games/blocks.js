'use strict';
/* RF-JOG-04 · Falling blocks: turn and fit the pieces to fill rows. A light outline shows where the piece will land,
 * the speed grows every 8 rows, and the companion cheers on each row. Buttons, swipes or the keyboard. */

const BLOCK_COLORS = ['', '#3FB3A3', '#F2B632', '#8E46BD', '#3A8F46', '#C2456E', '#2F74C6', '#D98B3A'];
const Blocks = {
  st: null,
  start(root, ctx) {
    const R = GameRules.blocks;
    root.innerHTML = '<div class="gbar"><span>' + t('game.score') + ' <b id="bk-score">0</b></span><span>' + t('game.lines') + ' <b id="bk-lines">0</b></span>' +
      '<span>' + t('game.level') + ' <b id="bk-level">1</b></span></div><div class="bkrow"><div class="bkboard"></div><div class="bkside"><span class="lbl">' + t('game.next') + '</span>' +
      '<div class="bknext"></div><span class="bkpet" id="bk-pet">' + petFigure(ctx.pet, ctx.acc, 3, '', 'happy') + '</span></div></div>' +
      '<div class="gpad">' + padBtn('left', '◀', 'game.key.left') + padBtn('up', '⟳', 'game.key.turn') + padBtn('right', '▶', 'game.key.right') +
      padBtn('down', '▼', 'game.key.down') + padBtn('jump', '⤓', 'game.key.drop') + '</div>';
    const free = root.clientWidth || 340;
    const cell = Math.max(16, Math.floor(Math.min((free - 92) / R.W, (window.innerHeight - 330) / R.H)));
    const c = gameCanvas(root.querySelector('.bkboard'), cell * R.W, cell * R.H, 'bkcv');
    const n = gameCanvas(root.querySelector('.bknext'), 64, 64);
    const s = Blocks.st = { ctx, c, n, cell, board: R.empty(R.W, R.H), bag: [], cur: null, next: null, score: 0, lines: 0, level: 1, acc: 0, fast: false, over: false, last: 0, flash: [] };
    s.next = Blocks.take();
    Blocks.spawn();
    gameKeys(root, ctx.token, Blocks.key, { left: 130, right: 130 });
    Blocks.swipes(c.cv);
    const frame = now => {
      if (!Play.alive(ctx.token) || Blocks.st !== s) return;
      const dt = Math.min(100, s.last ? now - s.last : 0);
      s.last = now;
      if (!s.over && !ui.modal) {
        s.acc += dt;
        if (s.acc >= (s.fast ? 45 : R.speed(s.level))) { s.acc = 0; Blocks.fall(); }
      }
      Blocks.draw();
      if (!s.over) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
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
      Blocks.draw();
      const score = s.score;
      setTimeout(() => Play.alive(s.ctx.token) && Play.end('blocks', s.ctx, { win: true, value: score, title: t('game.blocks.over'), text: tn('game.points', score) + ' · ' + tn('game.rows', s.lines) }), 500);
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
    const full = s.board.map((r, y) => (r.every(Boolean) ? y : -1)).filter(y => y >= 0);
    const c = R.clear(s.board);
    s.board = c.board;
    if (c.lines) {
      s.lines += c.lines;
      s.score += R.points(c.lines, s.level);
      s.level = 1 + Math.floor(s.lines / 8);
      s.flash = full.map(y => ({ y, life: 1 }));
      Sound.play(c.lines > 1 ? 'approve' : 'star');
      const pet = $('#bk-pet');
      if (pet) { pet.classList.remove('cheer'); void pet.offsetWidth; pet.classList.add('cheer'); }
      ['score', 'lines', 'level'].forEach(k => { const el = $('#bk-' + k); if (el) el.textContent = formatNumber(s[k]); });
    } else Sound.play('tap');
    Blocks.spawn();
  },
  key(k, down) {
    const s = Blocks.st;
    if (!s || s.over || ui.modal) return;
    if (k === 'down') { s.fast = down; return; }
    if (!down) return;
    if (k === 'left' || k === 'right') Blocks.move(k === 'left' ? -1 : 1, 0);
    else if (k === 'up') { const q = GameRules.blocks.turn(s.board, s.cur); if (q) s.cur = q; }
    else if (k === 'jump') { while (Blocks.move(0, 1)); s.acc = 9999; }
  },
  /** Swipe sideways to move, tap to turn, swipe down quickly to drop. */
  swipes(cv) {
    let start = null;
    cv.addEventListener('pointerdown', e => { start = { x: e.clientX, y: e.clientY, lx: e.clientX, at: Date.now(), moved: false }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!start) return;
      const step = Blocks.st.cell;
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
  cellAt(g, x, y, size, color, ghost) {
    if (ghost) {
      g.strokeStyle = color;
      g.globalAlpha = 0.45;
      g.lineWidth = 2;
      g.strokeRect(x + 2, y + 2, size - 4, size - 4);
      g.globalAlpha = 1;
      return;
    }
    g.fillStyle = color;
    g.fillRect(x + 1, y + 1, size - 2, size - 2);
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.fillRect(x + 1, y + 1, size - 2, Math.max(3, size / 6));
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(x + 1, y + size - 1 - Math.max(3, size / 7), size - 2, Math.max(3, size / 7));
  },
  draw() {
    const s = Blocks.st, { g, w, h } = s.c, z = s.cell;
    g.fillStyle = '#FFFDF8';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#F1E6D6';
    g.lineWidth = 1;
    for (let x = 1; x < GameRules.blocks.W; x++) { g.beginPath(); g.moveTo(x * z + 0.5, 0); g.lineTo(x * z + 0.5, h); g.stroke(); }
    s.board.forEach((row, y) => row.forEach((v, x) => { if (v) Blocks.cellAt(g, x * z, y * z, z, BLOCK_COLORS[v]); }));
    if (s.cur && !s.over) {
      let gy = s.cur.y;
      while (GameRules.blocks.fits(s.board, Object.assign({}, s.cur, { y: gy + 1 }))) gy += 1;
      const each = (y0, ghost) => s.cur.m.forEach((r, y) => r.forEach((v, x) => { if (v && y0 + y >= 0) Blocks.cellAt(g, (s.cur.x + x) * z, (y0 + y) * z, z, BLOCK_COLORS[s.cur.color], ghost); }));
      each(gy, true);
      each(s.cur.y, false);
    }
    for (const f of s.flash) { g.fillStyle = 'rgba(255,240,170,' + f.life + ')'; g.fillRect(0, f.y * z, w, z); f.life -= 0.06; }
    s.flash = s.flash.filter(f => f.life > 0);
    if (s.over) { g.fillStyle = 'rgba(43,36,32,.35)'; g.fillRect(0, 0, w, h); }
    const n = s.n.g, m = BLOCK_SHAPES[s.next];
    n.clearRect(0, 0, 64, 64);
    const nz = 14, ox = (64 - m[0].length * nz) / 2, oy = (64 - m.length * nz) / 2;
    m.forEach((r, y) => r.forEach((v, x) => { if (v) Blocks.cellAt(n, ox + x * nz, oy + y * nz, nz, BLOCK_COLORS[Object.keys(BLOCK_SHAPES).indexOf(s.next) + 1]); }));
  },
};
GAME.blocks = { id: 'blocks', start: Blocks.start };
