'use strict';
/* Scenery of the play area and of each game (RF-JOG-01..05), with the painter of ui/scenery.js. They fill the whole
 * screen; the board, the characters and the buttons go on top. */

const chance = PetPlay.chance;
/** Buildings side by side, with some windows lit. */
const skyline = (p, y, seed, color, lit, low, high) => {
  for (let x = -6, i = 0; x < p.w; i++) {
    const w = 18 + Math.floor(chance(seed, i) * 16), h = Math.round((low + chance(seed, i + 50) * (high - low)) * p.h);
    p.r(x, y - h, w - 1, h, color);
    if (i % 3 === 1) p.r(x + w / 2 - 1, y - h - 9, 2, 9, color);
    for (let wy = y - h + 5; wy < y - 4; wy += 7) for (let wx = x + 3; wx < x + w - 5; wx += 6) if (chance(seed + wx, wy) > 0.55) p.r(wx, wy, 3, 4, lit);
    x += w;
  }
};
const balloon = (p, t, i) => p.s('balloon', chance(11, i) * (p.w - 16) + Math.sin(t / 1300 + i) * 3, p.h - ((t / (70 + i * 16) + chance(12, i) * 300) % (p.h + 60)) + 34);
/** The far side of a lake, down to the water at y: mountains, hills and pines. */
const lake = (p, y) => {
  const { w } = p, peak = (x, high, half, c, snow) => { for (let i = 0; i < high; i++) { const r = half * i / high; p.r(x - r, y - high + i, r * 2, 1, i < high * 0.24 ? '#F4FAFF' : c); p.r(x, y - high + i, r, 1, i < high * 0.24 ? '#D3E4F5' : snow); } };
  for (let x = -10, i = 0; x < w + 40; x += 58, i++) peak(x, 40 + chance(51, i) * 24, 46, '#8FB2DE', '#7A9ECF');
  for (let x = 16, i = 0; x < w + 40; x += 66, i++) { const high = 22 + chance(52, i) * 14; for (let k = 0; k < high; k++) { const r = 44 * k / high; p.r(x - r, y - high + k, r * 2, 1, '#6B93C6'); } }
  for (let x = 0, i = 0; x < w + 30; x += 52, i++) p.o(x, y + 2, 44, 11 + chance(53, i) * 6, i % 2 ? '#74B874' : '#8CCB84');
  for (let x = 2, i = 0; x < w; x += 19 + chance(54, i) * 26, i++) if (chance(55, i) > 0.3) p.s('pine', x, y + 1 + (i % 3) * 2);
  p.r(0, y - 2, w, 2, '#5FA06A');
};
/** Where the grass of the square starts: behind the pet, that sits over the board or beside it. */
const lawn = p => Math.round(p.h * (p.w > p.h ? 0.5 : 0.27));

/** Where the grass of the picnic starts. */
const picnic = p => Math.round(Math.min(p.h * 0.19, 84));

