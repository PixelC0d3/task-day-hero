'use strict';
/* Play area (RF-JOG-01..05): the rules of the games, with no drawing, so the tests can check them.
 * Games give coins (engine/shop.js), never stars: those come only from tasks. The kid's best results live in P.games. */

const GameRules = {};
const gameRand = (rnd, n) => Math.floor((rnd || Math.random)() * n);

/* ---------- tic-tac-toe (RF-JOG-02): the kid is x, the pet is o ---------- */
const TTT_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
GameRules.ttt = {
  /** { winner: 'x' | 'o' | 'draw', line } when the round is over, null while it goes on. */
  result(b) {
    for (const l of TTT_LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { winner: b[l[0]], line: l };
    return b.every(Boolean) ? { winner: 'draw', line: null } : null;
  },
  /** The pet's square. Hard never loses; easy always takes a win but blocks only most of the time. */
  move(b, me, hard, rnd) {
    const free = b.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
    if (!free.length) return -1;
    if (free.length === 9) return [0, 2, 4, 6, 8][gameRand(rnd, 5)];
    if (hard) return GameRules.ttt.best(b, me).i;
    const you = me === 'x' ? 'o' : 'x';
    const winAt = who => free.find(i => { const c = b.slice(); c[i] = who; const r = GameRules.ttt.result(c); return r && r.winner === who; });
    let i = winAt(me);
    if (i != null) return i;
    i = winAt(you);
    if (i != null && (rnd || Math.random)() < 0.7) return i;
    return free[gameRand(rnd, free.length)];
  },
  /** Minimax: s = 1 win, 0 draw, -1 loss for `me`. */
  best(b, me) {
    const you = me === 'x' ? 'o' : 'x';
    let best = { i: -1, s: -2 };
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      const c = b.slice();
      c[i] = me;
      const r = GameRules.ttt.result(c);
      const s = r ? (r.winner === me ? 1 : 0) : -GameRules.ttt.best(c, you).s;
      if (s > best.s) best = { i, s };
    }
    return best.i < 0 ? { i: -1, s: 0 } : best;
  },
};

/* ---------- checkers, Brazilian rules (RF-JOG-03) ----------
 * 8x8, squares 0..63 (row * 8 + col). 'a' = kid (bottom, moves up), 'b' = pet; capital letter = king (dama).
 * Men move forward and capture both ways; capturing is compulsory and the move that captures most must be played;
 * kings fly over any number of empty squares. Captured pieces leave only at the end of the move (they still block). */
const CK_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ckOn = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
GameRules.checkers = {
  start() {
    const b = Array(64).fill('');
    for (let i = 0; i < 64; i++) if (((i >> 3) + (i & 7)) % 2) b[i] = (i >> 3) < 3 ? 'b' : (i >> 3) > 4 ? 'a' : '';
    return b;
  },
  sideOf: p => (p ? p.toLowerCase() : ''),
  isKing: p => !!p && p !== p.toLowerCase(),
  /** Legal moves of a side: { from, to, path, caps }. */
  moves(b, side) {
    let caps = [];
    for (let i = 0; i < 64; i++) if (GameRules.checkers.sideOf(b[i]) === side) caps = caps.concat(GameRules.checkers.captures(b, i));
    if (caps.length) {
      const most = Math.max(...caps.map(m => m.caps.length));
      return caps.filter(m => m.caps.length === most);
    }
    const out = [];
    for (let i = 0; i < 64; i++) if (GameRules.checkers.sideOf(b[i]) === side) out.push(...GameRules.checkers.steps(b, i));
    return out;
  },
  steps(b, from) {
    const p = b[from], king = GameRules.checkers.isKing(p), fwd = GameRules.checkers.sideOf(p) === 'a' ? -1 : 1, out = [];
    for (const [dr, dc] of CK_DIRS) {
      if (!king && dr !== fwd) continue;
      let r = (from >> 3) + dr, c = (from & 7) + dc;
      while (ckOn(r, c) && !b[r * 8 + c]) {
        out.push({ from, to: r * 8 + c, path: [from, r * 8 + c], caps: [] });
        if (!king) break;
        r += dr; c += dc;
      }
    }
    return out;
  },
  captures(b, from) {
    const p = b[from], king = GameRules.checkers.isKing(p), side = GameRules.checkers.sideOf(p), out = [];
    const occ = i => i !== from && b[i];
    const walk = (at, path, caps) => {
      let more = false;
      for (const [dr, dc] of CK_DIRS) {
        let r = (at >> 3) + dr, c = (at & 7) + dc;
        if (king) while (ckOn(r, c) && !occ(r * 8 + c)) { r += dr; c += dc; }
        if (!ckOn(r, c)) continue;
        const mid = r * 8 + c;
        if (!occ(mid) || GameRules.checkers.sideOf(b[mid]) === side || caps.includes(mid)) continue;
        let r2 = r + dr, c2 = c + dc;
        while (ckOn(r2, c2) && !occ(r2 * 8 + c2)) {
          more = true;
          walk(r2 * 8 + c2, path.concat(r2 * 8 + c2), caps.concat(mid));
          if (!king) break;
          r2 += dr; c2 += dc;
        }
      }
      if (!more && caps.length) out.push({ from, to: at, path, caps });
    };
    walk(from, [from], []);
    return out;
  },
  /** New board after a move; a man that ends on the far row becomes a king. */
  apply(b, m) {
    const n = b.slice();
    let p = n[m.from];
    n[m.from] = '';
    for (const c of m.caps) n[c] = '';
    if ((p === 'a' && (m.to >> 3) === 0) || (p === 'b' && (m.to >> 3) === 7)) p = p.toUpperCase();
    n[m.to] = p;
    return n;
  },
  /** Material for `side`: a man is 1, a king 3. */
  score(b, side) {
    let s = 0;
    for (const p of b) if (p) s += (GameRules.checkers.sideOf(p) === side ? 1 : -1) * (GameRules.checkers.isKing(p) ? 3 : 1);
    return s;
  },
  /** The pet's move: looks at the kid's best answer to each move. Easy plays a random move one time in three. */
  pick(b, side, hard, rnd) {
    const R = GameRules.checkers, ms = R.moves(b, side), other = side === 'a' ? 'b' : 'a';
    if (!ms.length) return null;
    if (!hard && (rnd || Math.random)() < 0.33) return ms[gameRand(rnd, ms.length)];
    let best = null, bestS = -Infinity;
    for (const m of ms) {
      const n = R.apply(b, m), replies = R.moves(n, other);
      let worst = replies.length ? Infinity : 99;
      for (const r of replies) worst = Math.min(worst, R.score(R.apply(n, r), side));
      const s = worst + (rnd || Math.random)() * 0.5;
      if (s > bestS) { bestS = s; best = m; }
    }
    return best;
  },
};

