'use strict';
/* The rules of the little snake (RF-JOG-08), the fishing (RF-JOG-09) and the pet race (RF-JOG-10), with no drawing. */

/* ---------- the snake: it leaves its hole, eats the fruits from the smallest number to the biggest and goes into the other hole ---------- */
GameRules.snake = {
  W: 12, H: 13, ROUNDS: 5,
  ways: { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] },
  /** How many fruits and stones a round has (1, 2, 3…). Easy ends after ROUNDS; hard goes on while there are hearts. */
  size: (round, hard) => ({ fruits: Math.min(3 + Math.floor(round * (hard ? 1 : 0.7)), 9), stones: Math.min(Math.max(0, round - (hard ? 1 : 2)) * 2, 10) }),
  /** The numbers of the fruits. Easy counts 1, 2, 3…; hard jumps some, so the order has to be found. */
  numbers(n, round, hard, rnd) {
    const out = [];
    for (let i = 0, v = 0; i < n; i++) out.push(v += hard && round > 1 ? 1 + gameRand(rnd, 2 + round) : 1);
    return out;
  },
  round(n, hard, rnd) {
    const { W, H } = GameRules.snake, { fruits, stones } = GameRules.snake.size(n, hard), start = [1, 1 + gameRand(rnd, H - 2)];
    const st = { w: W, h: H, round: n, hard, body: [start], grow: 2 + Math.min(n, 4), way: 'right', stones: [], fruits: [], hole: null, start, eaten: 0 };
    const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !st.stones.some(s => s[0] === x && s[1] === y);
    const near = (list, x, y, d) => list.some(p => Math.abs(p[0] - x) + Math.abs(p[1] - y) < d);
    // the stones stay away from the walls and from each other: there is always a way around
    for (let i = 0; i < 200 && st.stones.length < stones; i++) { const x = 2 + gameRand(rnd, W - 4), y = 2 + gameRand(rnd, H - 4); if (!near(st.stones, x, y, 3) && !near([start], x, y, 5)) st.stones.push([x, y]); }
    const spot = d => { for (let i = 0; i < 900; i++) { const x = 1 + gameRand(rnd, W - 2), y = 1 + gameRand(rnd, H - 2); if (free(x, y) && !near(st.fruits, x, y, Math.max(2, d - (i >> 7))) && !near([start], x, y, 4) && (y !== start[1] || i > 700)) return [x, y]; } };
    for (const v of GameRules.snake.numbers(fruits, n, hard, rnd)) st.fruits.push([...spot(4), v]);
    st.exit = spot(2); // the other hole, that only opens at the end
    return st;
  },
  /** The fruit to eat now. */
  next: st => st.fruits.reduce((a, f) => (!a || f[2] < a[2] ? f : a), null),
  /** One step to a side. Returns 'move', 'eat', 'last' (the hole opened), 'in' (went into it), 'wrong' (a bigger number) or 'bump'. */
  step(st, way) {
    const { ways } = GameRules.snake, [hx, hy] = st.body[0], back = st.body[1], to = w => [hx + ways[w][0], hy + ways[w][1]];
    const turns = !back || String(to(way)) !== String(back); // it cannot turn over its own neck
    if (turns) st.way = way;
    const [x, y] = to(st.way), at = p => p[0] === x && p[1] === y;
    if (x < 0 || y < 0 || x >= st.w || y >= st.h || st.stones.some(at) || (st.hard && st.body.slice(0, st.grow ? undefined : -1).some(at))) return 'bump';
    st.body.unshift([x, y]);
    if (st.grow) st.grow--; else st.body.pop();
    if (st.hole && at(st.hole)) return 'in';
    const fruit = st.fruits.find(at);
    if (!fruit) return 'move';
    if (fruit !== GameRules.snake.next(st)) return 'wrong';
    st.fruits.splice(st.fruits.indexOf(fruit), 1);
    st.eaten++;
    st.grow++;
    if (st.fruits.length) return 'eat';
    st.hole = st.exit;
    return 'last';
  },
  /** Milliseconds of each step. */
  speed: (round, hard) => (hard ? Math.max(130, 235 - round * 14) : Math.max(230, 330 - round * 12)),
};

/* ---------- fishing: the pet asks, the kid fishes ---------- */
const FISH = ['red', 'yellow', 'blue', 'purple'];
GameRules.fishing = {
  TIME: 90, ORDERS: 6,
  /** What the pet asks. Easy: some fish of each color. Hard: fish whose numbers add up to the total. */
  order(n, hard, rnd) {
    if (hard) return { sum: 6 + n * 2 + gameRand(rnd, 4), have: 0, got: [] };
    const kinds = FISH.slice(), pick = () => kinds.splice(gameRand(rnd, kinds.length), 1)[0], many = Math.min(3, 1 + (n >> 1));
    return { want: [{ kind: pick(), n: Math.min(3, 2 + (n >> 1)) }].concat(n ? [{ kind: pick(), n: many }] : []), got: [] };
  },
  /** How much is still missing of a color, or of the total. */
  left: (o, kind) => (o.sum ? o.sum - o.have : o.want.filter(x => !kind || x.kind === kind).reduce((s, x) => s + x.n - o.got.filter(f => f.kind === x.kind).length, 0)),
  /** A fish comes to the boat: 'ok', 'done' (the order is ready) or 'no' (not asked, or too much: it goes back to the water). */
  take(o, fish) {
    if (o.sum ? fish.n > o.sum - o.have : !GameRules.fishing.left(o, fish.kind)) return 'no';
    o.got.push(fish);
    if (o.sum) o.have += fish.n;
    return GameRules.fishing.left(o) ? 'ok' : 'done';
  },
  /** The next fish to appear. Most of them are of use, so nobody waits long: first a color of the order that is not in the water
   * (hard: a number that fits, if there is none). The ones in the water already count; a boot does not. */
  fish(o, hard, water, rnd) {
    const left = GameRules.fishing.left(o), f = { kind: FISH[gameRand(rnd, FISH.length)], n: 1 + gameRand(rnd, 9) }, often = (rnd || Math.random)() < 0.55;
    if (hard) { if (often || !water.some(x => !x.boot && x.n <= left)) f.n = 1 + gameRand(rnd, Math.min(9, left)); return f; }
    const want = o.want.filter(x => GameRules.fishing.left(o, x.kind) > 0), none = want.filter(x => !water.some(w => !w.boot && w.kind === x.kind)), from = none.length ? none : often ? want : [];
    if (from.length) f.kind = from[gameRand(rnd, from.length)].kind;
    return f;
  },
};

