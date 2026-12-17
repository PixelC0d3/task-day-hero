'use strict';
/* Play area (RF-JOG-01): simple games with the kid's companion. They give no stars, so the tasks stay the way to earn them.
 * Each game file registers itself in GAME[id] = { id, start(root, ctx), stop?() } and draws only inside `root`. */

const GAME = {};
const GAME_ORDER = ['bubbles', 'memory', 'ttt', 'blocks', 'volley', 'checkers'];
/** How each game keeps its record (Engine.recordGame): wins, best score or fewest moves. */
const GAME_RECORD = { ttt: 'win', checkers: 'win', volley: 'win', blocks: 'high', bubbles: 'high', memory: 'low' };

function gameRecordText(P, id) {
  const g = P.games || {};
  if (GAME_RECORD[id] === 'win') return g[id] && g[id].w ? t('play.wins', { n: g[id].w }) : '';
  if (id === 'memory') {
    const best = [6, 8, 10].map(n => g['memory' + n]).filter(Boolean);
    return best.length ? t('play.fewest', { n: Math.min(...best) }) : '';
  }
  return g[id] ? t('play.best', { n: formatNumber(g[id]) }) : '';
}

SCREENS.play = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const open = Engine.gamesOpen(S, P, Dates.today());
    const head = '<div class="playhead">' + petFigure(P.activePet, P.equipped.pet, 4, 'hop', 'happy') +
      '<div><h1 class="pf t-l">' + t('play.title') + '</h1><p class="sub">' + t('play.sub', { Pet: petWithArticle(P.activePet, true) }) + '</p></div></div>';
    if (!open.open) {
      const pct = open.goal ? Math.round(open.marked / open.goal * 100) : 0;
      const body = open.mode === 'off' ? '<p class="b">' + t('play.off') + '</p>' :
        '<h2 class="pf t-m">' + t('play.locked.title') + '</h2><p>' + t('play.locked.text', { Pet: petWithArticle(P.activePet, true) }) + '</p>' +
        '<div class="bar mt"><b style="width:' + pct + '%"></b></div><p class="sub mt">' + t('play.locked.count', { a: open.marked, b: open.goal }) + '</p>' +
        '<button class="btn teal mt" data-act="nav" data-s="home">' + t('play.locked.go') + '</button>';
      return kidShell('play', head + '<div class="card playlock">' + body + '</div>');
    }
    const cards = GAME_ORDER.filter(id => GAME[id]).map(id => '<button class="gcard g-' + id + '" data-act="game-open" data-g="' + id + '">' +
      '<span class="gpic">' + taskArt(GAME_ICONS[id], 2) + '</span><b>' + t('game.' + id) + '</b><small>' + t('game.' + id + '.hint') + '</small>' +
      '<span class="grec">' + gameRecordText(P, id) + '</span></button>').join('');
    return kidShell('play', head + '<div class="gcards">' + cards + '</div><p class="sub ctr mt">' + t('play.note') + '</p>');
  },
};
ACTIONS['game-open'] = d => go('game', { id: d.g });

/* ---------- the game screen: the running game survives a redraw of the page (its root element moves to the new page) ---------- */
const Play = {
  cur: null,
  token: 0,
  ctx() {
    const P = currentProfile();
    return { P, pet: P.activePet, acc: P.equipped.pet, Pet: petWithArticle(P.activePet, true), pet_: petWithArticle(P.activePet, false), token: Play.token };
  },
  attach(id) {
    const stage = $('#gstage');
    if (!stage) return;
    // the same visit (same params object): a redraw only moves the running game into the new page
    if (Play.cur && Play.cur.id === id && Play.cur.params === ui.params) { if (Play.cur.root !== stage) stage.replaceWith(Play.cur.root); return; }
    Play.stop();
    Play.token += 1;
    Play.cur = { id, root: stage, params: ui.params };
    GAME[id].start(stage, Play.ctx());
  },
  restart() {
    if (!Play.cur) return;
    const { id, root, params } = Play.cur;
    Play.stop();
    Play.token += 1;
    Play.cur = { id, root, params };
    root.innerHTML = '';
    GAME[id].start(root, Play.ctx());
  },
  stop() {
    if (!Play.cur) return;
    const G = GAME[Play.cur.id];
    Play.cur = null;
    Play.token += 1;
    if (G.stop) G.stop();
  },
  /** A game loop keeps going only while its own game is on screen. */
  alive: token => token === Play.token && ui.screen === 'game' && !!Play.cur,
  /** The end of a game: result, record and the two ways out. win: true, false or null (draw). */
  end(id, ctx, { win, value, title, text }) {
    const P = ctx.P;
    const kind = GAME_RECORD[id];
    const key = id === 'memory' ? 'memory' + value.pairs : id;
    const record = kind === 'win' ? Engine.recordGame(P, key, win ? 'w' : win === false ? 'l' : 'd', 'win') : Engine.recordGame(P, key, kind === 'low' ? value.moves : value, kind);
    save();
    Sound.play(win === false ? 'shake' : 'approve');
    openModal('<div class="ctr gameend">' + '<div class="celeb-stage">' + petFigure(ctx.pet, ctx.acc, 6, 'jump', win === false ? 'idle' : 'party') +
      (win !== false ? '<i class="heart" aria-hidden="true">' + sprite('heart', 3) + '</i>' : '') + '</div>' +
      '<h2 class="pf t-l">' + title + '</h2>' + (text ? '<p class="b big">' + text + '</p>' : '') +
      (record ? '<p class="rec pf">🏆 ' + t('game.record') + '</p>' : '') +
      '<button class="btn gold mt" data-act="game-again" autofocus>' + t('game.again') + '</button>' +
      '<button class="btn ghost" data-act="game-exit">' + t('game.exit') + '</button></div>', { locked: true });
    if (win !== false) setTimeout(() => burst($('#layer .gameend .celeb-stage'), 22), 120);
  },
};
SCREENS.game = {
  render(p) {
    const G = GAME[p.id];
    if (!G || !currentProfile()) return '';
    return '<div class="page gamepage g-' + p.id + '"><div class="ghead"><button class="ibtn" data-act="game-exit" aria-label="' + t('game.exit') + '">←</button>' +
      '<h1 class="pf t-m">' + t('game.' + p.id) + '</h1>' + muteButton() + '</div><div class="gstage" id="gstage"></div></div>';
  },
  after(p) {
    const P = currentProfile();
    if (!P || !GAME[p.id] || !Engine.gamesOpen(S, P, Dates.today()).open) return go('play');
    Play.attach(p.id);
  },
};
ACTIONS['game-exit'] = () => { closeModal(); Play.stop(); go('play'); };
ACTIONS['game-again'] = () => { closeModal(); Play.restart(); };

