'use strict';
/* Play area (RF-JOG-01): simple games with the kid's companion. They give coins for the shop (RF-MOE-02); stars come only from tasks.
 * Each game file registers itself in GAME[id] = { id, start(root, ctx), fit?(), own?, action? } and draws only inside `root`.
 * fit: the screen changed its size. own: the game paints its own scenery. action: the time only runs after "Go!".
 * free: there is no end to it, nor a record (the park): Back leaves at once. */

const GAME = {};
/* the list of the games, in two groups: to think and to move */
const GAME_GROUPS = { think: ['boxes', 'snake', 'fishing', 'memory', 'ttt', 'checkers'], move: ['race', 'bubbles', 'volley', 'blocks'] };
const GAME_NEW = ['boxes', 'snake', 'fishing', 'race'];
/** How each game keeps its record (Engine.recordGame): wins, best score or fewest moves. */
const GAME_RECORD = { ttt: 'win', checkers: 'win', volley: 'win', race: 'win', blocks: 'high', bubbles: 'high', boxes: 'high', snake: 'high', fishing: 'high', memory: 'low' };

function gameRecordText(P, id) {
  const g = P.games || {};
  if (GAME_RECORD[id] === 'win') return g[id] && g[id].w ? t('play.wins', { n: g[id].w }) : '';
  if (id === 'memory') {
    const best = [6, 8, 10].map(n => g['memory' + n]).filter(Boolean);
    return best.length ? t('play.fewest', { n: Math.min(...best) }) : '';
  }
  if (id === 'boxes') return g[id] ? t('play.stage', { a: Math.min(g[id], BOX_STAGES.length), b: BOX_STAGES.length }) : '';
  return g[id] ? t('play.best', { n: formatNumber(g[id]) }) : '';
}
/** A game in the list. */
function gameCard(P, id) {
  const rec = gameRecordText(P, id);
  return '<button class="card gcard" data-act="game-open" data-g="' + id + '"><span class="gpic g-' + id + '"><span class="gsc">' + Scenery.html('g_' + id, 2, 'still') + '</span>' + sprite('g_' + id, 4) + (!rec && GAME_NEW.includes(id) && !(P.games || {})[id] ? '<span class="tag new">' + t('play.new') + '</span>' : '') + '</span>' +
    '<b class="pf">' + t('game.' + id) + '</b><small>' + (rec ? icon('cup_s') + rec : t('game.' + id + '.hint')) + '</small></button>';
}
/** The gate of the park (RF-PAR-01), with the two on their way. */
const parkCard = P => '<button class="card gcard gpark" data-act="game-open" data-g="park"><span class="gpic">' + Scenery.html('g_park', 2) + '<span class="walkers">' + avatarFigure(P, 4) + petFigure(P.activePet, Engine.petWear(P), 4, 'flip') + '</span>' +
  '<span class="pill">' + icon('balloon') + Engine.parkToday(P).length + '/' + PARK_TOYS.length + '</span></span><b class="pf t-l">' + t('park.title') + '</b><small>' + t('park.sub', { Pet: petWithArticle(P.activePet, false) }) + '</small></button>';

