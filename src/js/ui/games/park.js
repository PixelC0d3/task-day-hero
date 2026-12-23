'use strict';
/* RF-PAR · The park: the kid and the companion go from toy to toy. A tap on a toy takes them there, and more taps push the
 * swing, turn the carousel faster, jump higher… Nothing to win or lose. The first time in a day each toy gives XP and 1 coin.
 * One canvas: the world is PARK.W pixels of the art wide, and the camera follows the two. y = the ground under the toys. */

const PARK = { W: 1424, TAPS: 3, GATE: 64 };
/** A line with whole pixels. */
const pixelLine = (p, x0, y0, x1, y1, c, w) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) p.r(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w || 1, w || 1, c); };
/** The point at k (0 to 1) of a path. */
const alongPath = (path, k) => {
  const legs = path.slice(1).map((b, i) => Math.hypot(b[0] - path[i][0], b[1] - path[i][1]));
  let left = Math.max(0, Math.min(1, k)) * legs.reduce((a, b) => a + b, 0), i = 0;
  while (i < legs.length - 1 && left > legs[i]) left -= legs[i++];
  const u = legs[i] ? Math.min(1, left / legs[i]) : 0;
  return [path[i][0] + (path[i + 1][0] - path[i][0]) * u, path[i][1] + (path[i + 1][1] - path[i][1]) * u];
};

/* Each toy: x = its middle in the world, hw = half of its width, icon = its button, pace = how fast its clock (s.ph) runs.
 * draw(p, x, y, on, s): on = the kid and the pet are on it. s.e = energy of the taps, from 0 to 1. s.n = taps on this toy. */
