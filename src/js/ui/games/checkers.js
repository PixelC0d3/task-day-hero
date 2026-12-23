'use strict';
/* RF-JOG-03 · Checkers in the square (Brazilian rules, GameRules.checkers) against the companion. The kid plays the teal pieces
 * from the bottom. Tap a piece that glows, then one of the dots. Pieces that must capture are the only ones that glow. */

const Ck = {
  st: null,
  hard: false,
  start(root, ctx) {
    const b = GameRules.checkers.start();
    Ck.st = { root, ctx, b, turn: 'a', sel: null, legal: GameRules.checkers.moves(b, 'a'), last: null, gone: [], quiet: 0, over: false, win: null };
    Ck.fit();
    Ck.draw();
  },
  fit() {
    const s = Ck.st, page = $('.gamepage');
    page.style.removeProperty('--ps');
    const { w, h, z: most, wide } = gameRoom(), sq = z => Math.max(16, Math.floor(Math.min(w - (wide ? 124 * z : 20), h - (wide ? 100 : 92 * z + 120)) / 8 / z)) * z;
    let z = most;
    while (z > 2 && sq(z) < 22 * z) z--; // the piece (20 pixels of the art) must fit its square
    if (z < most) page.style.setProperty('--ps', z * 2);
    s.sq = sq(z);
    s.root.style.setProperty('--sq', s.sq + 'px');
    Scenery.mount(page);
  },
  draw() {
    const s = Ck.st, R = GameRules.checkers, { P, name, pet, acc, Pet } = s.ctx, mine = s.turn === 'a' && !s.over;
    const froms = mine ? s.legal.map(m => m.from) : [], dests = s.sel == null ? [] : s.legal.filter(m => m.from === s.sel).map(m => m.to), trail = s.last ? s.last.path : [];
    let cells = '';
    for (let i = 0; i < 64; i++) {
      if (!(((i >> 3) + (i & 7)) % 2)) { cells += '<span class="sq"></span>'; continue; }
      const p = s.b[i], side = R.sideOf(p), king = R.isKing(p), ghost = s.gone.find(g => g.i === i), landed = s.last && s.last.to === i;
      const cls = 'sq d' + (froms.includes(i) ? ' can' : '') + (s.sel === i ? ' sel' : '') + (dests.includes(i) ? ' dest' : '') + (trail.includes(i) ? ' way' : '') + (landed ? ' to' : '');
      const label = p ? (side === 'a' ? name : Pet) + (king ? ' (' + t('game.checkers.king') + ')' : '') : dests.includes(i) ? t('game.checkers.here') : t('game.ttt.free');
      cells += '<button class="' + cls + '" data-act="ck" data-i="' + i + '" aria-label="' + label + '">' + (p ? sprite('ck_' + side + (king ? 'k' : ''), 'var(--ps)', 'pc' + (landed ? ' land' : '')) : ghost ? sprite('ck_' + ghost.side, 'var(--ps)', 'pc poof') : '') + '</button>';
    }
    s.gone = [];
    const left = side => '<span class="cnt">' + sprite('ck_' + side, 'var(--ps)') + '<b class="pf">' + s.b.filter(p => R.sideOf(p) === side).length + '</b></span>';
    const took = s.last && s.last.caps.length ? (s.turn === 'a' ? 'b' : 'a') : '', says = s.over || (mine ? (s.legal.some(m => m.caps.length) ? t('game.checkers.must') : t('game.yourTurn')) : t('game.petTurn', { Pet }));
    repaint(s.root, gameBar(gameLevels('ck-level', [['easy', 'easy'], ['hard', 'hard']], Ck.hard ? 'hard' : 'easy') + '<button class="ibtn" data-act="ck-rules" aria-label="' + t('game.checkers.rules') + '">' + icon('help') + '</button>') +
      gamePlayer('pet', petFigure(pet, acc, 'var(--ps)', '', s.over ? (s.win === false ? 'party' : 'happy') : took === 'b' ? 'happy' : took === 'a' ? 'sad' : 'idle'), !mine && !s.over, !mine && (!s.over || s.win === false) ? says : '', left('b')) +
      '<div class="ckboard">' + cells + '</div>' +
      gamePlayer('kid', avatarFigure(P, 'var(--ps)', { state: (s.over && s.win) || took === 'a' ? 'cheer' : 'idle' }), mine, mine || (s.over && s.win !== false) ? says : '', left('a')));
  },
  /** The piece goes along its path. */
  slide(m) {
    const s = Ck.st, el = $('.ckboard .land', s.root), at = i => ((i & 7) - (m.to & 7)) * s.sq + 'px,' + ((i >> 3) - (m.to >> 3)) * s.sq + 'px';
    if (el && el.animate && !calmMotion()) el.animate(m.path.map(i => ({ transform: 'translate(' + at(i) + ')' })), { duration: 190 * (m.path.length - 1), easing: 'ease-in-out' });
  },
  tap(i) {
    const s = Ck.st;
    if (s.over || s.turn !== 'a') return;
    if (s.sel != null) {
      const m = s.legal.find(x => x.from === s.sel && x.to === i);
      if (m) return Ck.play(m);
    }
    if (s.legal.some(m => m.from === i)) { s.sel = s.sel === i ? null : i; Sound.play('tap'); }
    else { s.sel = null; if (GameRules.checkers.sideOf(s.b[i]) === 'a') { Sound.play('wrong'); toast(s.legal.some(m => m.caps.length) ? t('game.checkers.mustHint') : t('game.checkers.stuck')); } }
    Ck.draw();
  },
  play(m) {
    const s = Ck.st, R = GameRules.checkers, side = s.turn;
    const wasMan = !R.isKing(s.b[m.from]);
    s.gone = m.caps.map(i => ({ i, side: R.sideOf(s.b[i]) + (R.isKing(s.b[i]) ? 'k' : '') }));
    s.b = R.apply(s.b, m);
    s.last = m;
    s.sel = null;
    const crowned = wasMan && R.isKing(s.b[m.to]);
    s.quiet = m.caps.length || crowned ? 0 : s.quiet + 1;
    Sound.play(crowned ? 'approve' : m.caps.length ? 'star' : 'pop');
    s.turn = side === 'a' ? 'b' : 'a';
    s.legal = R.moves(s.b, s.turn);
    if (!s.legal.length || s.quiet >= 40) Ck.finish(s.quiet >= 40 ? null : side === 'a');
    else Ck.draw();
    Ck.slide(m);
    if ((m.caps.length || crowned) && side === 'a') setTimeout(() => burst($('.ckboard .land')), 190 * (m.path.length - 1));
    if (s.turn === 'b' && !s.over) {
      const token = s.ctx.token;
      setTimeout(() => { if (Play.alive(token) && Ck.st === s && !s.over) Ck.play(R.pick(s.b, 'b', Ck.hard)); }, 750 + 190 * (m.path.length - 1));
    }
  },
  /** win: true (kid), false (pet) or null (draw after 40 moves without captures). */
  finish(win) {
    const s = Ck.st;
    s.win = win;
    s.over = win ? t('game.win') : win === false ? t('game.lose', { Pet: s.ctx.Pet }) : t('game.draw');
    Ck.draw();
    const token = s.ctx.token;
    setTimeout(() => Play.alive(token) && Play.end('checkers', s.ctx, { win, title: s.over }), 1100);
  },
};
ACTIONS.ck = d => Ck.st && Ck.tap(Number(d.i));
ACTIONS['ck-level'] = d => { Ck.hard = d.v === 'hard'; if (Ck.st && !Ck.st.last) Ck.draw(); else Play.restart(); };
ACTIONS['ck-rules'] = () => openModal('<h2 class="pf t-m">' + t('game.checkers.rules') + '</h2><p>' + t('game.checkers.rules.text') + '</p><button class="btn mt" data-act="modal-close">' + t('common.close') + '</button>');
GAME.checkers = { id: 'checkers', start: Ck.start, fit() { Ck.fit(); Ck.draw(); } };
