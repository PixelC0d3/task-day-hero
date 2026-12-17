'use strict';
/* RF-JOG-02 · Tic-tac-toe against the companion: the kid plays with their face (x), the pet with itself (o).
 * Rounds alternate who starts; "easy" lets the kid win sometimes, "hard" never loses. */

const Ttt = {
  st: null,
  start(root, ctx) {
    const old = Ttt.st && Ttt.st.ctx.P.id === ctx.P.id ? Ttt.st : null;
    Ttt.st = { root, ctx, b: Array(9).fill(''), first: 'x', turn: 'x', res: null, hard: old ? old.hard : false, score: { x: 0, o: 0, d: 0 } };
    Ttt.draw();
  },
  draw() {
    const s = Ttt.st, { P, pet, acc } = s.ctx;
    const cell = (v, i) => '<button class="tcell' + (s.res && s.res.line && s.res.line.includes(i) ? ' win' : '') + (v ? ' on' : '') + '" data-act="ttt" data-i="' + i + '"' +
      (v || s.res || s.turn !== 'x' ? ' aria-disabled="true"' : '') + ' aria-label="' + t('game.ttt.cell', { n: i + 1 }) + ': ' + (v === 'x' ? esc(P.name) : v === 'o' ? s.ctx.Pet : t('game.ttt.free')) + '">' +
      (v === 'x' ? avatarFigure(P, 3) : v === 'o' ? petFigure(pet, acc, 3) : '') + '</button>';
    let status;
    if (s.res) status = s.res.winner === 'x' ? t('game.win') : s.res.winner === 'o' ? t('game.lose', { Pet: s.ctx.Pet }) : t('game.draw');
    else status = s.turn === 'x' ? t('game.yourTurn') : t('game.petTurn', { Pet: s.ctx.Pet });
    s.root.innerHTML = '<div class="gbar"><span class="gwho">' + faceBadge(P) + '<b>' + s.score.x + '</b></span><span class="sub">' + t('game.ttt.draws', { n: s.score.d }) + '</span>' +
      '<span class="gwho"><b>' + s.score.o + '</b>' + petFigure(pet, acc, 2) + '</span></div>' +
      '<p class="gstatus pf' + (s.res ? ' end' : '') + '" role="status">' + status + '</p><div class="tboard">' + s.b.map(cell).join('') + '</div>' +
      (s.res ? '<button class="btn gold mt" data-act="ttt-round">' + t('game.round') + '</button>' : '') +
      '<div class="seg mt" role="group" aria-label="' + t('game.level') + '">' + ['easy', 'hard'].map(k => '<button data-act="ttt-level" data-v="' + k + '" aria-pressed="' + (s.hard === (k === 'hard')) + '">' + t('game.' + k) + '</button>').join('') + '</div>';
  },
  play(i, who) {
    const s = Ttt.st;
    s.b[i] = who;
    Sound.play(who === 'x' ? 'tap' : 'pop');
    s.res = GameRules.ttt.result(s.b);
    s.turn = who === 'x' ? 'o' : 'x';
    if (s.res) Ttt.finish();
    Ttt.draw();
    if (!s.res && s.turn === 'o') Ttt.petMove();
  },
  petMove() {
    const s = Ttt.st, token = s.ctx.token;
    setTimeout(() => {
      if (!Play.alive(token) || Ttt.st !== s || s.res) return;
      Ttt.play(GameRules.ttt.move(s.b, 'o', s.hard), 'o');
    }, 650);
  },
  finish() {
    const s = Ttt.st, w = s.res.winner;
    s.score[w === 'draw' ? 'd' : w] += 1;
    Engine.recordGame(s.ctx.P, 'ttt', w === 'x' ? 'w' : w === 'o' ? 'l' : 'd', 'win');
    save();
    Sound.play(w === 'x' ? 'approve' : w === 'o' ? 'shake' : 'tap');
    if (w === 'x') setTimeout(() => burst($('.tboard')), 60);
  },
};
ACTIONS.ttt = d => { const s = Ttt.st; if (s && !s.res && s.turn === 'x' && !s.b[d.i]) Ttt.play(Number(d.i), 'x'); };
ACTIONS['ttt-round'] = () => {
  const s = Ttt.st;
  s.b = Array(9).fill('');
  s.res = null;
  s.first = s.first === 'x' ? 'o' : 'x';
  s.turn = s.first;
  Ttt.draw();
  if (s.turn === 'o') Ttt.petMove();
};
ACTIONS['ttt-level'] = d => { Ttt.st.hard = d.v === 'hard'; Ttt.draw(); };
GAME.ttt = { id: 'ttt', start: Ttt.start };
