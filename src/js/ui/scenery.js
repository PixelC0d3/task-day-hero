'use strict';
/* Scenery: the backgrounds of the house (RF-ITM-01) and of the games, painted in a small canvas where one pixel is one
 * pixel of the art. still() is painted once per size; live() goes on top a few times a second (clouds, waves, fire). */

/** Painter over a canvas: r = rectangle, o = ellipse, b = bands, s = sprite by its left and base. */
function painter(ctx, w, h) {
  const fill = c => { ctx.fillStyle = c; };
  return {
    ctx, w, h,
    r(x, y, rw, rh, c) { fill(c); ctx.fillRect(Math.round(x), Math.round(y), Math.round(rw), Math.round(rh)); },
    o(cx, cy, rx, ry, c) {
      fill(c);
      for (let y = -Math.floor(ry); y <= ry; y++) { const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - y * y / (ry * ry + 0.01)))); if (half) ctx.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2, 1); }
    },
    /** Bands from y0 to y1, one color each, with a dotted line between them. */
    b(y0, y1, colors) {
      const n = colors.length, step = (y1 - y0) / n;
      colors.forEach((c, i) => {
        const y = Math.round(y0 + i * step);
        this.r(0, y, w, y1 - y, c);
        if (i) for (let x = 0; x < w; x += 2) { ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x + 1, y - 3, x % 4 ? 0 : 1, 1); }
      });
    },
    s(name, x, base, flip) { Pixels.draw(ctx, name, x, base - SPRITE[name].h, 1, flip); },
    /** Repeats a sprite from side to side. */
    row(name, base) { for (let x = -4; x < w; x += SPRITE[name].w - 1) this.s(name, x, base); },
  };
}
/** Time of the day for the sky of the window and for the pet's sleep. */
function dayPart() { const h = Clock.now().getHours(); return h < 6 || h >= 20 ? 'night' : h >= 17 ? 'dusk' : 'day'; }
const SKY = { day: ['#7CCBF2', '#A5DEF7', '#D2F0FA'], dusk: ['#8E7CC3', '#EE9C8C', '#FBCF94'], night: ['#202A56', '#2E3B70', '#44558F'] };
/** What is written over a scene, in its pixels: the sun, the moon and the stars stay out of there. */
function written(c, z) {
  const at = c.getBoundingClientRect(), text = document.createRange(), box = c.closest('.front') || c.parentElement;
  return [box.matches('.celeb-stage') ? [c.width / 2, 0, c.width, 22] : [], ...[...box.querySelectorAll('h1,.nm,.bubble,.ibtn,.fig')].flatMap(el => {
    text.selectNodeContents(el);
    const gap = el.matches('.fig') ? -8 : 3; // a character has empty sides; its head may have a hat (or the orange of Capi)
    return [...(el.matches('h1,.nm') ? text : el).getClientRects()].map(r => [(r.left - at.left) / z - gap, (r.top - at.top) / z, (r.right - at.left) / z + gap, (r.bottom - at.top) / z]);
  })];
}
const clear = (p, x, y, d) => !(p.no || []).some(n => x < n[2] && x + d > n[0] && y < n[3] && y + d > n[1]);
/** The moon at (x, base) or in the first clear place of the top, from the right; a small one when the big one does not fit. */
function moon(p, x, base) {
  for (const d of [22, 14]) {
    const places = [[x, base]];
    for (let a = p.w - d - 6; a > 3; a -= 6) places.push([a, d + 4]);
    const place = places.find(([a, y]) => clear(p, a, y - d, d));
    if (!place) continue;
    const [a, y] = place;
    if (d > 14) return p.s('fullmoon', a, y);
    p.o(a + 7, y - 7, 7, 7, '#E6CB86'); p.o(a + 6, y - 8, 6, 6, '#FFF3C4');
    return p.r(a + 6, y - 10, 3, 2, '#F1DA97');
  }
}
const twinkle = (p, t, n, y1, seed) => {
  for (let i = 0; i < n; i++) {
    const x = PetPlay.chance(seed, i) * p.w, y = PetPlay.chance(seed, i + 40) * y1, on = Math.floor(t / 420 + i * 1.7) % 5;
    if (!clear(p, x - 2, y - 2, 4)) continue;
    p.r(x, y, 1, 1, on ? '#FFF6CF' : '#8FA0D8');
    if (!on && i % 3 === 0) { p.r(x - 1, y, 3, 1, '#FFFDEB'); p.r(x, y - 1, 1, 3, '#FFFDEB'); }
  }
};
/** Sun [x, y, radius], a little lower when that takes it from behind a text or a button, and clouds [base, speed, start]. */
const fair = (p, t, sun, clouds) => {
  if (sun) {
    const [x, top, r] = sun, y = top + ([0, 9, 18, 27].find(d => clear(p, x - r, top + d - r, r * 2)) || 0);
    p.o(x, y, r, r, '#FFE27A'); p.o(x, y, r - 2, r - 2, '#FFF6C4');
  }
  for (const [y, speed, off] of clouds) p.s('puff', Math.round((t / speed + off) % (p.w + 60)) - 45, y);
};
const planks = (p, y, [light, main, line]) => {
  p.r(0, y, p.w, p.h - y, main);
  for (let k = 0, at = y, gap = 5; at < p.h; k++, at += gap, gap += 2) {
    p.r(0, at, p.w, 1, line);
    p.r(0, at + 1, p.w, 1, light);
    for (let x = k % 2 * 19 + 7; x < p.w; x += 38) p.r(x, at, 1, gap, line);
  }
};
const grass = (p, y, [light, main, dark]) => {
  p.r(0, y, p.w, p.h - y, main);
  p.r(0, y, p.w, 1, light);
  for (let i = 0; i < p.w / 5; i++) {
    const x = PetPlay.chance(3, i) * p.w, at = y + 3 + PetPlay.chance(5, i) * (p.h - y - 5);
    p.r(x, at, 1, 2, i % 3 ? dark : light); p.r(x + 1, at + 1, 1, 1, i % 3 ? dark : light); p.r(x - 1, at + 1, 1, 1, i % 3 ? dark : light);
  }
};