/* ---------- the race: four pets, one lane each, with fences to jump and a pool to swim ---------- */
/* In pixels of the art and seconds. V = running, FALL and JUMP = the jump, HIGH = how high a fence is. */
const RACE = { LEN: 3300, V: 100, FALL: 470, JUMP: 168, HIGH: 13, WAKE: 0.42 };
/* rival: how fast they run, and how often they hit a fence. gap = the shortest way between two fences. */
const RACE_LEVELS = { easy: { rival: 0.925, miss: 0.3, gap: 190 }, hard: { rival: 0.985, miss: 0.12, gap: 135 } };
GameRules.race = {
  /** The track, the same for everyone: fences, the pool and the treats that hang over the lane of the kid. */
  track(hard, rnd) {
    const L = RACE_LEVELS[hard ? 'hard' : 'easy'], pool = [1500, 1500 + (hard ? 330 : 260)], fences = [], treats = [];
    for (let x = 330; x < RACE.LEN - 160; x += L.gap + gameRand(rnd, 130)) {
      if (x > pool[0] - 110 && x < pool[1] + 120) { x = pool[1] + 120 - L.gap; continue; }
      fences.push(x);
      if (gameRand(rnd, 3) === 0) treats.push(x + 14);
    }
    return { len: RACE.LEN, pool, fences, treats };
  },
  /** level = of the pet of the kid: each one is a little more speed. */
  start(track, hard, level, rnd) {
    const L = RACE_LEVELS[hard ? 'hard' : 'easy'], rand = rnd || Math.random;
    return { track, hard, t: 0, places: [], run: [0, 1, 2, 3].map(i => ({ x: 0, y: 0, vy: 0, v: 0, slow: 0, fast: 0, next: 0, down: [], place: 0, kid: !i,
      pace: i ? L.rival * (0.965 + 0.025 * i + rand() * 0.03) : 1 + 0.004 * (level - 1), miss: i ? L.miss : 0 })) };
  },
  wet: (st, r) => r.x > st.track.pool[0] && r.x < st.track.pool[1],
  /** The button: a jump, or one more stroke in the pool. */
  tap(st, r) {
    if (r.place) return null;
    if (GameRules.race.wet(st, r)) { r.fast = Math.min(0.5, r.fast + 0.22); return 'swim'; }
    if (r.y > 0) return null;
    r.vy = RACE.JUMP;
    r.y = 0.01;
    return 'jump';
  },
  /** dt seconds of the race. Returns what happened: [event, runner]. */
  step(st, dt, rnd) {
    const out = [], { track } = st, me = st.run[0], rand = rnd || Math.random;
    st.t += dt;
    for (const r of st.run) {
      const wet = GameRules.race.wet(st, r), fence = track.fences[r.next];
      if (r.miss && !r.place && !wet && fence - r.x < 34 && fence > r.x && r.y <= 0 && r.asked !== fence) { r.asked = fence; if (rand() > r.miss) GameRules.race.tap(st, r); }
      if (r.y > 0) { r.vy -= RACE.FALL * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = 0; r.vy = 0; } }
      r.slow = Math.max(0, r.slow - dt);
      r.fast = Math.max(0, r.fast - dt);
      // who is far behind hurries a little, and who is far ahead takes it easy: the end is always close
      const near = r.kid ? 1 : 1 + clamp((me.x - r.x) / 1500, -0.1, 0.08);
      const goal = r.place ? RACE.V * 0.5 : RACE.V * r.pace * near * (r.slow > 0 ? RACE.WAKE : 1) * (wet ? (r.kid ? 0.42 + (r.fast > 0 ? 0.58 : 0) : 0.74) : r.fast > 0 ? 1.3 : 1);
      r.v += (goal - r.v) * Math.min(1, dt * 7);
      const from = r.x;
      r.x += r.v * dt;
      if (fence != null && from < fence && r.x >= fence) {
        r.next++;
        if (r.y < RACE.HIGH) { r.slow = 0.75; r.down.push(fence); out.push(['hit', r]); } else if (r.kid) out.push(['over', r]);
      }
      if (r.kid) for (const x of track.treats) if (from < x && r.x >= x && r.y > 12) { r.fast = Math.min(1.6, r.fast + 1.1); out.push(['treat', r, x]); }
      if (!wet && GameRules.race.wet(st, r)) { r.y = 0; r.vy = 0; r.fast = 0; out.push(['splash', r]); }
      if (!r.place && r.x >= track.len) { st.places.push(r); r.place = st.places.length; out.push(['end', r]); }
    }
    return out;
  },
};