/* ---------- helpers for the games ---------- */
/** Image of a sprite for a canvas, read from the CSS so it also works in the one-file build (images inlined). */
const SpriteImages = {};
function spriteImage(name) {
  if (SpriteImages[name]) return SpriteImages[name];
  const el = document.createElement('i');
  el.className = 'sp sp-' + name;
  document.body.appendChild(el);
  const url = getComputedStyle(el).backgroundImage.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
  el.remove();
  const img = new Image();
  img.src = url;
  return (SpriteImages[name] = img);
}
/** Draws a sprite on a canvas with its feet at (x, y). flip: looking the other way. */
function drawSprite(g, name, x, y, scale, flip) {
  const img = spriteImage(name);
  if (!img.complete || !img.naturalWidth) return;
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(x), Math.round(y));
  if (flip) g.scale(-1, 1);
  g.drawImage(img, -w / 2, -h, w, h);
  g.restore();
}
/** A canvas sized for the screen, sharp on high-density screens. Returns { cv, g, w, h } in CSS pixels. */
function gameCanvas(parent, w, h, cls) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  cv.style.width = w + 'px';
  cv.style.height = h + 'px';
  if (cls) cv.className = cls;
  parent.appendChild(cv);
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingEnabled = false;
  return { cv, g, w, h };
}
/** Hold-to-repeat buttons ([data-k]) and the keyboard, for the action games. */
function gameKeys(root, token, onKey, repeat) {
  const timers = {}, held = {};
  const release = k => { if (!held[k]) return; held[k] = false; clearInterval(timers[k]); onKey(k, false); };
  root.querySelectorAll('[data-k]').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (!Play.alive(token)) return;
      held[k] = true;
      onKey(k, true);
      clearInterval(timers[k]);
      if (repeat && repeat[k]) timers[k] = setInterval(() => (Play.alive(token) ? onKey(k, true, true) : release(k)), repeat[k]);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => release(k)));
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'jump', Enter: 'jump' };
  const down = e => {
    if (!Play.alive(token)) return document.removeEventListener('keydown', down);
    if (ui.modal || !KEYS[e.key]) return;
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
const padBtn = (k, icon, label) => '<button class="padbtn" data-k="' + k + '" aria-label="' + t(label) + '">' + icon + '</button>';

/* ---------- parents: when the kids can play (RF-JOG-06) ---------- */
const GAMES_MODES = ['on', 'after', 'off'];
PANEL_ROWS.push({ order: 40, icon: '🎮', label: () => t('games.pref'), value: () => t('games.pref.' + (S.settings.games || 'on')), act: 'games-pref' });
ACTIONS['games-pref'] = () => openModal('<h2 class="pf t-m">' + t('games.pref.title') + '</h2><p class="sub">' + t('games.pref.text') + '</p><div class="choices mt">' +
  GAMES_MODES.map(m => '<button class="choice' + ((S.settings.games || 'on') === m ? ' on' : '') + '" data-act="games-set" data-v="' + m + '" aria-pressed="' + ((S.settings.games || 'on') === m) + '">' +
    '<b>' + t('games.pref.icon.' + m) + ' ' + t('games.pref.' + m) + '</b><span>' + t('games.pref.' + m + '.text') + '</span></button>').join('') +
  '</div><button class="btn ghost mt" data-act="modal-close">' + t('common.close') + '</button>');
ACTIONS['games-set'] = d => { S.settings.games = d.v; closeModal(); commit(); toast(t('games.pref.saved', { v: t('games.pref.' + d.v) })); };