const PARK_PLAY = {
  swing: {
    x: 224, hw: 64, icon: 't_swing', pace: () => 3,
    draw(p, x, y, on, s) {
      const turn = (on ? 0.14 + s.e * 0.6 : 0.05) * Math.sin(on ? s.ph : s.t * 1.2), L = 63;
      p.s('pk_swing', x - 64, y + 2);
      for (const side of [-1, 1]) {
        const top = x + side * 28, at = top + Math.sin(turn) * L, seat = y - 84 + Math.cos(turn) * L;
        for (const d of [-13, 12]) pixelLine(p, top + d, y - 82, at + d, seat, '#8A6A5A');
        p.r(at - 16, seat, 32, 4, BARK); p.r(at - 15, seat, 30, 2, '#FFC94D');
        if (on) side < 0 ? Park.kid(at, seat + 1, s.e > 0.5) : Park.pet(at, seat + 1, 'idle', turn > 0);
      }
    },
  },
  slide: {
    x: 398, hw: 61, icon: 't_slide', pace: s => 1 + s.e * 0.9,
    /* up the ladder, down the slide and back to the ladder; the pet goes right behind */
    way(u) {
      if (u < 1) return [-46 + 2 * u, -60 * u];
      if (u < 1.4) return [-44 + (u - 1) * 60, -60];
      if (u < 2.3) return alongPath([[-20, -60], [-7, -54], [7, -38], [23, -18], [37, -10], [56, -9]], ((u - 1.4) / 0.9) ** 1.5);
      if (u < 2.8) return [60, 0, 'cheer'];
      return u < 4 ? [60 - 106 * (u - 2.8) / 1.2, 8, 'walk'] : [-46, 0];
    },
    tap: s => { if (!s.u) s.u = 0.01; },
    draw(p, x, y, on, s, dt) {
      if (on && s.u) { s.u += dt * (1 + s.e * 0.9); if (s.u > 4.75) s.u = s.e > 0.3 ? 0.01 : 0; }
      const two = on ? [['pet', s.u ? Math.max(0, s.u - 0.75) : 0], ['kid', s.u || 0]].map(([who, u]) => [who, u && u < 4 ? this.way(u) : [who === 'kid' ? -46 : -84, 4]]) : [];
      const show = front => two.forEach(([who, at]) => { if (front === (at[1] > -1)) who === 'kid' ? Park.kid(x + at[0], y + at[1], at[2] === 'cheer' || at[1] < -5) : Park.pet(x + at[0], y + at[1], at[2] === 'walk' ? 'walk' : at[2] ? 'happy' : 'idle', at[2] !== 'walk'); });
      p.s('pk_slide', x - 61, y + 1);
      show(false); show(true);
    },
  },
  ball: {
    x: 556, hw: 62, icon: 'play_ball', pace: () => 1,
    tap: s => { if (!s.fly) s.fly = { to: 1, u: 0, h: 34 }; else s.fly.h = Math.min(96, s.fly.h + 14); },
    draw(p, x, y, on, s, dt) {
      const f = on && s.fly, ends = [x - 32, x + 26];
      let bx = ends[0], by = y - 20;
      if (f) {
        f.u += dt * 1.5;
        const u = Math.min(1, f.u), a = ends[f.to ? 0 : 1];
        bx = a + (ends[f.to] - a) * u; by = y - 22 - 4 * f.h * u * (1 - u);
        if (f.u >= 1) { Sound.play('tap'); Sparks.add(s.parts, bx + s.cam, by, 6, ['#FFFFFF', '#FFE27A'], 40); s.fly = f.to ? { to: 0, u: 0, h: f.h } : s.e > 0.15 ? { to: 1, u: 0, h: 26 + s.e * 40 } : null; }
      }
      if (on) { Park.kid(x - 46, y, f && !f.to); Park.pet(x + 44, y, f && f.to && f.u > 0.5 ? 'happy' : 'idle'); } else { bx = x + 10; by = y - 8; }
      p.o(bx, y + 1, 6, 1.4, SHADE);
      p.s('play_ball', bx - 9, by + 9);
    },
  },
  sandbox: {
    x: 704, hw: 62, icon: 't_sandbox', pace: () => 1,
    /* four taps make a castle; the next one starts another */
    tap(s) { Sparks.add(s.parts, this.x, Park.st.y - 6, 10, ['#F9E0A6', '#EAC57F', '#FFF3CF'], 60); s.grow = 0; if (s.n % 5 === 4) { Sound.play('star'); Sparks.add(s.parts, this.x, Park.st.y - 30, 14, ['#FFE27A', '#FFFFFF'], 80); } },
    draw(p, x, y, on, s, dt) {
      p.r(x - 60, y - 15, 120, 5, BARK); p.r(x - 59, y - 14, 118, 3, '#C48A57');
      p.r(x - 58, y - 11, 116, 15, '#EAC57F'); p.r(x - 58, y - 11, 116, 3, '#CFA05E');
      for (let i = 0; i < 22; i++) p.r(x - 55 + chance(31, i) * 108, y - 7 + chance(32, i) * 9, 3, 1, i % 2 ? '#FFF3CF' : '#D9B26A');
      const part = on ? s.n % 5 : 4, tall = part && Math.round((part - 1 + Math.min(1, s.grow = (s.grow || 0) + dt * 5)) / 4 * 26);
      if (on) { const hop = s.e > 0.1 && s.grow < 1.6 ? Math.round(Math.abs(Math.sin(s.ph * 9)) * 5) : 0; Park.kid(x - 40, y - 2 - hop, hop > 2); Park.pet(x + 38, y - 1, hop ? 'happy' : 'idle'); }
      if (tall) { p.ctx.save(); p.ctx.beginPath(); p.ctx.rect(x - 20, y + 3 - tall, 40, tall); p.ctx.clip(); p.s('castle', x - 16, y + 3); p.ctx.restore(); } else p.o(x, y + 1, 12, 3, '#F9E0A6');
      p.r(x - 62, y + 3, 124, 8, BARK); p.r(x - 61, y + 4, 122, 5, '#C48A57'); p.r(x - 61, y + 4, 122, 1, '#E3B27E');
    },
  },
  seesaw: {
    x: 852, hw: 60, icon: 't_seesaw', pace: () => 3.4,
    draw(p, x, y, on, s) {
      const k = (on ? 0.07 + s.e * 0.34 : 0.3) * (on ? Math.sin(s.ph) : 1), top = dx => Math.round(y - 25 + dx * k);
      if (on) { Park.kid(x - 40, top(-40) + 1, s.e > 0.3 && k > 0.1); Park.pet(x + 39, top(39) + 1, 'idle'); }
      p.s('pk_seesaw', x - 18, y + 1);
      for (let dx = -57; dx <= 57; dx++) { const at = top(dx), end = Math.abs(dx) === 57; p.r(x + dx, at, 1, 6, BARK); if (!end) { p.r(x + dx, at + 1, 1, 4, '#F5B02E'); p.r(x + dx, at + 1, 1, 1, '#FFE88A'); } }
      for (const dx of [-26, 22]) { p.r(x + dx, top(dx) - 8, 4, 9, BARK); p.r(x + dx + 1, top(dx) - 7, 2, 7, '#F2604F'); }
      p.o(x, y - 22, 3, 3, BARK); p.o(x, y - 22, 2, 2, '#FFD84F');
    },
  },
  trampoline: {
    x: 1000, hw: 54, icon: 't_trampoline', pace: () => 4.2,
    draw(p, x, y, on, s) {
      const jump = shift => (on ? Math.abs(Math.sin(s.ph + shift)) * (3 + s.e * 58) : 0), a = jump(0), b = jump(1.4);
      p.s('pk_trampoline', x - 53, y + 1);
      if (!on) return;
      for (const [dx, h] of [[-22, a], [23, b]]) if (h < 6) p.o(x + dx, y - 20, 14, 3, '#1C1422');
      Park.kid(x - 22, y - 19 - a, a > 12); Park.pet(x + 23, y - 19 - b, 'idle');
    },
  },
  splash: {
    x: 1148, hw: 62, icon: 't_splash', pace: () => 1,
    tap(s) { Sparks.add(s.parts, this.x - 36, Park.st.y - 2, 9, ['#FFFFFF', '#A9E4F5', '#62BEE2'], 90); Sparks.add(s.parts, this.x + 38, Park.st.y - 2, 9, ['#FFFFFF', '#A9E4F5', '#62BEE2'], 90); },
    draw(p, x, y, on, s) {
      const e = on ? 0.25 + s.e * 0.75 : 0.12, tick = Math.floor(s.t * 4);
      p.o(x, y, 66, 9, '#978FA6'); p.o(x, y - 1, 64, 8, '#3A8FBF'); p.o(x, y - 1, 60, 6.6, '#62BEE2');
      for (let i = 0; i < 6; i++) p.r(x - 46 + (i * 17 + tick * 2) % 86, y - 5 + i * 1.6, 7, 1, '#C9F0FB');
      p.s('pk_shower', x - 38, y + 1);
      const hop = on && s.e > 0.12 ? Math.round(Math.abs(Math.sin(s.t * 7)) * (3 + s.e * 7)) : 0;
      if (on) { Park.kid(x - 38, y - hop, hop > 2); Park.pet(x + 40, y, hop ? 'happy' : 'idle'); }
      p.ctx.globalAlpha = 0.85;
      for (let i = 0; i < 25; i++) if (chance(41, i) < e) { const at = (s.t * 95 + chance(42, i) * 60) % 56; p.r(x - 36 + i * 3, y - 57 + at, 1, 7, i % 3 ? '#A9E4F5' : '#FFFFFF'); if (at > 46) p.r(x - 38 + i * 3, y - 3, 5, 1, '#FFFFFF'); }
      p.ctx.globalAlpha = 1;
    },
  },
  carousel: {
    x: 1322, hw: 78, icon: 't_carousel', pace: s => 0.5 + s.e * 1.9,
    draw(p, x, y, on, s) {
      const turn = on ? s.ph : s.t * 0.25;
      p.o(x, y - 1, 78, 9, '#3E2670'); p.o(x, y - 4, 78, 9, '#5E3A9C'); p.o(x, y - 7, 78, 9, '#8C5AD0'); p.o(x, y - 8, 74, 7.6, '#C9A6F5'); p.o(x, y - 8, 40, 4, '#B78AF0');
      const seats = [0, 1, 2, 3].map(i => { const a = turn + i * Math.PI / 2; return { i, x: x + Math.cos(a) * 54, d: Math.sin(a), y: y - 8 + Math.sin(a) * 5 - Math.round(4 + Math.sin(a * 2 + i) * 4) }; }).sort((a, b) => a.d - b.d);
      const post = () => { p.r(x - 9, y - 84, 18, 76, '#B93D74'); p.r(x - 7, y - 84, 14, 76, '#FF8FB4'); p.r(x - 7, y - 84, 4, 76, '#FFC4D8'); for (let i = 0; i < 4; i++) { p.o(x, y - 70 + i * 17, 4, 5, '#FFF3B0'); p.o(x, y - 70 + i * 17, 2, 3, '#A9E4F5'); } };
      let done = false;
      for (const q of seats) {
        if (!done && q.d > 0) { post(); done = true; }
        const left = q.d > 0; // the ones in front go to the left
        p.r(q.x - 1, y - 84, 3, q.y - y + 80, '#BF7A1E'); p.r(q.x - 1, y - 84, 1, q.y - y + 80, '#FFE88A');
        if (on && q.i === 0) Park.kid(q.x, q.y - 11, s.e > 0.4);
        if (on && q.i === 2) Park.pet(q.x, q.y - 13, 'idle', !left);
        p.s('pk_pony', q.x - 22, q.y, !left);
      }
      if (!done) post();
      p.s('pk_carousel', x - 79, y - 72);
    },
  },
};
const BARK = '#5E3A2C', SHADE = 'rgba(46,60,29,.3)';

