'use strict';
/* RF-JOG-02 · Tic-tac-toe on the blackboard against the companion: the marks are the kid (x) and the pet (o).
 * Rounds alternate who starts; "easy" lets the kid win sometimes, "hard" never loses. */

const Ttt = {
  st: null,
  start(root, ctx) {
    const old = Ttt.st && Ttt.st.ctx.P.id === ctx.P.id ? Ttt.st : null;
    Ttt.st = { root, ctx, b: Array(9).fill(''), first: 'x', turn: 'x', res: null, hard: old ? old.hard : false, score: { x: 0, o: 0, d: 0 } };
    Ttt.fit();
    Ttt.draw();
  },
  fit() {
    const { w, h, z, wide } = gameRoom(), top = wide && h < 500 ? 110 : 64 + 116 + (wide ? 96 : 44 * z + 34);
    Ttt.st.root.style.setProperty('--cell', Math.max(41, Math.floor(Math.min((wide ? h : w) - 44, h - top) / 3 / z)) * z + 'px');
  },
  draw() {
    const s = Ttt.st, { P, name, pet, acc, Pet } = s.ctx, won = s.res && s.res.winner, mine = !s.res && s.turn === 'x';
    const mark = (v, state) => (v === 'x' ? avatarFigure(P, 'var(--ps)', { state: state && 'cheer' }) : petFigure(pet, acc, 'var(--ps)', '', state && 'happy'));
    const cell = (v, i) => '<button class="tcell' + (won && won !== 'draw' && !s.res.line.includes(i) ? ' dim' : '') + (s.at === i ? ' new' : '') + '" data-act="ttt" data-i="' + i + '"' +
      (v || !mine ? ' aria-disabled="true"' : '') + ' aria-label="' + t('game.ttt.cell', { n: i + 1 }) + ': ' + (v === 'x' ? name : v === 'o' ? Pet : t('game.ttt.free')) + '">' +
      (v ? mark(v, won && s.res.line && s.res.line.includes(i)) : '') + '</button>';
    const status = !won ? (mine ? t('game.yourTurn') : t('game.petTurn', { Pet })) : won === 'x' ? t('game.win') : won === 'o' ? t('game.lose', { Pet }) : t('game.draw');
    repaint(s.root, gameBar(gameLevels('ttt-level', [['easy', 'easy'], ['hard', 'hard']], s.hard ? 'hard' : 'easy')) +
      '<div class="chalk' + (mine ? ' mine' : '') + '"><p class="gstatus pf" role="status">' + status + (won && s.coins ? '<span class="row">' + icon('coin_s') + '+' + t('home.coins', { n: s.coins }) + '</span>' : '') + '</p><div class="tboard">' + s.b.map(cell).join('') + '</div>' +
      '<p class="tally pf"><span>' + name + '<b>' + s.score.x + '</b></span><span>' + t('game.ttt.draws') + '<b>' + s.score.d + '</b></span><span>' + t('pet.' + pet) + '<b>' + s.score.o + '</b></span></p></div>' +
      '<div class="duel">' + gamePlayer('kid', avatarFigure(P, 'var(--ps)', { state: won === 'x' ? 'cheer' : 'idle' }), mine) +
      (won ? '<button class="btn gold popin" data-act="ttt-round">' + t('game.round') + '</button>' : '') +
      gamePlayer('pet', petFigure(pet, acc, 'var(--ps)', '', won === 'o' ? 'party' : won ? 'happy' : 'idle'), !won && !mine, !won && !mine ? '<i class="dots3"></i>' : '') + '</div>');
    s.at = -1; // the mark is drawn with a bounce only once
  },
  play(i, who) {
    const s = Ttt.st;
    s.b[i] = who;
    s.at = i;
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
    const got = Engine.gameCoins(s.ctx.P, 'ttt', { win: w === 'draw' ? null : w === 'x' }); // RF-MOE-02: here each round pays
    s.coins = got.coins;
    if (got.today >= got.max && !s.full) { s.full = true; toast(t('play.coins.full')); }
    save();
    Sound.play(w === 'x' ? 'approve' : 'pop');
    if (w === 'x') setTimeout(() => burst($('.tboard'), 24), 60);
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
GAME.ttt = { id: 'ttt', start: Ttt.start, fit: Ttt.fit };