const fireflies = (p, t) => { for (let i = 0; i < 6; i++) { const k = t / 1500 + i * 3; if (Math.floor(t / 500 + i) % 3) p.r(p.w * PetPlay.chance(7, i) + Math.sin(k) * 10, p.h * 0.6 + Math.cos(k) * 12, 1, 1, '#E9FF9C'); } };
/* light over the land of the outdoor scenes */
const TINT = { dusk: 'rgba(255,140,90,.18)', night: 'rgba(30,40,104,.58)' };

/* sky = [height of the land, colors of the day], or what paints it in the games (always by day). It is apart from the land, with
 * air() between them: the sun, the clouds and the stars stay behind the trees and the houses. */
const SCENES = {
  house: {
    still(p) {
      const { w, h } = p, y = h - 27, c = Math.round(w / 2);
      p.r(0, 0, w, y, '#FAD6A0');
      for (let x = (c % 14) - 14; x < w; x += 14) { p.r(x, 0, 7, y, '#F6C888'); for (let k = 5; k < y; k += 14) { p.r(x + 10, k, 1, 3, '#F0B56E'); p.r(x + 9, k + 1, 3, 1, '#F0B56E'); } }
      p.r(0, y - 14, w, 14, '#F2E3CB'); p.r(0, y - 15, w, 1, '#FFF8EA'); p.r(0, y - 13, w, 1, '#D8BE9C');
      for (let x = (c % 16) - 12; x < w; x += 16) { p.r(x, y - 10, 11, 7, '#DCC5A4'); p.r(x + 1, y - 9, 10, 6, '#FBF1DF'); }
      p.r(0, y - 2, w, 2, '#B98A62');
      const sky = SKY[dayPart()], wx = c - 23;
      for (let i = 0; i < 3; i++) p.r(wx + 8, y - 48 + i * 9, 32, 10, sky[i]);
      p.o(wx + 16, y - 20, 12, 5, '#7DBB55'); p.o(wx + 34, y - 19, 12, 5, '#5FA34C'); p.r(wx + 8, y - 21, 32, 3, '#5FA34C');
      if (dayPart() === 'night') { p.o(wx + 32, y - 42, 3, 3, '#FFF3C4'); p.r(wx + 13, y - 44, 1, 1, '#FFF'); p.r(wx + 27, y - 35, 1, 1, '#FFF'); p.r(wx + 15, y - 33, 1, 1, '#FFF'); }
      p.s('window', wx, y - 15);
      if (w > 104) { p.s('frame', Math.max(6, c - 43), y - 30); p.s('shelf', Math.min(w - 38, c + 28), y - 25); }
      planks(p, y, ['#E0A66E', '#CC8F58', '#A66C40']);
      p.o(c, h - 10, 50, 8, '#8E3E3A'); p.o(c, h - 11, 49, 8, '#D8574F'); p.o(c, h - 11, 44, 6.4, '#F5C560'); p.o(c, h - 11, 41, 5.6, '#E8705F'); p.o(c, h - 11, 25, 3, '#F9DDA8');
      if (w > 175) p.s('toys', 25, y + 9);
      p.s('lamp', w - 24, y + 5);
      p.s('plant', 0, y + 9);
    },
    live(p, t) {
      const y = p.h - 27, wx = Math.round(p.w / 2) - 23, part = dayPart();
      if (part !== 'night') { const x = Math.floor(t / 900) % 46; for (const [dx, dy, n] of [[0, 0, 7], [2, -1, 4]]) for (let i = 0; i < n; i++) { const at = wx + x + dx + i; if (at > wx + 9 && at < wx + 39 && (at < wx + 21 || at > wx + 25)) p.r(at, y - 40 + dy, 1, 1, '#FFFFFF'); } }
      if (part !== 'day') { p.ctx.globalAlpha = 0.2 + 0.03 * (Math.floor(t / 700) % 2); p.o(p.w - 11, y - 34, 26, 22, '#FFE9A0'); p.ctx.globalAlpha = 1; }
    },
  },
  bedroom: {
    still(p) {
      const { w, h } = p, y = h - 27, c = Math.round(w / 2);
      p.r(0, 0, w, y, '#D9C6F0');
      for (let x = (c % 18) - 18, k = 0; x < w; x += 9, k++) for (let at = 4 + k % 2 * 8; at < y - 4; at += 16) { p.r(x + 3, at, 1, 3, '#F3E9FF'); p.r(x + 2, at + 1, 3, 1, '#F3E9FF'); }
      p.r(0, y - 7, w, 7, '#F4E9F8'); p.r(0, y - 8, w, 1, '#B79CD6'); p.r(0, y - 2, w, 2, '#B79CD6');
      const sky = SKY[dayPart()];
      for (let i = 0; i < 3; i++) p.r(13, y - 45 + i * 9, 32, 10, sky[i]);
      p.s('window', 5, y - 12);
      p.s('flags', Math.max(46, c - 16), y - 46);
      p.s('frame', Math.max(56, c - 2), y - 27);
      planks(p, y, ['#F1CFA8', '#DDB184', '#BB8A60']);
      p.s('bed', Math.max(c - 4, w - 62), y + 6);
      p.o(c, h - 9, 46, 7, '#6E57A8'); p.o(c, h - 10, 45, 7, '#A98CE0'); p.o(c, h - 10, 39, 5.4, '#CDB6F4'); p.o(c, h - 10, 22, 2.6, '#F3E9FF');
      p.s('toys', 1, y + 8);
    },
    live(p, t) { if (dayPart() === 'night') { p.ctx.globalAlpha = 0.25; p.r(0, 0, p.w, p.h, '#2E3B70'); p.ctx.globalAlpha = 1; } },
  },
  backyard: {
    sky: [32],
    still(p) {
      const { w, h } = p, y = h - 32, c = Math.round(w / 2);
      p.o(c + 26, y - 1, 56, 17, '#A9DBA2'); p.o(c - 44, y, 50, 13, '#93CE93'); p.o(c + 74, y, 40, 11, '#93CE93');
      p.row('fence', y + 4);
      grass(p, y + 3, ['#B4E07C', '#83C95C', '#5FA848']);
      p.s('tree', -10, y + 11);
      p.s('kennel', w - 40, y + 8);
      if (w > 120) p.s('bush', w - 68, y + 7);
      for (const [x, at] of [[1, 15], [9, 28], [w - 11, 17], [w - 21, 30]]) p.s('flower', x, y + at);
    },
    air(p, t) { fair(p, t, [p.w - 20, 14, 7], [[24, 260, 30], [40, 380, 110]]); },
    live(p, t) { if (dayPart() === 'night') fireflies(p, t); },
  },
  beach: {
    sky: [54],
    moon: 0.44, // beside the palm tree
    still(p) {
      const { w, h } = p, y = h - 30, sea = y - 24;
      p.b(sea, y + 4, ['#2F8FD0', '#46AEE0', '#6CCBEA']);
      p.r(0, sea, w, 1, '#D8F4FB');
      p.r(0, y + 2, w, h - y, '#F6DDA2'); p.r(0, y + 6, w, h - y, '#F2D08C');
      for (let i = 0; i < w / 6; i++) p.r(PetPlay.chance(2, i) * w, y + 8 + PetPlay.chance(4, i) * 22, 2, 1, i % 2 ? '#E2B56C' : '#FBEBC0');
      p.s('palm', w - 48, h - 14);
      p.s('parasol', -8, h - 16);
      if (w > 160) p.s('castle', 16, h - 12);
      p.s('starfish', w - 14, h - 5); p.s('shell', 3, h - 3);
    },
    live(p, t) {
      const y = p.h - 30, sea = y - 24;
      const day = dayPart() !== 'night';
      if (day) p.s('boat', Math.round(p.w * 0.42 + Math.sin(t / 3000) * 14), sea + 7 + (Math.floor(t / 700) % 2));
      for (let i = 0; i < 9; i++) p.r((PetPlay.chance(6, i) * p.w + t / 300) % p.w, sea + 5 + i * 2, 5 + i % 3 * 2, 1, day ? '#B9ECF8' : '#7F9BD8');
      const f = Math.round(Math.sin(t / 900) * 1.6);
      p.r(0, y + 1 + f, p.w, 2, day ? '#FFFFFF' : '#A9BCEB'); for (let x = f + 4; x < p.w; x += 11) p.r(x, y + 3 + f, 6, 1, day ? '#EAF9FD' : '#93A6DC');
    },
    air(p, t) { fair(p, t, null, [[26, 300, 60]]); },
  },
  amazon: {
    sky: [28, ['#8FD6B4', '#B6E7C2', '#DDF5D0']],
    still(p) {
      const { w, h } = p, y = h - 28, c = Math.round(w / 2);
      for (let i = -1; i < w / 22 + 1; i++) { p.o(i * 22 + 6, y - 30 - i % 2 * 8, 17, 18, '#86C9A0'); }
      for (let i = -1; i < w / 26 + 1; i++) { p.r(i * 26 + 14, y - 30, 4, 20, '#5E9C82'); p.o(i * 26 + 16, y - 34 + i % 2 * 7, 16, 13, '#69B189'); }
      p.b(y - 13, y + 2, ['#3E9CC4', '#5CB9D6']);
      p.r(0, y - 13, w, 1, '#C9F0EF');
      p.s('lily', c - 40, y - 1); p.s('lily', c + 24, y - 5, true);
      grass(p, y, ['#9CCB5E', '#5FA348', '#437E3C']);
      p.s('jungle', -12, h - 12); p.s('jungle', w - 24, h - 14, true);
      p.s('mushrooms', 2, h - 5); p.s('fern', w - 30, h + 3, true);
    },
    live(p, t) {
      if (dayPart() === 'night') return fireflies(p, t);
      for (let i = 0; i < 6; i++) { const k = t / 1400 + i * 2; p.r(p.w * PetPlay.chance(9, i) + Math.sin(k) * 9, p.h * (0.25 + PetPlay.chance(9, i + 9) * 0.4) + Math.cos(k * 1.3) * 5, 2, 1 + Math.floor(t / 160 + i) % 2, ['#FFE27A', '#FF9FC0', '#FFFFFF'][i % 3]); }
      for (let i = 0; i < 5; i++) p.r((i * 31 + t / 260) % p.w, p.h - 38 + i * 2, 6, 1, '#BFEAF0');
    },
  },
  night: {
    still(p) {
      const { w, h } = p, y = h - 28, c = Math.round(w / 2);
      p.b(0, y, ['#1B2450', '#26316A', '#374685', '#5560A0']);
      if (h > 80) moon(p, w - 36, 40); // lower than that, the pines would hide it
      p.o(c - 40, y + 2, 62, 20, '#2F3E72'); p.o(c + 52, y + 2, 60, 15, '#35467E');
      for (let i = 0; i < w / 24 + 1; i++) p.s('pine', i * 24 - 12, y + 4 + i % 2 * 3);
      grass(p, y, ['#5B8F7E', '#36655F', '#264A4C']);
      p.s('tent', w - 50, y + 9);
    },
    live(p, t) {
      twinkle(p, t, 22, p.h * 0.5, 4);
      const y = p.h - 18, f = Math.floor(t / 180) % 2;
      if (p.h > 70) { // not on the small stage of the celebrations, where the pet would touch it
        p.ctx.globalAlpha = 0.16 + f * 0.04; p.o(12, y - 6, 26, 16, '#FFC96A'); p.ctx.globalAlpha = 1;
        p.s(f ? 'campfire2' : 'campfire', 2, y);
      }
      fireflies(p, t);
    },
  },
  /* the habitats of the pets (RF-CAS-01) */
  lagoon: {
    sky: [46],
    moon: 0.5,
    still(p) {
      const { w, h } = p, y = h - 27, far = y - 19, c = Math.round(w / 2);
      p.o(w * 0.16, far + 2, 48, 18, '#A9DBA2'); p.o(w * 0.84, far + 2, 60, 13, '#93CE93');
      for (let i = 0, x = -8; x < w; i++, x += 15) p.o(x, far, 10, 5 + i * 5 % 7, i % 2 ? '#6FB286' : '#82C08F');
      p.b(far, y + 3, ['#4AA6CF', '#63BCDD', '#86D2E8']); p.r(0, far, w, 1, '#D8F4FB');
      p.s('lily', c - 46, y - 3); p.s('lily', c + 22, y - 7, true); if (w > 150) p.s('lily', c + 62, y - 1);
      grass(p, y, ['#B4E07C', '#7FC45C', '#589F49']);
      p.s('reeds', -7, y + 13); p.s('reeds', 9, y + 8, true); p.s('reeds', w - 21, y + 11, true);
      p.s('rock', w - 46, y + 8); p.s('flower', w - 14, h - 2);
    },
    live(p, t) {
      const y = p.h - 27, night = dayPart() === 'night';
      for (let i = 0; i < 8; i++) p.r(32 + (PetPlay.chance(8, i) * p.w + t / 340) % (p.w - 84), y - 15 + i * 2, 5 + i % 3 * 2, 1, night ? '#7F9BD8' : '#C4EEF7');
      if (night) fireflies(p, t);
    },
    air(p, t) { fair(p, t, [p.w - 24, 13, 7], [[24, 280, 50]]); },
  },
  forest: {
    sky: [27, ['#A6E0CF', '#C9EDD0', '#EAF7D2']],
    still(p) {
      const { w, h } = p, y = h - 27, c = Math.round(w / 2);
      for (let i = -1; i < w / 20 + 1; i++) p.o(i * 20 + 4, y - 34 - i % 2 * 7, 17, 20, '#9BD3A6');
      p.r(c - 14, 0, 30, y, '#8D8AA6'); p.r(c - 14, 0, 3, y, '#A9A6BF'); p.r(c - 8, 0, 18, y, '#BDEBF5');
      for (let i = -1; i < w / 24 + 1; i++) if (Math.abs(i * 24 + 12 - c) > 24) { p.r(i * 24 + 10, 0, 5, y, '#6A8F6A'); p.o(i * 24 + 12, y - 40 + i % 2 * 9, 15, 13, '#63A874'); }
      for (const x of [c - 26, c + 26]) p.o(x, y - 1, 16, 12, '#5D9F6C');
      for (let x = c - 19; x < c + 22; x += 9) p.o(x, y, 6, 4, x % 2 ? '#7E7A99' : '#9B97B3');
      grass(p, y, ['#A6D468', '#64AC4D', '#437F3F']);
      p.s('tree', -20, y + 9); p.s('tree', w - 32, y + 6, true);
      for (let i = 0; i < 4; i++) { const x = [8, 26, w - 34, w - 14][i]; for (let k = 0; k < 12 + i * 5 % 9; k++) p.r(x + Math.round(Math.sin(k / 3)), k * 2, 1, 2, '#3F7F48'); p.o(x, 25 + i * 10 % 18, 2, 2, ['#FF8FB4', '#FFD84F'][i % 2]); }
      p.s('fern', -9, h + 2); p.s('mushrooms', w - 22, h - 4);
    },
    live(p, t) {
      const y = p.h - 27, c = Math.round(p.w / 2), night = dayPart() === 'night';
      for (let i = 0; i < 14; i++) p.r(c - 7 + i * 5 % 16, (t / 26 + i * 37) % (y - 4), 1, 6, night ? '#8FA6DC' : i % 3 ? '#FFFFFF' : '#7CC9E6');
      p.o(c + 1, y - 2, 12 + Math.floor(t / 240) % 2, 3, night ? '#A9BCEB' : '#F2FCFF');
      if (night) fireflies(p, t);
    },
  },
  caatinga: {
    sky: [30, ['#8FD0EA', '#C9E8E4', '#FBE6B4']],
    moon: 0.6,
    still(p) {
      const { w, h } = p, y = h - 30, c = Math.round(w / 2);
      for (const [x, rw, rh, a] of [[c - 84, 78, 26, '#E3B083'], [c + 6, 96, 20, '#E3B083'], [c - 36, 56, 13, '#D69B6C']]) for (let k = 0; k < rh; k++) p.r(x + k * 0.5, y - k, rw - k, 1, k > rh - 3 ? '#F2C79A' : k % 7 === 3 ? '#CF9264' : a);
      p.r(0, y, w, h - y, '#E9BE7D'); p.r(0, y, w, 1, '#FBE3AE');
      for (let i = 0; i < w / 5; i++) p.r(PetPlay.chance(2, i) * w, y + 3 + PetPlay.chance(4, i) * 26, 3, 1, i % 2 ? '#CF9C5B' : '#F8D9A0');
      const dry = (x, base, k) => { for (let i = -3; i < 4; i++) for (let j = 0; j < 9 - Math.abs(i); j++) p.r(x + i * j * 0.24 * k, base - j, 1, 1, i % 2 ? '#A5713F' : '#8A5A34'); };
      p.s('mandacaru', -3, y + 13); p.s('mandacaru', w - 33, y + 5, true);
      for (const [x, at] of [[15, 13], [w - 17, 5]]) { p.o(x, y + at, 13, 2, '#CF9C5B'); p.o(x, y + at + 1, 13, 2, '#E9BE7D'); }
      p.s('rock', w - 44, y + 12); p.s('rock', c - 56, y + 2);
      for (const [x, at, k] of [[36, 5, 1.6], [w - 50, 1, 1.4], [w - 9, 27, 1.8]]) dry(x, y + at, k);
    },
    live(p, t) { if (dayPart() === 'night') fireflies(p, t); },
    air(p, t) { fair(p, t, [p.w * 0.6, 17, 10], [[20, 420, 90]]); },
  },
  cerrado: {
    sky: [30],
    still(p) {
      const { w, h } = p, y = h - 30, c = Math.round(w / 2);
      for (const [x, rw, rh, a, b] of [[-20, 96, 24, '#B9B3D6', '#D3CDEA'], [c + 8, 130, 18, '#A6B9C9', '#C3D3DE']]) for (let k = 0; k < rh; k++) p.r(x - (rh - k) * 0.7, y - k, rw + (rh - k) * 1.4, 1, k === rh - 1 ? b : a);
      p.o(w * 0.4, y + 3, 80, 9, '#C9CF7A');
      grass(p, y, ['#EDE48C', '#C7C660', '#95984A']);
      for (let i = 0; i < w / 4; i++) { const x = PetPlay.chance(13, i) * w, at = y + 3 + PetPlay.chance(14, i) * 6; for (let k = -1; k < 2; k++) p.r(x + k * 2, at - 5 + Math.abs(k), 1, 5, k ? '#D9CF72' : '#F2E9A0'); }
      p.s('ipe', -16, y + 11); p.s('mound', w - 35, y + 8); if (w > 150) p.s('mound', w - 62, y + 3, true);
      for (const [x, at] of [[3, 28], [w - 15, 25], [w - 27, 29]]) p.s('flower', x, y + at);
    },
    live(p, t) {
      if (dayPart() === 'night') return fireflies(p, t);
      for (let i = 0; i < 5; i++) { const k = (t / 40 + i * 61) % (p.h + 20); p.r(18 + i * 9 + Math.sin(k / 9 + i) * 7, p.h - 74 + k * 0.62, 2, 1, i % 2 ? '#FFD84F' : '#F5B02E'); }
    },
    air(p, t) { fair(p, t, [p.w - 26, 15, 8], [[26, 300, 40], [42, 420, 120]]); },
  },
  river: {
    sky: [60],
    moon: 0.5,
    high: 66, // over the trees of the other bank
    still(p) {
      const { w, h } = p, y = h - 26, far = y - 34, c = Math.round(w / 2);
      for (let i = -1; i < w / 13 + 1; i++) p.o(i * 13 + 3, far, 11, 7 + i * 5 % 9, i % 2 ? '#5F9F78' : '#76B488');
      p.b(far, h, ['#4E9FBE', '#62B4CC', '#7CC6D6', '#8FD2DC']); p.r(0, far, w, 1, '#D3F1F2');
      for (const x of [4, 22, 44]) p.r(x, y - 22, 3, 19, '#7A5236'); // the house on stilts
      p.s('fs_cabin', -12, y - 18); p.r(-2, y - 19, 58, 3, '#C48A57'); p.r(-2, y - 16, 58, 1, '#734630');
      p.s('palm', w - 38, y + 2);
      p.o(w - 12, y + 3, 34, 6, '#F4DCA2'); p.o(w - 12, y + 5, 36, 6, '#E4C27C');
      p.r(0, y + 7, w, h, '#F4DCA2'); p.r(0, y + 6, w, 1, '#FFF4D0'); p.r(0, y + 13, w, h, '#EACB8A');
      for (let i = 0; i < w / 6; i++) p.r(PetPlay.chance(2, i) * w, y + 10 + PetPlay.chance(4, i) * 15, 2, 1, i % 2 ? '#D9B068' : '#FFF0C4');
      p.s('lily', c - 6, y - 14); p.s('shell', w - 16, h - 3);
    },
    live(p, t) {
      const y = p.h - 26, night = dayPart() === 'night', f = Math.round(Math.sin(t / 900) * 1.6);
      for (let i = 0; i < 11; i++) p.r(i < 4 ? 62 + (i * 29 + t / 260) % (p.w - 108) : (PetPlay.chance(6, i) * p.w + t / 260) % (p.w - 40), y - 30 + i * 3, 6 + i % 3 * 2, 1, night ? '#7F9BD8' : '#BFEAF0');
      p.r(0, y + 5 + f, p.w, 1, night ? '#A9BCEB' : '#FFFFFF');
    },
    air(p, t) { fair(p, t, [p.w * 0.62, 14, 7], [[24, 300, 70]]); },
  },
  pantanal: {
    sky: [42, ['#7CC4EC', '#C3E3E6', '#FCDDA6']],
    moon: 0.56,
    still(p) {
      const { w, h } = p, y = h - 28, far = y - 15, c = Math.round(w / 2);
      for (let i = -1; i < w / 17 + 1; i++) p.o(i * 17 + 5, far + 1, 13, 5 + i * 7 % 8, i % 2 ? '#7FB07E' : '#97C28C');
      for (const x of [c - 34, c + 37]) { p.r(x, far - 24, 2, 25, '#7A6248'); for (const [dx, dy] of [[-6, -1], [-4, -5], [0, -7], [4, -5], [6, -1]]) p.o(x + 1 + dx, far - 24 + dy, 3, 2, '#5E9A5E'); }
      p.b(far, y + 3, ['#5DB1CF', '#7CC6DB', '#A5DDE6']); p.r(0, far, w, 1, '#EAF8F5');
      for (const [x, rw] of [[c - 30, 26], [c + 34, 34]]) { p.o(x, y - 5, rw / 2, 2, '#8CC063'); p.r(x - rw / 2 + 3, y - 7, rw - 6, 1, '#BFE07E'); }
      grass(p, y, ['#CFE07A', '#93BE54', '#6A9743']);
      p.s('jabiru', 3, y + 4); p.s('reeds', -12, y + 14); p.s('reeds', w - 20, y + 12, true); p.s('ipe', w - 42, y + 2, true);
      p.s('lily', c - 22, y - 1, true);
    },
    live(p, t) {
      const y = p.h - 28, night = dayPart() === 'night';
      for (let i = 0; i < 6; i++) p.r(30 + (PetPlay.chance(5, i) * p.w + t / 380) % (p.w - 72), y - 12 + i * 2, 5 + i % 3 * 2, 1, night ? '#7F9BD8' : '#D9F3F3');
      if (night) return fireflies(p, t);
      for (let i = 0; i < 3; i++) { const x = (t / 60 + i * 13) % (p.w + 80) - 30, at = 15 + i % 2 * 5 + i * 2, up = Math.floor(t / 220 + i) % 2; p.r(x - 3, at - up, 3, 1, '#5B5268'); p.r(x + 1, at - up, 3, 1, '#5B5268'); p.r(x, at, 1, 1, '#5B5268'); }
    },
    air(p, t) { fair(p, t, [p.w * 0.5, 20, 9], [[28, 360, 20]]); },
  },
};