Object.assign(SCENES, {
  /* a fair day, for the list of the games */
  g_play: {
    sky: p => p.b(0, p.h - 24, SKY.day),
    air(p, t) { fair(p, t, null, [[26, 280, 20]]); },
    still(p) {
      const { w, h } = p, y = h - 24;
      p.o(w * 0.24, y + 1, 58, 17, '#A9DBA2'); p.o(w * 0.8, y + 1, 66, 13, '#93CE93');
      p.row('fence', y + 3);
      grass(p, y + 1, ['#B4E07C', '#83C95C', '#5FA848']);
      p.s('circus', w - 84, y + 9); p.s('bush', w - 26, y + 11);
      for (let i = 0; i < 5; i++) p.s('flower', chance(18, i) * (w - 90), i % 2 ? h - 1 : y + 13);
    },
    live(p, t) { for (let i = 0; i < 3; i++) balloon(p, t, i); },
  },
  /* the garden of the boxes */
  g_boxes: {
    sky: p => p.b(0, p.h - 40, SKY.day),
    air(p, t) { fair(p, t, [p.w * 0.72, 16, 8], [[26, 280, 30], [44, 400, 120]]); },
    still(p) {
      const { w, h } = p, y = h - 34;
      p.o(w * 0.2, y, 60, 20, '#A9DBA2'); p.o(w * 0.8, y, 70, 15, '#93CE93');
      for (let x = -8, i = 0; x < w; x += 19, i++) p.s(i % 4 === 1 ? 'bx_tree' : 'bx_hedge', x, y + 4);
      grass(p, y + 3, ['#B4E07C', '#83C95C', '#5FA848']);
      p.r(0, y + 12, w, h, '#D9B07C'); p.r(0, y + 13, w, h, '#F2D5AC');
      for (let i = 0; i < w / 7; i++) p.r(chance(24, i) * w, y + 16 + chance(25, i) * 16, 3, 1, i % 2 ? '#DDB688' : '#FBE9CC');
      p.s('bx_box', 4, y + 26); p.s('bx_box', 20, y + 32); p.s('bx_box', 11, y + 9); p.s('bx_done', w - 26, y + 30);
    },
  },
  /* the lawn of the snake, with its hole and the fruits */
  g_snake: {
    sky: p => p.b(0, p.h - 46, SKY.day),
    air(p, t) { fair(p, t, [p.w * 0.6, 16, 8], [[28, 280, 60]]); },
    still(p) {
      const { w, h } = p, y = h - 40;
      p.o(w * 0.3, y, 66, 18, '#A9DBA2'); p.o(w * 0.86, y, 60, 22, '#93CE93');
      p.row('fence', y + 3); p.s('tree', w - 44, y + 10);
      grass(p, y + 3, ['#B4E07C', '#83C95C', '#5FA848']);
      p.o(20, h - 14, 17, 7, '#7A4A2A'); p.o(20, h - 15, 16, 6, '#C48A57'); p.o(20, h - 14, 12, 4, '#3A2218');
      p.s('sn_red', w - 34, h - 6); p.s('sn_gold', w - 18, h - 12); p.s('sn_red', 36, h - 22); p.s('flower', 2, h - 24);
    },
  },
  /* the lake, seen from the pier */
  g_fishing: {
    sky: p => p.b(0, p.h - 40, SKY.day),
    air(p, t) { fair(p, t, [p.w * 0.6, 14, 7], [[24, 280, 30], [40, 400, 140]]); },
    still(p) {
      const { w, h } = p, y = h - 38;
      lake(p, y); p.s('fs_cabin', w - 68, y + 3);
      p.r(0, y, w, h, '#4CC0B0'); p.r(0, y + 12, w, h, '#37A79F');
      p.r(0, h - 15, w, 15, '#5E3A2C'); p.r(0, h - 14, w, 9, '#C48A57'); p.r(0, h - 14, w, 1, '#E3B27E');
      for (let x = 4; x < w; x += 17) { p.r(x, h - 13, 1, 8, '#8A5630'); p.r(x + 6, h - 5, 4, 5, '#8A5630'); }
    },
    live(p, t) { for (let x = -14 + t / 110 % 15; x < p.w; x += 15) { p.r(x, p.h - 36, 9, 1, '#D5FBF0'); p.r(x + 5, p.h - 28, 7, 1, '#8FE0D2'); } },
  },
  /* the last steps of the race */
  g_race: {
    sky: p => p.b(0, p.h - 44, SKY.day),
    air(p, t) { fair(p, t, [p.w * 0.6, 14, 7], [[24, 280, 30], [40, 400, 140]]); },
    still(p) {
      const { w, h } = p, y = h - 30;
      p.o(w * 0.2, y - 6, 66, 24, '#A9DBA2'); p.o(w * 0.84, y - 6, 70, 18, '#93CE93'); p.s('tree', w - 48, y - 4); p.s('tree', -14, y - 2);
      grass(p, y - 6, ['#B4E07C', '#83C95C', '#5FA848']); p.r(0, y, w, h, '#FFF6E4');
      for (let i = 0; i < 2; i++) p.r(0, y + 2 + i * 14, w, 13, i ? '#F2B27E' : '#DE9365');
      for (let k = 0; k < 8; k++) for (let i = 0; i < 3; i++) p.r(w * 0.66 + i * 4, y + 2 + k * 4, 4, 4, (i + k) % 2 ? '#2E1D29' : '#FFFFFF');
      p.s('rc_fence0', 12, y + 12); p.s('rc_fence1', 28, h - 3); p.s('flags', w / 2 - 32, y - 30);
    },
    live(p, t) { for (let i = 0; i < 2; i++) balloon(p, t, i); },
  },
  /* the gate of the park, for its card */
  g_park: {
    sky: p => p.b(0, p.h - 26, SKY.day),
    air(p, t) { fair(p, t, [p.w * 0.36, 13, 7], [[26, 260, 40], [44, 360, 150]]); },
    still(p) {
      const { w, h } = p, y = h - 20;
      p.o(w * 0.5, y, 70, 22, '#A9DBA2'); p.o(w * 0.92, y, 60, 26, '#93CE93');
      p.s('tree', w - 40, y - 1); p.row('fence', y + 1);
      grass(p, y, ['#B4E07C', '#83C95C', '#5FA848']);
      p.r(0, y + 9, w, h, '#A9845A'); p.r(0, y + 10, w, h, '#EED6A4');
      for (let x = Math.max(96, w - 136); x < w; x += 170) p.s('pk_slide', x, y + 6);
      p.s('pk_gate', 4, y + 12);
    },
    live(p, t) { for (let i = 0; i < 3; i++) balloon(p, t, i); },
  },
  /* bath time: the bubbles come out of the tub */
  g_bubbles: {
    still(p) {
      const { w, h } = p, c = Math.round(w / 2), y = h - 22, b = y - 74;
      p.r(0, 0, w, y, '#BFEBEE');
      for (let x = c % 14 - 14; x < w; x += 14) { p.r(x, 0, 1, y, '#9FDAE0'); for (let at = y % 14 + 2; at < y; at += 14) p.r(x + 3, at, 4, 1, '#E9FBFB'); }
      for (let at = y % 14; at < y; at += 14) p.r(0, at, w, 1, '#9FDAE0');
      p.r(0, b, w, 13, '#4FB9C4'); p.r(0, b, w, 1, '#2F8E9E'); p.r(0, b + 12, w, 1, '#2F8E9E');
      for (let x = c % 14 - 7; x < w; x += 14) { p.o(x, b + 6, 3, 3, '#D9F8F7'); p.o(x, b + 6, 1, 1, '#FF9CBC'); }
      for (let i = 0; i < 3; i++) p.r(c - 82, 78 + i * 9, 32, 10, SKY.day[i]);
      p.o(c - 74, 104, 12, 4, '#7DBB55'); p.o(c - 56, 105, 9, 5, '#5FA34C');
      p.s('window', c - 90, 111);
      p.s('shelf', c + 50, 116); p.s('frame', c + 56, 76);
      p.r(0, y, w, h - y, '#F6FBFF'); p.r(0, y, w, 1, '#8FC3DA');
      for (let r = 0; r < 3; r++) for (let x = c % 16 - 16 + r % 2 * 8; x < w; x += 16) p.r(x, y + 1 + r * 8, 8, 8, '#CBE6F2');
    },
  },
  /* a picnic: the cards go on the cloth */
  g_memory: {
    sky: p => p.b(0, picnic(p), SKY.day),
    air(p, t) { fair(p, t, [p.w * 0.6, 16, 8], [[30, 260, 10], [48, 380, 90]]); },
    still(p) {
      const { w, h } = p, y = picnic(p), low = h < 100; // low: the end of the game, with the flowers beside the characters
      p.o(w * 0.3, y + 1, 70, 16, '#A9DBA2'); p.o(w * 0.85, y + 1, 60, 20, '#93CE93');
      p.s('tree', -16, y + 9); p.s('tree', w - 38, y + 13, true); p.s('bush', w - 66, y + 6);
      grass(p, y, ['#B4E07C', '#8ACB60', '#62AC4B']);
      for (let i = 0; i < (low ? 6 : 16); i++) p.s(i % 5 ? 'flower' : 'mushrooms', low ? (i % 2 ? w - 13 - i * 2 : i * 2) : chance(21, i) * w - 4, low ? h - 2 - (i >> 1) * 16 : y + 22 + chance(22, i) * (h - y - 18));
    },
    live(p, t) {
      for (let i = 0; i < 3; i++) { const k = t / 900 + i * 2, x = p.w * chance(9, i) + Math.sin(k) * 14, at = p.h * (0.3 + i * 0.3) + Math.cos(k * 1.4) * 8, f = Math.floor(t / 150 + i) % 2; p.r(x - 1 - f, at, 2, 2, ['#FF9CBC', '#FFE27A', '#FFF'][i]); p.r(x + 1 + f, at, 2, 2, ['#FF9CBC', '#FFE27A', '#FFF'][i]); p.r(x, at, 1, 3, '#5E3A2C'); }
    },
  },
  /* the classroom: the game goes on the blackboard */
  g_ttt: {
    still(p) {
      const { w, h } = p, y = h - 34, c = Math.round(w / 2);
      p.r(0, 0, w, y, '#FBE3A6');
      for (let at = 8, k = 0; at < y; at += 12, k++) for (let x = (c + k % 2 * 9) % 18 - 18; x < w; x += 18) { p.r(x + 4, at, 3, 1, '#F3D283'); p.r(x + 5, at - 1, 1, 3, '#F3D283'); }
      p.s('flags', c - 64, 44); p.s('flags', c, 44, true);
      p.r(0, y - 34, w, 34, '#8CCBB4'); p.r(0, y - 35, w, 2, '#E8F7EE'); p.r(0, y - 3, w, 3, '#4E8F7C');
      for (let x = c % 13; x < w; x += 13) p.r(x, y - 32, 1, 29, '#74B7A0');
      planks(p, y, ['#E9B27C', '#D69A64', '#AF7549']);
      p.s('plant', -2, h - 6); p.s('toys', w - 32, h - 5);
      if (w > 240) { p.s('shelf', c - 160, h * 0.44); p.s('frame', c + 130, h * 0.36); p.s('lamp', w - 62, y + 6); }
    },
  },
  /* the city at the end of the day */
  g_blocks: {
    still(p) {
      const { w, h } = p, y = h - 40;
      p.b(0, y, ['#3A2D6E', '#553A85', '#80478F', '#B85C8C', '#E88A78', '#F9BC7C']);
      p.s('fullmoon', w - 34, 66);
      skyline(p, y, 5, '#7A4A8C', '#C98AA8', 0.18, 0.42);
      skyline(p, y, 9, '#3B2C63', '#FFD98A', 0.08, 0.28);
      p.r(0, y, w, h - y, '#8A4B52'); p.r(0, y, w, 4, '#C9797A'); p.r(0, y + 4, w, 1, '#5C2E3F');
      for (let r = 0; y + 5 + r * 7 < h; r++) { p.r(0, y + 11 + r * 7, w, 1, '#6C3946'); for (let x = r % 2 * 8; x < w; x += 16) p.r(x, y + 5 + r * 7, 1, 6, '#6C3946'); }
    },
    live(p, t) { twinkle(p, t, 18, p.h * 0.4, 6); },
  },
  /* the beach, with the sand where the game says */
  g_volley: {
    sky: (p, y) => p.b(0, (y || p.h - 30) - 34, ['#5DBBEF', '#84CFF5', '#ACE1F8', '#D6F2FB']),
    air(p, t) { fair(p, t, [p.w * 0.3, 44, 11], [[40, 300, 60], [74, 420, 140]]); },
    still(p, y) {
      const { w, h } = p, sea = (y = y || h - 30) - 34;
      p.o(w * 0.18, sea + 1, 44, 9, '#7FBF9C'); p.o(w * 0.18 + 26, sea + 1, 30, 6, '#95CFA9');
      p.b(sea, y - 6, ['#2F8FD0', '#46AEE0', '#6CCBEA']);
      p.r(0, sea, w, 1, '#D8F4FB');
      p.r(0, y - 8, w, h, '#F6DDA2'); p.r(0, y + 5, w, h, '#F2D08C');
      for (let i = 0; i < w / 3; i++) p.r(chance(2, i) * w, y - 3 + chance(4, i) * (h - y), 2, 1, i % 2 ? '#E2B56C' : '#FBEBC0');
      p.s('palm', w - 46, y - 1);
      if (w > 250) { p.s('parasol', 6, y + 2); p.s('castle', 52, y); p.s('palm', -18, y - 4, true); }
      p.s('starfish', w - 22, y + 24); p.s('shell', 10, y + 20);
    },
    live(p, t, y) {
      const sea = (y = y || p.h - 30) - 34;
      p.s('boat', Math.round(p.w * 0.34 + Math.sin(t / 3000) * 16), sea + 8 + Math.floor(t / 700) % 2);
      for (let i = 0; i < 12; i++) p.r((chance(6, i) * p.w + t / 300) % p.w, sea + 5 + i * 1.8, 5 + i % 3 * 2, 1, '#B9ECF8');
      const f = Math.round(Math.sin(t / 900) * 1.6);
      p.r(0, y - 9 + f, p.w, 2, '#FFFFFF');
    },
  },
  /* the square, with the lamps on */
  g_checkers: {
    sky: p => p.b(0, lawn(p), ['#6F9BD8', '#A9A6DB', '#F0AFA8', '#FBD49A']),
    air(p, t) { fair(p, t, null, [[40, 340, 40]]); },
    still(p) {
      const { w, h } = p, y = lawn(p), c = Math.round(w / 2);
      p.o(w * 0.2, y + 1, 70, 40, '#7FB58F'); p.o(w * 0.85, y + 1, 80, 54, '#6FA98A'); p.o(c, y + 1, 60, 26, '#8FC29A');
      p.s('tree', -20, y + 14); p.s('tree', w - 34, y + 18, true);
      for (let x = -8; x < w; x += 30) p.s('bush', x, y + 9);
      grass(p, y + 4, ['#A9D673', '#7ABB57', '#559A45']);
      p.r(0, y + 34, w, h, '#E3C79C'); p.r(0, y + 34, w, 1, '#B08E62');
      for (let r = 0; y + 35 + r * 10 < h; r++) { p.r(0, y + 44 + r * 10, w, 1, '#CBA878'); for (let x = r % 2 * 11 - 4; x < w; x += 22) p.r(x, y + 35 + r * 10, 1, 9, '#CBA878'); }
      for (const x of [c - 88, c + 84]) { p.r(x, y - 60, 3, 84, '#3B3A55'); p.r(x - 3, y + 22, 9, 3, '#3B3A55'); p.r(x - 4, y - 74, 11, 14, '#FFE9A0'); p.r(x - 5, y - 77, 13, 3, '#3B3A55'); p.r(x - 5, y - 60, 13, 2, '#3B3A55'); }
    },
    live(p, t) {
      const y = lawn(p), c = Math.round(p.w / 2);
      p.ctx.globalAlpha = 0.16 + 0.03 * (Math.floor(t / 600) % 2);
      for (const x of [c - 87, c + 85]) p.o(x, y - 67, 20, 20, '#FFF0A8');
      p.ctx.globalAlpha = 1;
    },
  },
});
