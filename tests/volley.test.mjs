// The balance of the pet volleyball (RF-JOG-05): the real src/js/ui/games/volley.js, without a screen, against simulated kids.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../tools/files.mjs';

const nothing = () => {};
/** The game with its own dice, so every run plays the same matches. */
function game(seed) {
  const random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const el = () => ({ classList: { add: nothing, remove: nothing }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0 }) });
  const g = new Function('Math', 'PETS', '$', 'Sound', 'Sparks', 'floatText', 'burst', 't', 'petWithArticle', 'Play', 'ACTIONS', 'GAME', 'setTimeout', 'faceBadge', 'petFace',
    read('src/js/ui/games/volley.js') + '\n;return { Volley, VB, VB_HOME };')(Object.create(Math, { random: { value: random } }), [], el, { play: nothing }, { add: nothing, draw: (_, l) => l }, nothing, nothing, () => '', () => '', { alive: () => true, end: nothing }, {}, {}, nothing, () => '', () => '');
  g.Volley.st = { ctx: { token: 0, P: {} }, cv: el(), rival: 'capi', keys: {}, parts: [], spin: 0, k: 0.6, x0: 0, y: 200, c: { z: 2 }, lift: 42 / 0.6 - g.VB.PR, p: [{}, {}] };
  return Object.assign(g, { random });
}
/** How many of `n` matches the kid wins. kid(see, me, frame, random) gives the keys; `see(d)` is the ball of d frames ago. */
function wins(kid, { hard = false, n = 100 } = {}) {
  const { Volley, VB, VB_HOME, random } = game(20261223), s = Volley.st;
  let won = 0;
  for (let m = 0; m < n; m++) {
    Volley.hard = hard;
    Object.assign(s, { score: [0, 0], over: false, pause: 0, wait: 0, keys: {}, lastPoint: 0, tried: null, p: VB_HOME.map(x => ({ x, y: VB.G, vx: 0, vy: 0 })) });
    Volley.serve(0);
    const seen = [];
    for (let f = 0; s.score[0] < VB.WIN && s.score[1] < VB.WIN && f < 60 * 300; f++) {
      seen.push({ ...s.ball });
      s.keys = kid(d => seen[Math.max(0, seen.length - 1 - d)], s.p[0], f, random, s.keys) || s.keys;
      Volley.step();
    }
    if (s.score[0] >= VB.WIN) won += 1;
  }
  return Math.round(won / n * 100);
}
/** 4 years: chooses an arrow every half a second, half a second late, and gets the side wrong 3 times in 10. all: also while the ball is far. */
const four = all => (see, me, f, random) => {
  if (f % 30) return null;
  const x = see(30).x, right = (x > me.x) === random() > 0.3;
  return x < 190 || all ? { [right ? 'right' : 'left']: true } : {};
};
/** Follows the ball (5 and 6 years), or goes to where it will fall (7 or more), `late` frames later. */
const goes = (x, me, dead) => ({ left: x - me.x < -dead, right: x - me.x > dead });
const five = (see, me, f) => (f % 10 ? null : goes(see(24).x > 172 ? 70 : see(24).x - 9, me, 9));
const seven = (see, me, f, random) => {
  if (f % 8) return null;
  let { x, y, vx, vy } = see(20);
  while (y < 212) { vy += 0.22; x += vx; y += vy; if (x < 9 || x > 311) vx = -vx; }
  return goes(x > 166 ? 70 : x - 8 + (random() + random() - 1) * 32, me, 8);
};

test('volleyball, easy: who tries the arrows wins, who only jumps or does nothing does not', () => {
  assert.ok(wins(() => ({})) <= 10, 'nothing');
  assert.ok(wins((see, me, f) => ({ jump: f % 30 < 8 })) <= 40, 'only jumps');
  assert.ok(wins(four(false)) >= 50, '4 years');
  assert.ok(wins(four(true)) >= 50, '4 years, always with an arrow');
  assert.ok(wins(five) >= 70, '5 and 6 years');
  assert.ok(wins(seven) >= 95, '7 years');
});
test('volleyball, hard: following the ball is not enough', () => {
  assert.ok(wins(five, { hard: true, n: 40 }) <= 20);
});