/* ---------- falling blocks (RF-JOG-04): board = rows of 0 (empty) or a colour number ---------- */
const BLOCK_SHAPES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], O: [[1, 1], [1, 1]], T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]], J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]], L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
};
GameRules.blocks = {
  W: 10, H: 18,
  empty: (w, h) => Array.from({ length: h }, () => Array(w).fill(0)),
  /** The 7 shapes in a shuffled bag, so no shape waits too long. */
  bag(rnd) {
    const k = Object.keys(BLOCK_SHAPES);
    for (let i = k.length - 1; i > 0; i--) { const j = gameRand(rnd, i + 1); [k[i], k[j]] = [k[j], k[i]]; }
    return k;
  },
  piece(kind, w) {
    const m = BLOCK_SHAPES[kind].map(r => r.slice());
    return { kind, m, x: Math.floor((w - m[0].length) / 2), y: kind === 'I' ? -1 : 0, color: Object.keys(BLOCK_SHAPES).indexOf(kind) + 1 };
  },
  rotate: m => m[0].map((_, i) => m.map(r => r[i]).reverse()),
  fits(board, p) {
    for (let y = 0; y < p.m.length; y++) {
      for (let x = 0; x < p.m[y].length; x++) {
        if (!p.m[y][x]) continue;
        const bx = p.x + x, by = p.y + y;
        if (bx < 0 || bx >= board[0].length || by >= board.length) return false;
        if (by >= 0 && board[by][bx]) return false;
      }
    }
    return true;
  },
  /** Turned piece, nudged sideways when it touches a wall; null when there is no room. */
  turn(board, p) {
    const m = GameRules.blocks.rotate(p.m);
    for (const dx of [0, -1, 1, -2, 2]) {
      const q = Object.assign({}, p, { m, x: p.x + dx });
      if (GameRules.blocks.fits(board, q)) return q;
    }
    return null;
  },
  lock(board, p) {
    const b = board.map(r => r.slice());
    p.m.forEach((row, y) => row.forEach((v, x) => { if (v && p.y + y >= 0) b[p.y + y][p.x + x] = p.color; }));
    return b;
  },
  /** Removes full rows: { board, lines }. */
  clear(board) {
    const keep = board.filter(r => r.some(v => !v));
    const lines = board.length - keep.length;
    return { board: GameRules.blocks.empty(board[0].length, lines).concat(keep), lines };
  },
  points: (lines, level) => [0, 100, 300, 500, 800][lines] * level,
  /** Time between steps: starts at 0.8 s and gets faster each level, down to 0.12 s. */
  speed: level => Math.max(120, 800 - (level - 1) * 75),
};

/* ---------- memory (RF-JOG-05) ---------- */
GameRules.memory = {
  /** Shuffled cards: each pet twice. */
  deck(pets, pairs, rnd) {
    const d = pets.slice(0, pairs).flatMap(p => [p, p]);
    for (let i = d.length - 1; i > 0; i--) { const j = gameRand(rnd, i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  },
};

/* ---------- when the kid can play, and the records ---------- */
/** RF-JOG-06: the parents choose: 'on' always, 'after' once today's tasks are marked (or the day has none), 'off' never. */
Engine.gamesOpen = (S, P, date) => {
  const mode = S.settings.games || 'on';
  const info = Engine.dayInfo(S, P, date);
  const marked = info.required.filter(tk => ['waiting', 'approved'].includes(Engine.taskState(S, P, tk, date).state)).length;
  const open = mode === 'on' || (mode === 'after' && (info.neutral || marked >= info.goal));
  return { open, mode, marked: Math.min(marked, info.goal), goal: info.goal };
};
/** Keeps the kid's best result. kind 'win' counts w/l/d; 'high' keeps the biggest score; 'low' the fewest moves. True when it is a new record. */
Engine.recordGame = (P, id, value, kind) => {
  P.games = P.games || {};
  if (kind === 'win') {
    const r = P.games[id] = Object.assign({ w: 0, l: 0, d: 0 }, P.games[id]);
    r[value] += 1;
    return false;
  }
  const old = P.games[id];
  if (!(value > 0) || (old != null && (kind === 'low' ? value >= old : value <= old))) return false;
  P.games[id] = value;
  return true;
};
