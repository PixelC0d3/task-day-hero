'use strict';
/* RF-JOG-10 · The pet race: four pets, one lane each, and one button for everything. It jumps the fences and, in the pool, each
 * touch is a stroke. The kid runs on the grass beside the pet. The level of the pet makes it a little faster. */

const Race = {
  st: null,
  hard: false,
  tiles: {},
  start(root, ctx) {
    const R = GameRules.race, others = PETS.map(p => p.id).filter(id => id !== ctx.pet).sort(() => Math.random() - 0.5);
    root.innerHTML = '<canvas class="gcv"></canvas>' + gameBar(gameLevels('rc-level', [['easy', 'easy'], ['hard', 'hard']], Race.hard ? 'hard' : 'easy')) +
      '<div class="cnts"><span class="cnt"><b class="pf t-m" id="rc-place"></b></span><span class="cnt rcmap" aria-hidden="true"><u></u>' + '<i></i>'.repeat(4) + '</span></div><p class="bubble rcsay" id="rc-say">' + t('game.race.jump') + '</p><div class="glow"></div>' +
      '<div class="gpad"><button class="btn gold padbtn rcgo" data-k="jump">' + icon('go') + '<span id="rc-do">' + t('game.key.jump') + '</span></button></div>';
    const s = Race.st = { root, ctx, cv: $('.gcv', root), c: null, g: R.start(R.track(Race.hard), Race.hard, Engine.levelOf(ctx.P, ctx.pet)), pets: [ctx.pet, ...others.slice(0, 3)], cam: 0, wait: GAME_WAIT, eaten: new Set(), parts: [], hop: 0, place: 0, wet: false, jumps: 0, done: 0, over: false };
    const { pool, len } = s.g.track, wet = $('.rcmap u', root).style; // the whole race in one line, with the pool
    wet.left = pool[0] / len * 100 + '%'; wet.width = (pool[1] - pool[0]) / len * 100 + '%';
    s.dots = $$('.rcmap i', root);
    Race.fit();
    Race.hud();
    gameKeys(root, ctx.token, (k, down, again) => { if (down && !again && (k === 'jump' || k === 'up')) Race.tap(); });
    s.cv.addEventListener('pointerdown', () => { if (Play.alive(ctx.token)) Race.tap(); });
    Play.loop(ctx.token, ms => { Race.step(ms / 1000); Race.draw(ms / 1000); });
  },
  /** s.ty = the top of the track, s.lane = how high each lane is, s.at = where the pet of the kid stays on the screen. */
  fit() {
    const s = Race.st, { w, h, z, wide } = gameRoom(), W = Math.ceil(w / z), H = Math.ceil(h / z), y = q => ($(q, s.root).getBoundingClientRect().top - s.root.getBoundingClientRect().top) / z, top = y('.cnts') + (wide ? 0 : $('.cnts', s.root).offsetHeight / z), low = wide ? H - 6 : y('.gpad') - 6;
    s.c = { g: gameCanvas(s.cv, W, H, z), w: W, h: H, z };
    s.lane = clamp(Math.floor((low - top - (wide ? 62 : 76)) / 4), 28, 50);
    s.ty = Math.round(low - s.lane * 4 - (wide ? 0 : Math.max(0, (low - top - 76 - s.lane * 4) * 0.4)));
    s.at = Math.round(wide ? W * 0.27 : 50);
    s.cam = -s.at;
    s.kid = wide ? s.at + 34 : 92;
    const say = $('#rc-say');
    say.classList.toggle('side', wide);
    say.style.left = Math.round((wide ? s.kid + 25 : s.kid) * z) + 'px';
    say.style.top = Math.round((s.ty - (wide ? 44 : 54)) * z) + 'px';
  },
  /** The lane of a runner, from the far one (0) to the near one: the pet of the kid runs in front. */
  base: i => { const s = Race.st; return s.ty + s.lane * (i || 4) - 6; },
  tap() {
    const s = Race.st, me = s.g.run[0];
    if (s.wait > 0 || s.over) return;
    const did = GameRules.race.tap(s.g, me);
    if (did === 'jump') { s.jumps++; Sound.play('pop'); }
    if (did === 'swim') { Sound.play('tap'); Sparks.add(s.parts, me.x - s.cam - 8, Race.base(0) - 4, 5, ['#FFFFFF', '#CDEFFF'], 46); }
  },
  hud() {
    const s = Race.st, me = s.g.run[0], place = me.place || 1 + s.g.run.filter(r => !r.kid && (r.place || r.x > me.x)).length, wet = GameRules.race.wet(s.g, me);
    s.g.run.forEach((r, i) => { s.dots[i].style.left = Math.min(100, r.x / s.g.track.len * 100) + '%'; });
    if (s.place !== place) { s.place = place; $('#rc-place').textContent = t('game.place.' + place); }
    if (s.wet !== wet) { s.wet = wet; $('#rc-do').textContent = t(wet ? 'game.key.swim' : 'game.key.jump'); $('.rcgo', s.root).classList.toggle('sky', wet); }
    const key = me.place ? '' : wet ? 'game.race.swim' : s.jumps < 2 && me.x < s.g.track.pool[0] ? 'game.race.jump' : '', say = $('#rc-say');
    if (say.dataset.k !== key) { say.dataset.k = key; say.hidden = !key; if (key) say.textContent = t(key); }
  },
  step(dt) {
    const s = Race.st, { g } = s, me = g.run[0], { w } = s.c;
    if (s.wait > 0) { s.wait -= dt; return; }
    for (const [what, r, x] of GameRules.race.step(g, dt)) {
      const i = g.run.indexOf(r), at = r.x - s.cam, y = Race.base(i), seen = at > -20 && at < w + 20;
      if (what === 'hit' && seen) { Sparks.add(s.parts, at + 8, y - 12, 9, ['#FFE27A', '#FFFFFF'], 60); if (r.kid) Sound.play('wrong'); }
      if (what === 'splash' && seen) { Sparks.add(s.parts, at, y - 4, 16, ['#FFFFFF', '#CDEFFF', '#8FD4F5'], 90); if (r.kid) Sound.play('pop'); }
      if (what === 'treat') { s.eaten.add(x); Sound.play('star'); Sparks.add(s.parts, at, y - 34, 12, ['#FFE27A', '#FFFFFF', '#FF9CBC'], 75); }
      if (what === 'end' && r.kid) { s.done = 0.01; Sound.play(r.place === 1 ? 'approve' : 'star'); if (r.place < 4) burst({ left: 0, top: (s.ty - 40) * s.c.z, width: w * s.c.z, height: s.lane * 4 * s.c.z }, r.place === 1 ? 40 : 14); }
    }
    s.cam = Math.min(me.x - s.at, g.track.len - Math.round(w * 0.45));
    Race.hud();
    if (s.done && !s.over && (s.done += dt) > 2.2) Race.end();
  },
  end() {
    const s = Race.st, place = s.g.run[0].place, first = place === 1;
    s.over = true;
    Play.end('race', s.ctx, { win: first ? true : place === 4 ? false : null, value: place, title: first ? t('game.race.win', { Pet: s.ctx.Pet, _g: petG(s.ctx.pet) }) : t('game.place.' + place), big: first ? sprite('rc_cup', 4) : null, text: first ? '' : t('game.race.close') });
  },

  /* ---------- the picture ---------- */
  /** A strip that repeats from side to side, painted once. */
  tile(key, w, h, paint) {
    if (!Race.tiles[key]) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(painter(c.getContext('2d'), w, h)); if (!Pixels.image(SPRITE_SHEET.url).naturalWidth) return c; Race.tiles[key] = c; }
    return Race.tiles[key];
  },
  strip(ctx, tile, shift, y) { for (let x = -(((shift % tile.width) + tile.width) % tile.width); x < Race.st.c.w; x += tile.width) ctx.drawImage(tile, Math.round(x), Math.round(y)); },
  /** The crowd: small pets that jump by turns. */
  crowd: turn => Race.tile('crowd' + turn, 220, 56, p => {
    const fur = ['#A06A42', '#97A0B4', '#E8A23C', '#F2E3CF', '#5FA8A0', '#E07AA0', '#6A4A3C', '#C9B4F0'];
    p.r(0, 6, 220, 50, '#5468A8');
    for (let r = 0; r < 3; r++) {
      const y = 16 + r * 13;
      p.r(0, y + 3, 220, 11, ['#6E84C6', '#6379BC', '#5A70B2'][r]); p.r(0, y + 3, 220, 1, '#93A8E2');
      for (let i = 0; i < 20; i++) {
        const luck = chance(61 + r, i), x = 6 + i * 11 + (r % 2) * 5, up = (i + r) % 2 === turn ? 2 : 0, c = fur[Math.floor(luck * 7.99)];
        if (luck > 0.93) continue;
        p.r(x - 5, y - 7 - up, 3, 4, c); p.r(x + 2, y - 7 - up, 3, 4, c); p.o(x, y - up, 5, 5, c); p.r(x - 3, y - 1 - up, 1, 2, '#2E1D29'); p.r(x + 2, y - 1 - up, 1, 2, '#2E1D29'); p.r(x - 1, y + 1 - up, 2, 1, '#2E1D29');
        if (i % 5 === 2) { p.r(x + 4, y - 14 - up, 1, 11, '#F4F8FF'); p.r(x + 5, y - 14 - up, 7, 5, ['#F0628C', '#FFD84F', '#8BDD62'][r]); }
      }
    }
    p.r(0, 45, 220, 11, '#2E1D29');
    for (let x = 0; x < 220; x += 44) { p.r(x, 46, 22, 9, '#F0628C'); p.r(x + 22, 46, 22, 9, '#FFF3E0'); p.r(x, 46, 22, 1, '#FF9CBC'); for (const [at, c] of [[11, '#FFF3E0'], [33, '#F0628C']]) { p.o(x + at, 52, 3, 2, c); for (const d of [-4, -1, 2]) p.r(x + at + d, 48, 2, 2, c); } }
  }),
  ground: () => Race.tile('ground', 264, 60, p => {
    p.r(0, 0, 264, 60, '#83C95C'); p.r(0, 0, 264, 1, '#B4E07C');
    for (let i = 0; i < 90; i++) { const x = chance(71, i) * 262, y = 3 + chance(72, i) * 54; p.r(x, y, 1, 2, i % 3 ? '#5FA848' : '#B4E07C'); p.r(x + 1, y + 1, 1, 1, i % 3 ? '#5FA848' : '#B4E07C'); }
    for (let i = 0; i < 6; i++) p.s(i % 3 === 2 ? 'bush' : 'flower', 8 + i * 43, 20 + i % 2 * 9);
  }),
  hills: () => Race.tile('hills', 300, 70, p => {
    for (const [x, rx, ry, c] of [[60, 90, 44, '#A9DBA2'], [210, 100, 52, '#A9DBA2'], [130, 80, 30, '#93CE93'], [280, 70, 34, '#93CE93'], [-20, 70, 34, '#93CE93']]) p.o(x, 70, rx, ry, c);
    for (const x of [18, 96, 172, 246]) p.s('tree', x, 66 + x % 5);
  }),
  runner(p, i, now) {
    const s = Race.st, r = s.g.run[i], id = s.pets[i], base = Race.base(i), stop = s.g.track.len + 34 + i * 7, there = r.place && r.x >= stop, x = Math.min(r.x, r.place ? stop : Infinity) - s.cam, wet = GameRules.race.wet(s.g, r), { ctx } = p, have = PetPlay.states(id);
    if (x < -40 || x > s.c.w + 40) return;
    const o = { flip: true, acc: i ? null : s.ctx.acc, seed: i * 7 }, hop = have.happy || have.idle;
    let state = s.wait > 0 ? 'idle' : there ? (r.place === 1 || !i && r.place < 4 ? 'party' : 'happy') : r.slow > 0.3 ? 'sad' : 'walk';
    if (r.y > 2) { o.frame = hop[0] + Math.min(2, hop[1] - 1); o.flat = true; }
    if (wet) { // half in the water
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, s.c.w, base - 3); ctx.clip();
      PetPlay.draw(ctx, id, r.kid && !r.fast ? 'idle' : 'walk', now, x, base + 9 + (calmMotion() ? 0 : Math.round(Math.sin(now / 170 + i) * 1.5)), o);
      ctx.restore();
      p.o(x, base - 3, 20, 2, '#E3F7FF'); p.o(x, base - 2, 17, 1, '#8FD4F5');
      return;
    }
    p.o(x, base, Math.max(7, 15 - r.y / 6), 2.5, 'rgba(74,38,20,.32)');
    PetPlay.draw(ctx, id, state, now * (state === 'walk' ? 1.25 : 1), x, base - r.y, o);
    if (state === 'walk' && r.y <= 0 && !calmMotion()) for (let k = 0; k < 2; k++) { const u = (now / 260 + k / 2 + i * 0.3) % 1; p.r(x - 20 - u * 12, base - 1 - u * 5, 3 - u * 2, 3 - u * 2, '#F6CFA6'); }
    if (r.fast > 0 && !there) for (let k = 0; k < 3; k++) p.r(x - 34 - k * 5 - now / 40 % 8, base - 10 - k * 8, 10, 1, '#FFFFFF');
  },
  draw(dt) {
    const s = Race.st, { w, h } = s.c, ctx = s.c.g, p = painter(ctx, w, h), now = PetPlay.now(), calm = calmMotion(), { ty, lane, cam, g } = s, { pool, len } = g.track, R = GameRules.race, me = g.run[0], end = ty + lane * 4;
    if (!Pixels.image(SPRITE_SHEET.url).naturalWidth) return;
    p.b(0, ty - 40, SKY.day);
    fair(p, calm ? 0 : now, null, [[Math.max(34, ty - 96), 300, 30], [Math.max(52, ty - 74), 420, 140]]);
    Race.strip(ctx, Race.hills(), cam * 0.12, ty - 122);
    Race.strip(ctx, Race.crowd(calm ? 0 : Math.floor(now / 260) % 2), cam * 0.6, ty - 66);
    Race.strip(ctx, Race.ground(), cam, ty - 10);
    // the track
    p.r(0, ty - 2, w, lane * 4 + 4, '#FFF6E4');
    for (let i = 0; i < 4; i++) {
      const y = ty + lane * i;
      p.r(0, y, w, lane - (i < 3 ? 1 : 0), i === 3 ? '#F2B27E' : i % 2 ? '#DE9365' : '#D88A5C');
      for (let k = 0; k < 14; k++) { const x = (((chance(75 + i, k) * 420 - cam) % 420) + 420) % 420; if (x < w) p.r(x, y + 4 + chance(79 + i, k) * (lane - 8), 4, 1, i === 3 ? (k % 2 ? '#FFD0A4' : '#DC9661') : k % 2 ? '#EDAB80' : '#C27A4E'); }
      if (i) p.r(0, y - 1, w, 1, '#FFF6E4');
    }
    Race.strip(ctx, Race.ground(), cam, end + 2);
    if (h > end + 62) p.r(0, end + 60, w, h, '#83C95C');
    const a = pool[0] - cam, b = pool[1] - cam;
    if (a < w && b > 0) {
      p.r(a - 5, ty - 4, b - a + 10, lane * 4 + 8, '#2E6F9E'); p.r(a - 4, ty - 3, b - a + 8, lane * 4 + 6, '#EAF7FC'); p.r(a, ty, b - a, lane * 4, '#4FB0E4'); p.r(a, ty, b - a, 3, '#3A93C9');
      for (let i = 0; i < 4; i++) { for (let x = Math.max(a, -16) + 4, k = 0; x < Math.min(b, w) - 8; x += 17, k++) p.r(x + (calm ? 0 : Math.sin(now / 400 + k + i) * 3), ty + lane * i + 8 + (k * 11) % (lane - 12), 8, 1, k % 3 ? '#8FD4F5' : '#D9F4FF'); if (i) for (let x = a, k = 0; x < b; x += 5, k++) p.r(x, ty + lane * i - 1, 4, 2, k % 4 < 2 ? '#E5484D' : '#FFFFFF'); }
    }
    p.r(18 - cam, ty, 3, lane * 4, '#FFFFFF');
    const goal = Math.round(len - cam);
    if (goal < w + 20) { for (let y = 0; y < lane * 4; y += 4) for (let k = 0; k < 3; k++) p.r(goal + k * 4, ty + y, 4, Math.min(4, lane * 4 - y), (k + y / 4) % 2 ? '#2E1D29' : '#FFFFFF'); }
    // the kid runs on the grass, and stops at the end to cheer
    const kid = Math.min(me.x + s.kid - s.at, len + 62) - cam, happy = me.place && me.place < 4;
    p.o(kid, ty - 4, 11, 2, 'rgba(46,60,29,.3)');
    PetPlay.kid(ctx, s.ctx.P, happy ? 'cheer' : s.wait > 0 || me.place ? 'idle' : 'walk', now, kid, ty - 4);
    for (let i = 1; i <= 4; i++) { // from the far lane to the near one
      const n = i % 4, r = g.run[n], y = Race.base(n);
      for (const x of g.track.fences) {
        const at = Math.round(x - cam);
        if (at < -20 || at > w + 20) continue;
        if (!r.down.includes(x)) { p.o(at + 1, y + 2, 8, 2, 'rgba(74,38,20,.3)'); p.s('rc_fence' + (i - 1), at - 7, y + 4); continue; }
        ctx.save(); ctx.translate(at + 24, y - 8); ctx.rotate(Math.PI / 2); Pixels.draw(ctx, 'rc_fence' + (i - 1), 0, 0, 1); ctx.restore();
      }
      if (!n) for (const x of g.track.treats) if (!s.eaten.has(x) && x - cam < w + 20 && x - cam > -20) p.s('bone_treat', x - cam - 10, y - 30 + (calm ? 0 : Math.round(Math.sin(now / 260 + x) * 2)));
      Race.runner(p, n, now);
    }
    if (goal < w + 20) for (const [x, y, up] of [[goal - 2, ty + 2, 46], [goal + 11, end + 3, 52]]) { // a pole with a flag at each side of the line
      p.r(x, y - up, 4, up, '#2E1D29'); p.r(x + 1, y - up + 1, 2, up - 2, '#F4F8FF'); p.r(x + 4, y - up, 21, 14, '#2E1D29');
      for (let k = 0; k < 20; k++) { const cx = k % 5, cy = k >> 2 & 3; p.r(x + 4 + cx * 4, y - up + 1 + cy * 3 + (calm ? 0 : Math.round(Math.sin(now / 160 - cx))), 4, 3, (cx + cy) % 2 ? '#2E1D29' : '#FFFFFF'); }
    }
    if (!me.place && !(s.wait <= 0 && me.x > 400)) Pixels.draw(ctx, 'turn', me.x - cam - 8, Race.base(0) - 60 - (calm ? 0 : Math.floor(now / 260) % 2 * 2));
    s.parts = Sparks.draw(ctx, s.parts, dt);
  },
};
ACTIONS['rc-level'] = d => { Race.hard = d.v === 'hard'; Play.restart(); };
GAME.race = { id: 'race', start: Race.start, fit: Race.fit, own: true, action: true };