SCREENS.play = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const open = Engine.gamesOpen(S, P, Dates.today()), Pet = petWithArticle(P.activePet, true);
    const page = (text, state, body) => kidShell('play', '<div class="page wide">' + kidHead(P, 'g_play', t('play.title'), text, state) + body + '</div>');
    if (open.mode === 'off') return page(t('play.off'), 'idle', '');
    if (!open.open) {
      return page(t('play.locked.title'), 'idle', '<div class="card playlock">' + icon('lock') + '<p class="b big">' + t('play.locked.text', { Pet }) + '</p>' +
        '<div class="bar"><b style="width:' + (open.goal ? Math.round(open.marked / open.goal * 100) : 0) + '%"></b></div><p class="sub">' + t('play.locked.count', { a: open.marked, b: open.goal }) + '</p>' +
        '<button class="btn gold" data-act="nav" data-s="home">' + t('play.locked.go') + '</button></div>');
    }
    const cards = Object.entries(GAME_GROUPS).map(([group, ids]) => '<h2 class="pf t-m sec-g">' + t('play.' + group) + '</h2><div class="gcards">' + ids.filter(id => GAME[id]).map(id => gameCard(P, id)).join('') + '</div>').join('');
    const c = Engine.coinsToday(P);
    return page(t('play.sub', { Pet }), 'happy', '<div class="card row coinday">' + icon('coin') + '<span class="grow"><b>' + t(c.today < c.max ? 'play.coins' : 'play.coins.full') + '</b><span class="bar"><b style="width:' + c.today / c.max * 100 +
      '%"></b></span></span>' + (c.today < c.max ? '<b>' + t('home.goal', { a: c.today, b: c.max }) + '</b>' : '') + '</div>' + parkCard(P) + cards + '<p class="sub ctr mt">' + t('play.note') + '</p>');
  },
};
ACTIONS['game-open'] = d => go('game', { id: d.g });

