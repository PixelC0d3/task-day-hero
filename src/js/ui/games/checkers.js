'use strict';
/* RF-JOG-03 · Checkers (Brazilian rules, GameRules.checkers) against the companion. The kid plays the teal pieces from the bottom.
 * Tap a piece that glows, then one of the dots. Pieces that must capture are the only ones that glow. */

const Ck = {
  st: null,
  hard: false,
  start(root, ctx) {
    const b = GameRules.checkers.start();
    Ck.st = { root, ctx, b, turn: 'a', sel: null, legal: GameRules.checkers.moves(b, 'a'), last: null, gone: [], quiet: 0, over: false };
    Ck.draw();
  },
  draw() {
    const s = Ck.st, R = GameRules.checkers, P = s.ctx.P;
    const froms = s.turn === 'a' && !s.over ? s.legal.map(m => m.from) : [];
    const dests = s.sel == null ? [] : s.legal.filter(m => m.from === s.sel).map(m => m.to);
    const trail = s.last ? s.last.path : [];
    let cells = '';
    for (let i = 0; i < 64; i++) {
      if (!(((i >> 3) + (i & 7)) % 2)) { cells += '<span class="sq"></span>'; continue; }
      const p = s.b[i], side = R.sideOf(p);
      const ghost = s.gone.find(g => g.i === i);
      const piece = p ? '<i class="pc ' + side + (R.isKing(p) ? ' king' : '') + (s.last && s.last.to === i ? ' land' : '') + '">' + (side === 'b' ? sprite('paw', 2) : '') + (R.isKing(p) ? sprite('star', 2, 'crown') : '') + '</i>' :
        ghost ? '<i class="pc ' + ghost.side + ' poof"></i>' : '';
      const cls = 'sq d' + (froms.includes(i) ? ' can' : '') + (s.sel === i ? ' sel' : '') + (dests.includes(i) ? ' dest' : '') + (trail.includes(i) ? ' trail' : '');
      const label = p ? (side === 'a' ? esc(P.name) : s.ctx.Pet) + (R.isKing(p) ? ' (' + t('game.checkers.king') + ')' : '') : dests.includes(i) ? t('game.checkers.here') : t('game.ttt.free');
      cells += '<button class="' + cls + '" data-act="ck" data-i="' + i + '" aria-label="' + label + '">' + piece + '</button>';
    }
    s.gone = [];
    const count = side => s.b.filter(p => R.sideOf(p) === side).length;
    let status = s.over ? s.over : s.turn === 'a' ? (s.legal.some(m => m.caps.length) ? t('game.checkers.must') : t('game.yourTurn')) : t('game.petTurn', { Pet: s.ctx.Pet });
    s.root.innerHTML = '<div class="gbar"><span class="gwho">' + faceBadge(P) + '<b>' + count('a') + '</b></span><span class="gwho"><b>' + count('b') + '</b>' + petFigure(s.ctx.pet, s.ctx.acc, 2) + '</span></div>' +
      '<p class="gstatus pf" role="status">' + status + '</p><div class="ckboard">' + cells + '</div>' +
      '<div class="seg mt" role="group" aria-label="' + t('game.level') + '">' + ['easy', 'hard'].map(k => '<button data-act="ck-level" data-v="' + k + '" aria-pressed="' + (Ck.hard === (k === 'hard')) + '">' + t('game.' + k) + '</button>').join('') + '</div>' +
      '<details class="ckrules mt"><summary>' + t('game.checkers.rules') + '</summary><p>' + t('game.checkers.rules.text') + '</p></details>';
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
    s.gone = m.caps.map(i => ({ i, side: R.sideOf(s.b[i]) }));
    s.b = R.apply(s.b, m);
    s.last = m;
    s.sel = null;
    s.quiet = m.caps.length || (wasMan && R.isKing(s.b[m.to])) ? 0 : s.quiet + 1;
    Sound.play(m.caps.length ? 'star' : 'pop');
    s.turn = side === 'a' ? 'b' : 'a';
    s.legal = R.moves(s.b, s.turn);
    if (!s.legal.length || s.quiet >= 40) return Ck.finish(s.quiet >= 40 ? null : side === 'a');
    Ck.draw();
    if (m.caps.length && side === 'a') setTimeout(() => burst($('.ckboard .land')), 30);
    if (s.turn === 'b') {
      const token = s.ctx.token;
      setTimeout(() => { if (Play.alive(token) && Ck.st === s && !s.over) Ck.play(R.pick(s.b, 'b', Ck.hard)); }, 750);
    }
  },
  /** win: true (kid), false (pet) or null (draw after 40 moves without captures). */
  finish(win) {
    const s = Ck.st;
    s.over = win ? t('game.win') : win === false ? t('game.lose', { Pet: s.ctx.Pet }) : t('game.draw');
    Ck.draw();
    const token = s.ctx.token;
    setTimeout(() => Play.alive(token) && Play.end('checkers', s.ctx, { win, title: s.over }), 900);
  },
};
ACTIONS.ck = d => Ck.st && Ck.tap(Number(d.i));
ACTIONS['ck-level'] = d => { Ck.hard = d.v === 'hard'; if (Ck.st && !Ck.st.last) Ck.draw(); else Play.restart(); };
GAME.checkers = { id: 'checkers', start: Ck.start };