const Park = {
  st: null,
  start(root, ctx) {
    const s = Park.st = {
      root, ctx, cv: null, c: null, t: 0, ph: 0, e: 0, n: 0, u: 0, fly: null, grow: 1, at: null, x: PARK.GATE - 40, go: null, cam: 0, parts: [], land: null,
      others: S.profiles.filter(P => P !== ctx.P).map((P, i) => ({ P, x: 300 + i * 330, dir: i % 2 ? 1 : -1, wait: i * 2, joy: 0 })),
    };
    root.innerHTML = '<canvas class="gcv"></canvas>' + gameBar('<span class="cnt time"><small id="pk-lv"></small><span class="bar xp"><b id="pk-xp"></b></span></span><span class="cnt"><small>' + t('park.title') + '</small><b class="pf" id="pk-n"></b></span>') +
      '<p class="bubble gtip" id="pk-tip" hidden>' + t('park.tap') + '</p><div class="ptoys">' + PARK_TOYS.map(x => '<button class="btn ptoy" data-act="park-toy" data-i="' + x.id + '"></button>').join('') + '</div>';
    s.cv = $('.gcv', root);
    Park.fit();
    Park.hud();
    s.cv.addEventListener('pointerdown', e => {
      if (!Play.alive(ctx.token)) return;
      const r = s.cv.getBoundingClientRect();
      Park.tap((e.clientX - r.left) / s.c.z + s.cam, (e.clientY - r.top) / s.c.z);
    });
    // straight to the first toy of the day
    const today = Engine.parkToday(ctx.P), open = PARK_TOYS.filter(x => Engine.toyOpen(ctx.P, x.id));
    Park.visit((open.find(x => !today.includes(x.id)) || open[0]).id);
    Play.loop(ctx.token, ms => { Park.step(ms / 1000); Park.draw(ms / 1000); });
  },
  fit() {
    const s = Park.st, { w, h, z } = gameRoom(), W = Math.ceil(w / z), H = Math.ceil(h / z), low = $('.ptoys', s.root).offsetHeight / z;
    s.c = { g: gameCanvas(s.cv, W, H, z), w: W, h: H, z };
    s.y = Math.round(H - low - Math.max(26, Math.min(64, (H - low - 150) * 0.24)));
    s.land = null;
  },
  /** The level, the toys of today and the buttons. */
  hud() {
    const { ctx, at, go } = Park.st, P = ctx.P, today = Engine.parkToday(P), { level, into, need } = Engine.petLevel(P.pets[ctx.pet].xp), here = go ? go.to : at;
    $('#pk-lv').textContent = t('pet.' + ctx.pet) + ' · ' + t('level.short', { n: level });
    $('#pk-xp').style.width = (need ? into / need * 100 : 100) + '%';
    $('#pk-n').textContent = today.length + '/' + PARK_TOYS.length;
    for (const x of PARK_TOYS) {
      const b = $('.ptoy[data-i=' + x.id + ']', Park.st.root), open = Engine.toyOpen(P, x.id), html = icon(PARK_PLAY[x.id].icon) + '<span>' + t('toy.' + x.id) + '</span>' + (open ? (today.includes(x.id) ? icon('check_s', 'eq') : '') : '<span class="pill lv">' + icon('lock_s') + t('level.short', { n: x.level }) + '</span>');
      if (b._html !== html) b.innerHTML = b._html = html;
      b.classList.toggle('shut', !open);
      b.classList.toggle('gold', here === x.id);
      b.setAttribute('aria-pressed', here === x.id);
    }
  },
  /** The two walk to a toy, never for more than a second and a half. */
  visit(id) {
    const s = Park.st, to = PARK_PLAY[id].x, from = s.go ? s.x : s.at ? PARK_PLAY[s.at].x : s.x;
    Object.assign(s, { at: null, x: from, e: 0, n: 0, u: 0, fly: null, grow: 1, go: { to: id, from, x: to, k: 0, ms: calmMotion() ? 0.01 : Math.max(0.5, Math.min(1.5, Math.abs(to - from) / 150)) } });
    $('#pk-tip').hidden = true;
    Park.hud();
  },
  tap(x, y) {
    const s = Park.st, id = Object.keys(PARK_PLAY).find(k => Math.abs(x - PARK_PLAY[k].x) < PARK_PLAY[k].hw + 6 && y > s.y - 140 && y < s.y + 14);
    const who = s.others.find(o => Math.abs(x - o.x) < 40 && Math.abs(y - s.y - 14) < 40 && !(id && y < s.y - 8));
    if (who) { who.joy = 1.8; Sound.play('pop'); return Sparks.add(s.parts, who.x, s.y - 14, 10, ['#FF8FB4', '#FFFFFF', '#FFE27A'], 70); }
    if (id) ACTIONS['park-toy']({ i: id });
  },
  push() {
    const s = Park.st, toy = PARK_PLAY[s.at], P = s.ctx.P;
    s.n += 1;
    s.e = Math.min(1, s.e + 0.28);
    $('#pk-tip').hidden = true;
    Sound.play('pop');
    if (toy.tap) toy.tap(s);
    if (s.n !== PARK.TAPS) return;
    const got = Engine.playToy(P, s.ctx.pet, s.at);
    if (!got) return;
    save();
    const r = s.cv.getBoundingClientRect(), z = s.c.z, left = r.left + (toy.x - s.cam) * z;
    floatText({ left, top: r.top + (s.y - 96) * z, width: 0 }, '+' + got.xp + ' XP');
    if (got.coin) setTimeout(() => Play.alive(s.ctx.token) && floatText({ left, top: r.top + (s.y - 70) * z, width: 0 }, '+' + got.coin + icon('coin_s')), 350);
    Sound.play('star');
    Sparks.add(s.parts, toy.x, s.y - 50, 18, ['#FFE27A', '#FFFFFF', '#8BDD62', '#6BC4F5'], 110);
    Park.hud();
    if (got.up) setTimeout(() => Play.alive(s.ctx.token) && levelUp(P, s.ctx.pet, got), 700);
    else if (Engine.parkToday(P).length === PARK_TOYS.length) toast(t('park.all'));
  },
  step(dt) {
    const s = Park.st, g = s.go;
    s.t += dt;
    if (g) {
      g.k = Math.min(1, g.k + dt / g.ms);
      s.x = g.from + (g.x - g.from) * g.k;
      if (g.k >= 1) { s.at = g.to; s.go = null; s.ph = 0; $('#pk-tip').hidden = false; }
    } else if (s.at) {
      s.ph += dt * PARK_PLAY[s.at].pace(s);
      s.e = Math.max(0, s.e - dt * 0.09);
    }
    const to = Math.max(0, Math.min(PARK.W - s.c.w, s.x - s.c.w / 2));
    s.cam = calmMotion() || Math.abs(to - s.cam) < 0.6 ? to : s.cam + (to - s.cam) * Math.min(1, dt * 6);
    for (const o of s.others) { // the brothers and sisters take a walk
      if (o.joy > 0) { o.joy -= dt; continue; }
      o.wait -= dt;
      if (o.wait < -9) { o.wait = 1.5 + Math.random() * 3; if (Math.random() < 0.4) o.dir *= -1; }
      if (o.wait < 0 && !calmMotion()) { o.x += o.dir * 13 * dt; if (o.x < 90 || o.x > PARK.W - 90) { o.dir *= -1; o.x = Math.max(90, Math.min(PARK.W - 90, o.x)); } }
    }
  },
  kid(x, y, cheer) { PetPlay.kid(Park.st.c.g, Park.st.ctx.P, cheer ? 'up' : 'idle', PetPlay.now(), x, y); },
  pet(x, y, state, right) { PetPlay.draw(Park.st.c.g, Park.st.ctx.pet, state, PetPlay.now(), x, y + 1, { flip: right, acc: Park.st.ctx.acc }); },
  /** What stays where it is: grass, trees, fence, path, benches and flowers, painted once. */
  ground() {
    const s = Park.st, c = document.createElement('canvas'), y = s.y;
    c.width = PARK.W; c.height = s.c.h;
    const p = painter(c.getContext('2d'), PARK.W, s.c.h);
    for (let x = 96, i = 0; x < PARK.W; x += 74 + chance(51, i) * 40, i++) p.s(['tree', 'bush', 'tree', 'pine'][i % 4], x, y - 18 + i % 3 * 3, i % 2);
    p.row('fence', y - 14);
    grass(p, y - 15, ['#B4E07C', '#83C95C', '#5FA848']);
    p.r(0, y + 14, PARK.W, 30, '#D9B981'); p.r(0, y + 14, PARK.W, 1, '#A9845A'); p.r(0, y + 15, PARK.W, 28, '#EED6A4'); p.r(0, y + 43, PARK.W, 1, '#C49C68');
    for (let i = 0; i < 150; i++) p.r(chance(52, i) * PARK.W, y + 18 + chance(53, i) * 23, 3, 1, i % 2 ? '#DDBE86' : '#F9E8C2');
    p.s('pk_gate', PARK.GATE - 55, y + 8);
    for (const [name, x, at] of [['pk_bench', 306, 4], ['pk_cart', 476, 6], ['pk_bench', 762, 4], ['pk_cart', 1226, 4], ['pk_bench', 924, 2], ['bush', 462, 2], ['bush', 1060, 0]]) p.s(name, x - SPRITE[name].w / 2, y + at);
    for (const x of [142, 488, 634, 780, 1076, 1236, 1412]) { p.r(x, y - 58, 3, 64, '#3B3A55'); p.r(x - 3, y + 4, 9, 3, '#3B3A55'); p.r(x - 4, y - 70, 11, 13, '#FFE9A0'); p.r(x - 5, y - 73, 13, 3, '#3B3A55'); p.r(x - 5, y - 58, 13, 2, '#3B3A55'); }
    for (let i = 0; i < 34; i++) p.s('flower', chance(54, i) * PARK.W, y + (i % 3 ? 58 + chance(55, i) * 60 : 12));
    return c;
  },
  draw(dt) {
    const s = Park.st, { g, w, h } = s.c, p = painter(g, w, h), y = s.y, now = s.t * 1000, X = (x, far) => Math.round(x - s.cam * (far || 1));
    if (!s.land && Pixels.image(SPRITE_SHEET.url).naturalWidth) s.land = Park.ground();
    p.b(0, y - 30, ['#6CC2F0', '#8CD2F5', '#AFE2F8', '#D2F0FA']);
    fair(p, now, [w * 0.8, 44, 10], [[46, 260, 30], [78, 380, 150], [64, 320, 260]]);
    for (let i = 0; i < 9; i++) p.o(X(i * 96, 0.25), y - 18, 66, 34 + i * 13 % 22, i % 2 ? '#A9DBA2' : '#93CE93');
    const R = Math.round(Math.max(44, Math.min(82, (y - 60) * 0.34)));
    Park.wheel(p, X(330, 0.4), y - 30 - R, R); Park.wheel(p, X(880, 0.4), y - 26 - R, R - 8);
    if (y > 200) for (const [far, x, at, c] of [[0.12, 60, 0.3, 'red'], [0.18, 262, 0.2, 'blue']]) Park.air(p, X(x, far), y * at + 30 + Math.sin(s.t * 0.5 + x) * 4, c);
    for (let i = 0; i < 4; i++) balloon(p, now, i);
    if (s.land) g.drawImage(s.land, X(0), 0);
    for (const id in PARK_PLAY) {
      const toy = PARK_PLAY[id], x = X(toy.x);
      if (x < -toy.hw - 60 || x > w + toy.hw + 60) continue;
      toy.draw(p, x, y, s.at === id, s, dt);
      if (!Engine.toyOpen(s.ctx.P, id)) { p.r(x - 17, y - 34, 34, 30, BARK); p.r(x - 16, y - 33, 32, 28, '#E3B27E'); p.r(x - 16, y - 33, 32, 2, '#F6D3A4'); p.s('lock', x - 8, y - 11); }
    }
    for (const o of s.others) {
      const x = X(o.x), on = o.wait < 0 && o.joy <= 0 && !calmMotion(), hop = o.joy > 0 ? 'cheer' : on ? 'walk' : 'idle';
      if (x < -70 || x > w + 70) continue;
      PetPlay.draw(g, o.P.activePet, o.joy > 0 ? 'happy' : on ? 'walk' : 'idle', now, x - o.dir * 34, y + 35, { flip: o.dir > 0, acc: Engine.petWear(o.P), seed: 5 });
      PetPlay.kid(g, o.P, hop, now, x, y + 36);
      g.font = '9px NA'; g.textAlign = 'center';
      const name = o.P.name.split(' ')[0].toUpperCase();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.fillStyle = '#2E1D29'; g.fillText(name, x + dx, y - 12 + dy); }
      g.fillStyle = '#FFFFFF'; g.fillText(name, x, y - 12);
    }
    if (s.go) {
      const right = s.go.x > s.go.from, x = X(s.x);
      Park.pet(x - (right ? 40 : -40), y + 8, 'walk', right);
      PetPlay.kid(g, s.ctx.P, 'walk', now, x, y + 9);
    }
    g.save(); g.translate(-Math.round(s.cam), 0); // the sparks live in the world
    s.parts = Sparks.draw(g, s.parts, dt);
    g.restore();
  },
  /** A hot-air balloon. */
  air(p, x, y, c) {
    const [light, main, dark] = c === 'red' ? ['#FFC0AE', '#F2887A', '#D6656A'] : ['#C4E4FB', '#86BDEB', '#5F98CF'];
    p.o(x, y, 15, 16, dark); p.o(x - 1, y - 1, 13, 14, main); p.o(x, y - 1, 4, 14, '#FFF3D6'); p.o(x - 7, y - 5, 2, 5, light);
    p.r(x - 6, y + 14, 12, 3, dark); p.r(x - 5, y + 17, 1, 6, '#8A6A5A'); p.r(x + 4, y + 17, 1, 6, '#8A6A5A'); p.r(x - 5, y + 22, 10, 6, '#A5713F'); p.r(x - 5, y + 22, 10, 1, '#D9A66E');
  },
  /** A big wheel, far away. */
  wheel(p, x, y, R) {
    if (x < -R - 20 || x > p.w + R + 20) return;
    const a = Park.st.t * 0.18, dots = R * 2;
    for (const s of [-1, 1]) pixelLine(p, x, y, x + s * R * 0.5, y + R + 20, '#8FB7D6', 3);
    for (let i = 0; i < dots; i++) { const k = i * 2 * Math.PI / dots; p.r(x + Math.cos(k) * R, y + Math.sin(k) * R, 2, 2, '#F29AA6'); p.r(x + Math.cos(k) * (R - 7), y + Math.sin(k) * (R - 7), 1, 1, '#F6BCC4'); }
    for (let i = 0; i < 8; i++) {
      const k = a + i * Math.PI / 4, cx = x + Math.cos(k) * R, cy = y + Math.sin(k) * R;
      pixelLine(p, x, y, cx, cy, '#F3C6CC');
      p.r(cx - 5, cy, 11, 9, '#7D93B8'); p.r(cx - 4, cy + 1, 9, 7, ['#FFD97A', '#FFB0C8', '#9ADFD0', '#FFC08A', '#CDB2F4', '#9CCBF5', '#B8E58C', '#FFE9A0'][i]); p.r(cx - 3, cy + 2, 7, 3, '#F4FBFF');
    }
    p.o(x, y, 5, 5, '#F2AF6A'); p.o(x, y, 3, 3, '#FFE9A0');
  },
};
ACTIONS['park-toy'] = d => {
  const s = Park.st;
  if (!s || !Play.alive(s.ctx.token)) return;
  if (!Engine.toyOpen(s.ctx.P, d.i)) { Sound.play('tap'); return toast(t('park.locked', { n: PARK_TOYS.find(x => x.id === d.i).level })); }
  if (s.at === d.i) return Park.push();
  if (!s.go || s.go.to !== d.i) Park.visit(d.i);
};
GAME.park = { id: 'park', start: Park.start, fit: Park.fit, own: true, free: true };