/* ---------- the game screen: a redraw of the page keeps the running game ---------- */
const GAME_WAIT = 1.1; // seconds from the name of the game to "Go!"
const Play = {
  cur: null,
  token: 0,
  ctx() {
    const P = currentProfile();
    return { P, name: esc(P.name), pet: P.activePet, acc: Engine.petWear(P), Pet: petWithArticle(P.activePet, true), token: Play.token };
  },
  attach(id) {
    const stage = $('#gstage');
    if (!stage) return;
    // the same visit (same params object): only move the running game into the new page
    if (Play.cur && Play.cur.id === id && Play.cur.params === ui.params) { if (Play.cur.root !== stage) stage.replaceWith(Play.cur.root); return; }
    Play.stop();
    Play.begin(id, stage, ui.params);
  },
  begin(id, root, params) {
    Play.token += 1;
    Play.cur = { id, root, params };
    root.innerHTML = '';
    GAME[id].start(root, Play.ctx());
    Play.intro(id);
  },
  restart() {
    if (!Play.cur) return;
    const { id, root, params } = Play.cur;
    Play.stop();
    Play.begin(id, root, params);
  },
  stop() {
    Play.cur = null;
    Play.token += 1;
  },
  /** The name of the game and, in the action games, "Go!". Touches go through it. */
  intro(id) {
    const token = Play.token, show = (html, ms) => {
      const page = $('.gamepage');
      if (!page || token !== Play.token) return;
      $$('.gintro', page).forEach(el => el.remove());
      page.insertAdjacentHTML('beforeend', '<div class="gintro pf" aria-hidden="true">' + html + '</div>');
      const el = page.lastElementChild;
      setTimeout(() => el.remove(), ms);
    };
    show(sprite('g_' + id, 'var(--ps)') + '<b>' + t('game.' + id) + '</b>', 900);
    if (GAME[id].action) setTimeout(() => { show('<b class="now">' + t('game.go') + '</b>', 600); if (Play.alive(token)) Sound.play('star'); }, GAME_WAIT * 1000);
  },
  /** A game loop keeps going only while its own game is on screen. */
  alive: token => token === Play.token && ui.screen === 'game' && !!Play.cur,
  /** Calls step(ms) on every frame while the game is on screen; it stops behind a sheet. */
  loop(token, step) {
    let last = 0;
    const frame = now => {
      if (!Play.alive(token)) return;
      if (!ui.modal) step(last ? Math.min(100, now - last) : 0);
      last = now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },
  /** The system's Back (back.js) stops the game first; another one leaves it. */
  pause() {
    openModal('<div class="ctr"><h2 class="pf t-l">' + t('game.pause') + '</h2><button class="btn gold mt" data-act="modal-close" autofocus>' + t('game.resume') + '</button><button class="btn mt" data-act="game-exit" data-back>' + t('game.leave') + '</button></div>');
  },
  /** The end of a game. win: true, false or null (draw). big: the result, label: what it counts, again: the words of the first button. */
  end(id, ctx, { win, value, title, big, label, text, again }) {
    const P = ctx.P, kind = GAME_RECORD[id], key = id === 'memory' ? 'memory' + value.pairs : id;
    const record = kind === 'win' ? Engine.recordGame(P, key, win ? 'w' : win === false ? 'l' : 'd', 'win') : Engine.recordGame(P, key, kind === 'low' ? value.moves : value.stage || value, kind);
    const got = Engine.gameCoins(P, id, { win, value }), xp = Engine.gameXp(P, ctx.pet, id, { win, value });
    const best = kind === 'low' ? t('play.fewest', { n: P.games[key] }) : gameRecordText(P, id);
    save();
    Sound.play(win === false ? 'pop' : 'approve');
    openModal('<div class="celeb gameend' + (win === false ? ' lost' : '') + '" role="dialog" aria-modal="true" aria-labelledby="ge-t"><div class="rays" aria-hidden="true"></div><div class="celeb-card">' +
      '<h2 class="pf t-l" id="ge-t">' + title + '</h2><div class="celeb-stage">' + Scenery.html('g_' + id, 3) + avatarFigure(P, 6, { state: win === false ? 'idle' : 'cheer' }) +
      petFigure(ctx.pet, ctx.acc, 6, '', win === false ? (id === 'volley' ? 'idle' : 'happy') : 'party') + '</div>' +
      (got.coins || xp.xp ? '<p class="pf t-m row ctr gcoins">' + (got.coins ? icon('coin') + '+' + t('home.coins', { n: got.coins }) : '') + (xp.xp ? '<span class="xpgain">+' + xp.xp + ' XP</span>' : '') + '</p>' : '') + (xp.up ? '<div class="lvline"><p class="pf t-m">' + t('level.up', { Pet: ctx.Pet, n: xp.up }) + '</p>' + levelNews(P, xp.up, xp.coins) + '</div>' : '') + (got.today < got.max ? '' : '<small class="b">' + t('play.coins.full') + '</small>') +
      (big != null ? '<p class="gresult pf">' + (label ? '<small>' + label + '</small>' : '') + big + '</p>' : '') + (text || win === false ? '<p class="b big">' + (text || t('game.lost')) + '</p>' : '') +
      (record ? '<p class="rec pf">' + icon('trophy') + t('game.record') + '</p>' : best ? '<p class="sub best">' + icon('cup_s') + best + '</p>' : '') +
      '<button class="btn gold" data-act="game-again" autofocus>' + (again || t('game.again')) + '</button><div class="row gap"><button class="btn" data-act="game-exit" data-back>' + t('game.exit') + '</button><button class="btn toshop" data-act="game-shop" aria-label="' + t('nav.shop') + ' · ' + t('home.coins', { n: P.coins }) + '">' + icon('shop') + '<span>' + t('nav.shop') + '<small>' + formatNumber(P.coins) + icon('coin_s') + '</small></span></button></div></div></div>',
    { locked: true, bare: true });
    holdTaps(900); // the last taps of the game do not skip the result
    if (win !== false) setTimeout(() => burst($('#layer .gameend .celeb-stage'), 24), 200);
  },
};
SCREENS.game = {
  render(p) {
    const G = GAME[p.id];
    if (!G || !currentProfile()) return '';
    return '<div class="gamepage g-' + p.id + '">' + (G.own ? '' : Scenery.html('g_' + p.id)) + '<div class="gstage" id="gstage"></div><div class="ghead"><button class="ibtn" data-act="game-exit" aria-label="' + t('game.exit') + '">' +
      icon('back') + '</button><h1 class="vh">' + t('game.' + p.id) + '</h1>' + muteButton() + '</div></div>';
  },
  after(p) {
    const P = currentProfile();
    if (!P || !GAME[p.id] || !Engine.gamesOpen(S, P, Dates.today()).open) return go('play');
    Play.attach(p.id);
  },
};
ACTIONS['game-exit'] = () => { closeModal(); Play.stop(); go('play'); };
ACTIONS['game-again'] = () => { closeModal(); Play.restart(); };
ACTIONS['game-shop'] = () => { closeModal(); Play.stop(); go('shop'); }; // the coins just won, and what they buy
window.addEventListener('resize', () => { const G = Play.cur && ui.screen === 'game' && GAME[Play.cur.id]; if (G && G.fit) G.fit(); });

/* ---------- helpers for the games ---------- */
/** Room for the game in CSS pixels. z = CSS px per art px (--ps in games.css); wide = lying screen. */
function gameRoom() {
  const el = $('.gamepage'), w = el.clientWidth, h = el.clientHeight;
  return { w, h, z: parseFloat(getComputedStyle(el).getPropertyValue('--ps')) / 2, wide: w > h };
}
/** Gives a canvas w x h pixels of the art, shown in whole pixels of the screen. */
function gameCanvas(cv, w, h, z) {
  cv.width = w; cv.height = h;
  cv.style.width = w * z + 'px'; cv.style.height = h * z + 'px';
  return cv.getContext('2d');
}
/** The line at the top, between the two round buttons: counters or the level. */
const gameBar = html => '<div class="gbar">' + html + '</div>';
const gameCount = (id, label, n) => '<span class="cnt"><small>' + t(label) + '</small><b class="pf" id="' + id + '">' + n + '</b></span>';
const gameLevels = (act, list, now) => '<div class="seg" role="group" aria-label="' + t('game.level') + '">' +
  list.map(([v, k]) => '<button data-act="' + act + '" data-v="' + v + '" aria-pressed="' + (v === now) + '">' + t('game.' + k) + '</button>').join('') + '</div>';
/** A player beside the board; the arrow shows whose turn it is. */
const gamePlayer = (cls, figure, turn, says, more) => '<div class="gp ' + cls + '">' + (says ? '<span class="bubble" role="status">' + says + '</span>' : '') + '<span class="gpf">' + (turn ? icon('turn', 'hop') : '') + figure + '</span>' + (more || '') + '</div>';
/** Paints a board game again. Who plays with the keyboard stays on the same square. */
function repaint(root, html) {
  const d = root.contains(document.activeElement) && document.activeElement.dataset;
  root.innerHTML = html;
  const el = d && d.act && $('[data-act="' + d.act + '"]' + (d.i ? '[data-i="' + d.i + '"]' : d.v ? '[data-v="' + d.v + '"]' : ''), root);
  if (el) el.focus({ preventScroll: true });
  bringToLife(root);
}
/** Hold-to-repeat buttons ([data-k] in .gpad) and the keyboard, for the action games. */
function gameKeys(root, token, onKey, repeat) {
  const timers = {}, at = {}, pad = $('.gpad', root) || root; // at: the button under each finger
  const lift = b => { b.classList.remove('dn'); clearTimeout(timers[b.dataset.k]); onKey(b.dataset.k, false); };
  const press = (id, b) => {
    const k = b.dataset.k, again = ms => { timers[k] = setTimeout(() => { if (!Play.alive(token)) return lift(b); onKey(k, true, true); again(repeat[k]); }, ms); };
    if (at[id]) lift(at[id]);
    at[id] = b;
    b.classList.add('dn');
    clearTimeout(timers[k]);
    onKey(k, true);
    if (repeat && repeat[k]) again(260); // a short touch is one step
  };
  const arrow = el => el && el.closest('[data-k=left],[data-k=right]');
  pad.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    e.preventDefault();
    if (!Play.alive(token)) return;
    if (e.isTrusted) pad.setPointerCapture(e.pointerId);
    press(e.pointerId, b);
  });
  pad.addEventListener('pointermove', e => { // the finger may slide from one arrow to the other
    const b = arrow(at[e.pointerId]) && arrow(document.elementFromPoint(e.clientX, e.clientY));
    if (b && b !== at[e.pointerId] && pad.contains(b)) press(e.pointerId, b);
  });
  ['pointerup', 'pointercancel'].forEach(ev => pad.addEventListener(ev, e => { if (at[e.pointerId]) lift(at[e.pointerId]); delete at[e.pointerId]; }));
  pad.addEventListener('contextmenu', e => e.preventDefault());
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'jump', Enter: 'jump' };
  const down = e => {
    if (!Play.alive(token)) return document.removeEventListener('keydown', down);
    if (ui.modal || !KEYS[e.key] || (e.key === 'Enter' && e.target.closest && e.target.closest('button:not([data-k])'))) return;
    e.preventDefault();
    onKey(KEYS[e.key], true, e.repeat);
  };
  const up = e => {
    if (!Play.alive(token)) return document.removeEventListener('keyup', up);
    if (KEYS[e.key]) onKey(KEYS[e.key], false);
  };
  document.addEventListener('keydown', down);
  document.addEventListener('keyup', up);
}
/** The four arrows, as on a keyboard. */
const arrowPad = () => '<div class="cross">' + padBtn('up', 'go', 'game.key.up', 'sky') + padBtn('left', 'go', 'game.key.left', 'sky') + padBtn('down', 'go', 'game.key.south', 'sky') + padBtn('right', 'go', 'game.key.right', 'sky') + '</div>';
/** Sliding the finger over a canvas: onWay(side) every `step` pixels of the screen; a touch that does not slide is onTap(x, y). */
function gameSwipe(cv, token, step, onWay, onTap) {
  let from = null, slid = false;
  cv.addEventListener('pointerdown', e => { if (Play.alive(token)) { from = [e.clientX, e.clientY]; slid = false; if (e.isTrusted) cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', e => {
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < step) return;
    slid = true;
    from = [e.clientX, e.clientY];
    onWay(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
  });
  cv.addEventListener('pointerup', e => { const r = cv.getBoundingClientRect(); if (from && !slid && onTap && Play.alive(token)) onTap(e.clientX - r.left, e.clientY - r.top); from = null; });
  cv.addEventListener('pointercancel', () => { from = null; });
}
const padBtn = (k, pic, label, cls) => '<button class="btn padbtn ' + (cls || '') + '" data-k="' + k + '" aria-label="' + t(label) + '">' + icon(pic) + '</button>';
/** A small number in a canvas, white with a dark line around it; (x, y) = its middle and its base. */
function pixelText(g, text, x, y) {
  g.font = '9px NA';
  g.textAlign = 'center';
  for (const [dx, dy, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 0, '#FFFFFF']]) { g.fillStyle = c || '#3B1626'; g.fillText(text, x + dx, y + dy); }
}
/** Little squares that fly and fall, in pixels of the art. */
const Sparks = {
  add(list, x, y, n, colors, force) {
    if (calmMotion()) return;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 2 * i / n + Math.random() * 0.6, v = force * (0.5 + Math.random() * 0.5);
      list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - force * 0.4, life: 0.35 + Math.random() * 0.3, c: colors[i % colors.length], s: i % 3 ? 2 : 3 });
    }
  },
  /** Moves them dt seconds and paints them. */
  draw(g, list, dt) {
    for (const p of list) {
      p.vy += 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      g.fillStyle = p.c;
      g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }
    return list.filter(p => p.life > 0);
  },
};

/* ---------- parents: when the kids can play (RF-JOG-06) ---------- */
const GAMES_MODES = ['on', 'after', 'off'];
PANEL_ROWS.push({ group: 'kids', order: 10, icon: 'games', label: () => t('games.pref'), value: () => t('games.pref.' + (S.settings.games || 'on')), act: 'games-pref' });
ACTIONS['games-pref'] = () => openModal('<h2 class="pf t-m">' + t('games.pref.title') + '</h2><p class="sub">' + t('games.pref.text') + '</p><div class="choices mt">' +
  GAMES_MODES.map((m, i) => choiceCard(['games', 'check', 'lock'][i], t('games.pref.' + m), t('games.pref.' + m + '.text'),
    'data-act="games-set" data-v="' + m + '"', (S.settings.games || 'on') === m)).join('') +
  '</div><button class="btn ghost mt" data-act="modal-close">' + t('common.close') + '</button>');
ACTIONS['games-set'] = d => { S.settings.games = d.v; closeModal(); commit(); toast(t('games.pref.saved', { v: t('games.pref.' + d.v) })); };
