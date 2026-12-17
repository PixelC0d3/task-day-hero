'use strict';
/* RF-JOG-05 · Memory: find the pairs of pets. 6 pairs for the little ones, 8 or 10 for the older kids; the record is the fewest moves. */

const Memo = {
  st: null,
  start(root, ctx) {
    const pairs = Memo.st && Memo.st.ctx.P.id === ctx.P.id ? Memo.st.pairs : 6;
    const pets = GameRules.memory.deck(PETS.map(p => p.id), 10, Math.random).filter((p, i, a) => a.indexOf(p) === i);
    Memo.st = { root, ctx, pairs, cards: GameRules.memory.deck(pets, pairs, Math.random), open: [], found: [], moves: 0, busy: false };
    Memo.draw();
  },
  draw() {
    const s = Memo.st;
    const card = (pet, i) => {
      const up = s.open.includes(i) || s.found.includes(pet);
      return '<button class="mcard' + (up ? ' up' : '') + (s.found.includes(pet) ? ' got' : '') + (s.last === i ? ' flip' : '') + (s.justGot === pet ? ' match' : '') + '" data-act="memo" data-i="' + i + '" aria-label="' +
        (up ? t('pet.' + pet) : t('game.memory.card', { n: i + 1 })) + '"' + (up ? ' aria-disabled="true"' : '') + '><span class="mback">' + sprite('paw', 3) + '</span>' +
        '<span class="mface">' + sprite(pet, 3) + '</span></button>';
    };
    s.root.innerHTML = '<div class="gbar"><span>' + t('game.moves') + ' <b>' + s.moves + '</b></span><span>' + t('game.memory.pairs', { a: s.found.length, b: s.pairs }) + '</span></div>' +
      '<div class="mboard n' + s.pairs + '">' + s.cards.map(card).join('') + '</div>' +
      '<div class="seg mt" role="group" aria-label="' + t('game.level') + '">' + [[6, 'easy'], [8, 'medium'], [10, 'hard']].map(([n, k]) =>
        '<button data-act="memo-size" data-v="' + n + '" aria-pressed="' + (s.pairs === n) + '">' + t('game.' + k) + '</button>').join('') + '</div>';
    s.last = -1; // the flip and match animations play once
    s.justGot = null;
  },
  flip(i) {
    const s = Memo.st;
    if (s.busy || s.open.includes(i) || s.found.includes(s.cards[i])) return;
    s.open.push(i);
    s.last = i;
    Sound.play('tap');
    if (s.open.length < 2) return Memo.draw();
    s.moves += 1;
    const [a, b] = s.open;
    if (s.cards[a] === s.cards[b]) {
      s.found.push(s.cards[a]);
      s.justGot = s.cards[a];
      s.open = [];
      Memo.draw();
      Sound.play('star');
      burst($('.mcard[data-i="' + b + '"]'), 10);
      if (s.found.length === s.pairs) {
        const token = s.ctx.token;
        setTimeout(() => Play.alive(token) && Play.end('memory', s.ctx, { win: true, value: { pairs: s.pairs, moves: s.moves }, title: t('game.memory.done'), text: t('game.memory.moves', { n: s.moves }) }), 700);
      }
      return;
    }
    s.busy = true;
    Memo.draw();
    const token = s.ctx.token;
    setTimeout(() => { if (!Play.alive(token) || Memo.st !== s) return; s.open = []; s.busy = false; Memo.draw(); }, 900);
  },
};
ACTIONS.memo = d => Memo.st && Memo.flip(Number(d.i));
ACTIONS['memo-size'] = d => { Memo.st.pairs = Number(d.v); Play.restart(); };
GAME.memory = { id: 'memory', start: Memo.start };