const Scenery = {
  cache: {},
  last: 0,
  /** <canvas> of a scene, painted by mount(). z = screen px per art px. */
  html: (id, z, cls) => '<canvas class="bgcv' + (cls ? ' ' + cls : '') + '" data-scene="' + id + '" data-z="' + (z || '') + '" aria-hidden="true"></canvas>',
  /** What does not move, one per scene, size and part of the day: [sky, land]. y = the ground, for a scene that takes it. */
  still(id, w, h, part, y, no) {
    const key = [id, w, h, part, y, no].join();
    if (!this.cache[key]) {
      const layer = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return Object.assign(painter(c.getContext('2d'), w, h), { no }); };
      const s = SCENES[id], sky = layer(), land = layer(), tint = TINT[part];
      s.still(land, y);
      if (typeof s.sky === 'function') s.sky(sky, y);
      else if (s.sky) {
        sky.b(0, h - s.sky[0], part === 'day' && s.sky[1] || SKY[part]);
        if (part === 'night') { twinkle(sky, 0, 24, h * 0.5, 4); if (h > 70) moon(sky, s.moon ? w * s.moon : w - 42, Math.min(46, h - (s.high || 50))); }
        if (tint) { land.ctx.globalCompositeOperation = 'source-atop'; land.r(0, 0, w, h, tint); }
      }
      const both = [sky.ctx.canvas, land.ctx.canvas];
      if (!Pixels.image(SPRITE_SHEET.url).naturalWidth) return both;
      if (Object.keys(this.cache).length > 24) this.cache = {};
      this.cache[key] = both;
    }
    return this.cache[key];
  },
  /** thumb = a small still picture, always by day. */
  paint(ctx, id, w, h, t, thumb, y) {
    const s = SCENES[id], part = thumb ? 'day' : dayPart(), no = ctx.canvas._no, [sky, land] = this.still(id, w, h, part, y, no), p = Object.assign(painter(ctx, w, h), { no }), at = thumb || calmMotion() ? 0 : t;
    ctx.drawImage(sky, 0, 0);
    if (s.air && (part !== 'night' || typeof s.sky === 'function')) s.air(p, at);
    ctx.drawImage(land, 0, 0);
    if (s.live && !thumb) s.live(p, at, y);
  },
  /** Sizes each new canvas in whole pixels and paints it. */
  mount(root) {
    for (const c of (root || document).querySelectorAll('canvas[data-scene]')) {
      const box = c.parentElement, z = +c.dataset.z || parseFloat(getComputedStyle(c).getPropertyValue('--ps')) / 2 || 2;
      const w = Math.ceil(box.clientWidth / z), h = Math.ceil(box.clientHeight / z);
      if (!w || !h || (c.width === w && c.height === h && c._on)) continue;
      c.width = w; c.height = h; c._on = true;
      c.style.width = w * z + 'px'; c.style.height = h * z + 'px';
      c._no = written(c, z);
      this.paint(c.getContext('2d'), c.dataset.scene, w, h, PetPlay.now(), c.classList.contains('still'));
    }
  },
  tick(t) {
    if (t - this.last < 140 || calmMotion()) return;
    this.last = t;
    for (const c of document.querySelectorAll('canvas[data-scene]:not(.still)')) if (c.width > 1) this.paint(c.getContext('2d'), c.dataset.scene, c.width, c.height, t);
  },
};
const remount = () => { for (const c of document.querySelectorAll('canvas[data-scene]')) c._on = false; Scenery.mount(); };
window.addEventListener('resize', remount);
document.fonts.addEventListener('loadingdone', remount);
