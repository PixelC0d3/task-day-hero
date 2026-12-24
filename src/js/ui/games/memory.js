'use strict';
/* RF-JOG-05 · Memory at the picnic: find the pairs of pets. 6 pairs for the little ones, 8 or 10 for the older kids;
 * the record is the fewest moves. */

const Memo = {
  st: null,
  start(root, ctx) {
    const pairs = Memo.st && Memo.st.ctx.P.id === ctx.P.id ? Memo.st.pairs : 6;
    const pets = GameRules.memory.deck(PETS.map(p => p.id), 10, Math.random).filter((p, i, a) => a.indexOf(p) === i);
    Memo.st = { root, ctx, pairs, cards: GameRules.memory.deck(pets, pairs, Math.random), open: [], found: [], moves: 0, busy: false, last: [] };
    Memo.fit();
    Memo.draw();
  },
  /** The biggest cards where the pets are whole: alive when there is room, or in the narrow pose of the cards. A tablet with many
   * cards shows the page in smaller pixels. A lying phone has only one side for the pet, and the last row may be shorter (part). */
  fit() {
    const s = Memo.st, n = s.cards.length, page = $('.gamepage'), st = s.root.style;
    page.style.removeProperty('--ps');
    const { w, h, z: most, wide } = gameRoom(), low = wide && h < 500, pad = low ? 4 : w < 380 ? 6 : w < 600 ? 8 : 14, gap = low ? 3 : w < 380 ? 4 : w < 600 ? 6 : 10;
    const look = (z, pw, ph, pose, force, part) => {
      const W = w - 4 - pad * 2 - (low ? 132 : wide ? 112 * z : 0), H = h - 78 - pad * 2 - (wide ? 4 : 54 * z);
      let got = null;
      for (let c = 3; c <= 8; c++) {
        if (n % c && !part) continue;
        const r = Math.ceil(n / c), room = (W - (c - 1) * gap) / c, ch = Math.max(force ? ph * z : 0, Math.min((H - (r - 1) * gap) / r, room * (wide ? 1.25 : 1.6))), cw = Math.min(room, ch * 1.1);
        if (cw >= pw * z && ch >= ph * z && (force || !got || cw * ch > got.cw * got.ch)) got = { z, c, pose, cw: cw & ~1, ch: ch & ~1 };
      }
      return got;
    };
    let best = null;
    for (let z = most; z > 1 && !best; z--) best = look(z, 50, 47, 'idle') || look(z, 40, 43, 'card');
    best = best || (low && look(2, 40, 43, 'card', false, true)) || look(2, 36, 43, 'card', true) || look(2, 0, 43, 'card', true);
    s.pose = best.pose;
    if (best.z !== most) page.style.setProperty('--ps', best.z * 2);
    for (const [k, v] of [['cols', best.c], ['cw', best.cw + 'px'], ['ch', best.ch + 'px'], ['pad', pad + 'px'], ['gap', gap + 'px']]) st.setProperty('--' + k, v);
    Scenery.mount(page);
  },
  draw() {
    const s = Memo.st, { pet, acc } = s.ctx, done = s.found.length === s.pairs;
    const card = (id, i) => {
      const got = s.found.includes(id), up = got || s.open.includes(i);
      return '<button class="mcard' + (up ? ' up' : '') + (got ? ' got' : '') + (s.last.includes(i) ? ' flip' : '') + (s.justGot === id ? ' match' : '') + '"' + (up ? ' style="--hue:' + petHue(id) + '"' : '') + ' data-act="memo" data-i="' + i + '" aria-label="' +
        (up ? t('pet.' + id) : t('game.memory.card', { n: i + 1 })) + '"' + (up ? ' aria-disabled="true"' : '') + '>' + (up ? petFigure(id, null, 'var(--ps)', '', s.pose === 'idle' && s.justGot === id ? 'happy' : s.pose) : icon('paw')) + '</button>';
    };
    repaint(s.root, gameBar(gameLevels('memo-size', [[6, 'easy'], [8, 'medium'], [10, 'hard']], s.pairs)) +
      '<div class="cloth"><div class="mboard">' + s.cards.map(card).join('') + '</div></div>' +
      '<div class="duel">' + gamePlayer('pet', petFigure(pet, acc, 'var(--ps)', '', done ? 'party' : s.justGot ? 'happy' : 'idle'), false) +
      '<div class="cnts">' + gameCount('mm-pairs', 'game.memory.pairs', s.found.length + '/' + s.pairs) + gameCount('mm-moves', 'game.moves', s.moves) + '</div></div>');
    s.last = []; // the flip and match animations play once
    s.justGot = null;
  },
  flip(i) {
    const s = Memo.st;
    if (s.busy || s.open.includes(i) || s.found.includes(s.cards[i])) return;
    s.open.push(i);
    s.last = [i];
    Sound.play('tap');
    if (s.open.length < 2) return Memo.draw();
    s.moves += 1;
    const [a, b] = s.open, token = s.ctx.token;
    if (s.cards[a] === s.cards[b]) {
      s.found.push(s.cards[a]);
      s.justGot = s.cards[a];
      s.open = [];
      Memo.draw();
      Sound.play('star');
      for (const k of [a, b]) burst($('.mcard[data-i="' + k + '"]'), 8);
      if (s.found.length === s.pairs) setTimeout(() => Play.alive(token) && Play.end('memory', s.ctx, { win: true, value: { pairs: s.pairs, moves: s.moves }, title: t('game.memory.done'), big: s.moves, label: t('game.moves') }), 900);
      return;
    }
    s.busy = true;
    Memo.draw();
    setTimeout(() => { if (!Play.alive(token) || Memo.st !== s) return; s.last = s.open; s.open = []; s.busy = false; Memo.draw(); }, 900);
  },
};
ACTIONS.memo = d => Memo.st && Memo.flip(Number(d.i));
ACTIONS['memo-size'] = d => { Memo.st.pairs = Number(d.v); Play.restart(); };
GAME.memory = { id: 'memory', start: Memo.start, fit() { Memo.fit(); Memo.draw(); } };
