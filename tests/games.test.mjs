// The rules of the games of 1.9.0 (src/js/engine/boxes.js and arcade.js). They play many rounds, so they have their own file: node --test runs the files side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './harness.mjs';

const plain = o => JSON.parse(JSON.stringify(o));
/** A random generator that always gives the same numbers. */
const dice = seed => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

test('RF-JOG-07: every stage of the boxes has a solution, and the rules of pushing', () => {
  const T = loadEngine(), R = T.GameRules.boxes;
  /** Fewest pushes that solve a stage: breadth first over the places of the boxes and the side where the kid is. */
  const solve = n => {
    const st = R.start(n), { w } = st, size = w * st.h, dirs = [-1, 1, -w, w], wall = Array.from({ length: size }, (_, i) => st.walls.has(i)), mark = Array.from({ length: size }, (_, i) => st.marks.has(i));
    const area = new Uint32Array(size), queue = new Uint16Array(size);
    let pass = 0;
    /** Marks in `area` where the kid gets to, and gives the first of those places. */
    const walk = (full, from) => {
      let first = from, len = 1;
      area[from] = ++pass; queue[0] = from;
      for (let i = 0; i < len; i++) for (const d of dirs) { const c = queue[i] + d; if (!wall[c] && !full[c] && area[c] !== pass) { area[c] = pass; queue[len++] = c; if (c < first) first = c; } }
      return first;
    };
    const full = new Uint8Array(size), key = (boxes, at) => String.fromCharCode(at, ...boxes);
    for (const b of st.boxes) full[b] = 1;
    let turn = [[Array.from(st.boxes).sort((x, y) => x - y), walk(full, st.at)]];
    const seen = new Set([key(...turn[0])]);
    for (let pushes = 0; turn.length; pushes++) {
      const next = [];
      for (const [boxes, at] of turn) {
        if (boxes.every(b => mark[b])) return pushes;
        full.fill(0);
        for (const b of boxes) full[b] = 1;
        walk(full, at);
        const mine = area.slice(), now = pass;
        for (const b of boxes) for (const d of dirs) {
          if (mine[b - d] !== now || wall[b + d] || full[b + d]) continue;
          full[b] = 0; full[b + d] = 1;
          const nb = boxes.map(x => (x === b ? b + d : x)).sort((x, y) => x - y), first = walk(full, b), k = key(nb, first);
          full[b] = 1; full[b + d] = 0;
          if (!seen.has(k)) { seen.add(k); next.push([nb, first]); }
        }
      }
      turn = next;
    }
    return -1;
  };
  const need = T.BOX_STAGES.map((_, n) => solve(n));
  assert.ok(need.every(n => n > 0), 'stages without a solution: ' + need.map((n, i) => (n > 0 ? '' : i + 1)).join(' '));
  assert.ok(need[0] <= 3 && need[need.length - 1] >= 20, 'from easy to hard: ' + need.join(' '));
  T.BOX_STAGES.forEach((s, n) => {
    const st = R.start(n), rows = s.split('/');
    assert.ok(rows.every(r => r.length === rows[0].length) && st.w <= 9 && st.h <= 8, 'stage ' + (n + 1) + ' fits on a phone');
    assert.equal(st.boxes.length, st.marks.size);
    assert.equal([...rows[0], ...rows[rows.length - 1], ...rows.map(r => r[0]), ...rows.map(r => r[r.length - 1])].join('').replace(/#/g, ''), '', 'closed all around');
  });
  assert.equal(new Set(T.BOX_STAGES).size, T.BOX_STAGES.length);
  // stage 1: a straight way to the right
  const st = R.start(0), at = st.at;
  assert.equal(R.move(st, 'left'), null);
  assert.equal(R.move(st, 'right'), 'walk');
  assert.equal(R.move(st, 'right'), 'push');
  assert.equal(R.move(st, 'right'), 'push');
  assert.ok(R.done(st) && st.moves === 3);
  assert.equal(R.move(st, 'right'), null, 'the hedge holds the box');
  while (R.undo(st));
  assert.deepEqual([st.at, st.moves, R.done(st)], [at, 0, false]);
  assert.equal(R.path(st, st.boxes[0]), null);
  assert.equal(R.path(st, st.boxes[0] + 1).length, 5, 'around the box');
  assert.equal(R.stuck(st), false);
  st.boxes[0] = 1 + st.w;
  assert.equal(R.stuck(st), true);
});

test('RF-JOG-08: the snake eats in order, can reach everything, and only gets hurt on hard', () => {
  const T = loadEngine(), R = T.GameRules.snake;
  for (let seed = 1; seed <= 160; seed++) for (const hard of [false, true]) {
    const n = 1 + seed % 12, st = R.round(n, hard, dice(seed * 7919)), inside = ([x, y]) => x >= 0 && y >= 0 && x < st.w && y < st.h;
    const spots = [...st.stones, ...st.fruits, st.exit, st.start].map(p => p[0] + ',' + p[1]);
    assert.equal(new Set(spots).size, spots.length, 'nothing on top of another');
    assert.ok([...st.stones, ...st.fruits, st.exit].every(inside));
    const nums = st.fruits.map(f => f[2]).sort((a, b) => a - b);
    assert.ok(new Set(nums).size === nums.length && nums[nums.length - 1] < 100, 'two digits at most');
    if (!hard) assert.equal(nums.join(), Array.from(nums, (_, i) => i + 1).join());
    // every free place has two ways out, so the snake never gets into a dead end by itself
    const stone = (x, y) => !inside([x, y]) || st.stones.some(s => s[0] === x && s[1] === y), seen = new Set([st.start.join()]), q = [st.start];
    for (const [x, y] of q) for (const [dx, dy] of Object.values(R.ways)) if (!stone(x + dx, y + dy) && !seen.has([x + dx, y + dy].join())) { seen.add([x + dx, y + dy].join()); q.push([x + dx, y + dy]); }
    assert.equal(seen.size, st.w * st.h - st.stones.length);
    for (let y = 0; y < st.h; y++) for (let x = 0; x < st.w; x++) if (!stone(x, y)) assert.ok(Object.values(R.ways).filter(([dx, dy]) => !stone(x + dx, y + dy)).length >= 2);
  }
  const st = R.round(1, false, dice(3));
  Object.assign(st, { body: [[3, 3], [2, 3]], grow: 0, stones: [[3, 1]], fruits: [[5, 3, 1], [6, 3, 2]], exit: [8, 3], way: 'right' });
  assert.equal(R.step(st, 'right'), 'move');
  assert.equal(R.step(st, 'right'), 'eat');
  assert.equal(R.step(st, 'left'), 'last', 'it does not turn over its neck, so it goes on');
  assert.deepEqual([st.eaten, plain(st.hole)], [2, [8, 3]]);
  assert.equal(R.step(st, 'right'), 'move');
  assert.equal(R.step(st, 'right'), 'in');
  Object.assign(st, { body: [[3, 2]], fruits: [[4, 2, 1], [2, 2, 5]], hole: null });
  assert.equal(R.step(st, 'left'), 'wrong');
  assert.equal(st.fruits.length, 2);
  Object.assign(st, { body: [[3, 2]], way: 'up', grow: 0 });
  assert.equal(R.step(st, 'up'), 'bump');
  assert.equal(st.body.length, 1, 'it stays where it was');
  const ring = () => Object.assign(R.round(1, false, dice(3)), { body: [[4, 4], [5, 4], [5, 5], [4, 5], [3, 5], [3, 4]], grow: 0, stones: [], fruits: [], way: 'left' });
  assert.equal(R.step(Object.assign(ring(), { hard: true }), 'down'), 'bump', 'hard: its own body');
  assert.equal(R.step(ring(), 'down'), 'move', 'easy: it goes over itself');
  assert.equal(R.step(Object.assign(ring(), { hard: true }), 'left'), 'move', 'the tail leaves the place in time');
});

test('RF-JOG-09: every order of the fishing can be done with the fish that come', () => {
  const T = loadEngine(), R = T.GameRules.fishing;
  for (let seed = 1; seed <= 120; seed++) for (const hard of [false, true]) {
    const rnd = dice(seed * 104729);
    for (let n = 0; n < R.ORDERS; n++) {
      const o = R.order(n, hard, rnd);
      if (!hard) assert.ok(o.want.every(x => x.n >= 1 && x.n <= 3) && new Set(o.want.map(x => x.kind)).size === o.want.length);
      let fish = 0, last = 'ok';
      for (; fish < 80 && last !== 'done'; fish++) { const f = R.fish(o, hard, [], rnd); last = R.take(o, f); assert.ok(f.n >= 1 && f.n <= 9); }
      assert.equal(last, 'done', 'seed ' + seed + ' order ' + n);
      assert.equal(R.left(o), 0);
    }
  }
  // a boot in the water is of no use: the next fish is always one of the order
  for (let i = 0; i < 60; i++) assert.equal(R.fish({ want: [{ kind: 'red', n: 2 }], got: [] }, false, [{ boot: true }, { kind: 'blue', n: 3 }], dice(i + 1)).kind, 'red');
  // with two colors in the order, the one that is missing in the water comes first
  for (let i = 0; i < 60; i++) assert.equal(R.fish({ want: [{ kind: 'red', n: 3 }, { kind: 'purple', n: 2 }], got: [] }, false, [{ kind: 'red', n: 1 }, { kind: 'red', n: 2 }], dice(i + 1)).kind, 'purple');
  const o = { sum: 10, have: 0, got: [] };
  assert.equal(R.take(o, { n: 7 }), 'ok');
  assert.equal(R.take(o, { n: 4 }), 'no', 'too much goes back');
  assert.equal(R.take(o, { n: 3 }), 'done');
  const c = { want: [{ kind: 'red', n: 1 }, { kind: 'blue', n: 1 }], got: [] };
  assert.deepEqual([R.take(c, { kind: 'yellow' }), R.take(c, { kind: 'red' }), R.take(c, { kind: 'red' }), R.take(c, { kind: 'blue' })], ['no', 'ok', 'no', 'done']);
});

test('RF-JOG-10: who jumps well wins the race, who does not still arrives, and the level helps a little', () => {
  const T = loadEngine(), R = T.GameRules.race;
  /** Runs a race. skill = how often the kid jumps at the right time; swims = taps per second in the pool. */
  const run = (hard, skill, seed, level = 1, swims = 6) => {
    const rnd = dice(seed), st = R.start(R.track(hard, rnd), hard, level, rnd), me = st.run[0];
    let asked = 0, stroke = 0;
    for (let k = 0; k < 60 * 120 && !me.place; k++) {
      const fence = st.track.fences[me.next];
      if (R.wet(st, me)) { stroke -= 1 / 60; if (stroke <= 0 && rnd() < skill) { R.tap(st, me); stroke = 1 / swims; } }
      else if (fence - me.x < 34 && fence > me.x && asked !== fence) { asked = fence; if (rnd() < skill) R.tap(st, me); }
      R.step(st, 1 / 60, rnd);
    }
    return { place: me.place, t: st.t };
  };
  const many = (hard, skill, level) => { const all = Array.from({ length: 40 }, (_, i) => run(hard, skill, 1 + i * 31, level)); return { wins: all.filter(r => r.place === 1).length / 40, mean: all.reduce((s, r) => s + r.place, 0) / 40, t: all.reduce((s, r) => s + r.t, 0) / 40, all }; };
  const res = { easyGood: many(false, 1), easySoSo: many(false, 0.6), easyNone: many(false, 0), hardGood: many(true, 1), hardSoSo: many(true, 0.6), hardGood20: many(true, 1, 20) };
  for (const [k, r] of Object.entries(res)) assert.ok(r.all.every(x => x.place >= 1 && x.t < 75), k + ': everybody arrives');
  const text = Object.entries(res).map(([k, r]) => k + ' ' + Math.round(r.wins * 100) + '% ' + r.mean.toFixed(1) + 'º ' + r.t.toFixed(0) + 's').join(' | ');
  assert.ok(res.easyGood.wins > 0.95, text);
  assert.ok(res.easySoSo.wins > 0.35, text);
  assert.ok(res.easyNone.wins < 0.1, text);
  assert.ok(res.hardGood.wins > 0.75, text);
  assert.ok(res.hardSoSo.wins < 0.5, text);
  assert.ok(res.hardGood20.t < res.hardGood.t, text);
});
