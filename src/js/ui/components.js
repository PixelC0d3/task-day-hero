'use strict';
/* Reusable UI pieces: sprites, avatar and pet figures, house scene, PIN keypad, kid shell. */

function sprite(name, scale, cls) {
  return '<i class="sp sp-' + name + (cls ? ' ' + cls : '') + '"' + (scale ? ' style="--s:' + scale + '"' : '') + ' aria-hidden="true"></i>';
}

/** Character (20x22) with the equipped accessory, positioned in sprite pixels. */
function avatarFigure(P, scale, opts) {
  opts = opts || {};
  const it = !opts.bare && P.equipped && P.equipped.head && ITEM[P.equipped.head];
  const acc = it && it.pos ? '<i class="sp sp-' + it.id + ' acc' + (it.back ? ' back' : '') + '" style="--x:' + it.pos[0] + ';--y:' + it.pos[1] + '" aria-hidden="true"></i>' : '';
  return '<span class="fig" style="--s:' + scale + '">' + acc + '<i class="sp ' + avatarClass(P) + ' body" aria-hidden="true"></i></span>';
}
/** Sprite class of the character: the composed custom look, or the ready-made sprite as a fallback. */
function avatarClass(P) { return Looks.classFor(P.look) || 'sp-' + P.avatar; }

/* RF-V1-04: animated sheet when there is one (assets/sprites/pets/anim). A missing state falls back to a close one. */
const STATE_FALLBACK = { sad: 'idle', sleep: 'idle', party: 'happy', walk: 'idle', happy: 'idle' };
function petState(petId, want) {
  const a = typeof PET_ANIMS !== 'undefined' && PET_ANIMS[petId];
  if (!a) return null;
  let s = want || 'idle';
  while (s && !a.states.includes(s)) s = STATE_FALLBACK[s];
  return s || a.states[0];
}
/** Pet with an accessory anchored on its head, neck or back. state: idle, happy, sad, sleep or party. */
function petFigure(petId, accessoryId, scale, cls, state) {
  const pet = PET[petId];
  const it = accessoryId && ITEM[accessoryId];
  const st = petState(petId, state || (cls === 'sad' ? 'sad' : cls === 'jump' ? 'happy' : 'idle'));
  const anim = st && PET_ANIMS[petId];
  if (anim && cls === 'hop') cls = ''; // the sheet already moves
  if (anim && cls === 'sad' && anim.states.includes('sad')) cls = '';
  let acc = '';
  if (pet && it && it.type === 'pet' && (!it.pet || it.pet === petId)) {
    const off = (anim && anim.offset) || [0, 0];
    const [ax, ay] = anim && anim.anchors && anim.anchors[it.slot] ? anim.anchors[it.slot] : [pet.anchors[it.slot][0] + off[0], pet.anchors[it.slot][1] + off[1]];
    acc = '<i class="sp sp-' + it.id + ' acc slot-' + it.slot + (it.slot === 'back' ? ' back' : '') + '" style="--x:' + ax + ';--y:' + ay + '" aria-hidden="true"></i>';
  }
  const body = anim ? 'pa-' + petId + ' st-' + st : 'sp-' + petId;
  return '<span class="fig petfig ' + (cls || '') + '" style="--s:' + scale + '">' + acc + '<i class="sp ' + body + ' body" aria-hidden="true"></i></span>';
}
function faceBadge(P, large) {
  return '<span class="face ' + P.gender + (large ? ' lg' : '') + '">' + avatarFigure(P, large ? 4 : 3) + '</span>';
}
/** Pet name with the Portuguese article: "A Capi", "o Bicudo". English has no article. */
function petWithArticle(id, capital) {
  const name = t('pet.' + id);
  if (LANG !== 'pt-BR') return name;
  const a = PET[id].gender === 'f' ? 'a' : 'o';
  return (capital ? a.toUpperCase() : a) + ' ' + name;
}
/** The house: background item, character and companion. --ps scales with the screen size. */
function houseScene(P, opts) {
  opts = opts || {};
  const bg = P.equipped && P.equipped.background && ITEM[P.equipped.background];
  return '<div class="scene bg-' + (bg ? bg.scene : 'house') + ' ' + (opts.cls || '') + '" id="' + (opts.id || 'scene') + '">' +
    '<div class="actors">' + avatarFigure(P, 'var(--ps)') +
    '<span class="petwrap' + (opts.missing ? ' missing' : '') + '" id="petwrap" data-act="pet-poke" title="' + t('home.petPoke') + '">' + (opts.missing ? '<span class="miss-bubble">' + t('pets.missing.bubble', { Pet: petWithArticle(P.activePet, true), _g: PET[P.activePet].gender === 'f' ? 'f' : 'm' }) + '</span>' : '') +
    petFigure(P.activePet, P.equipped && P.equipped.pet, 'var(--ps)', opts.missing ? 'sad' : 'hop', opts.missing ? 'sad' : bg && bg.scene === 'night' ? 'sleep' : 'idle') + '</span></div></div>';
}

/* ---------- PIN keypad (used by the first-use setup and by T19) ---------- */
function keypad(buffer, opts) {
  opts = opts || {};
  let dots = '<div class="dots' + (opts.shake ? ' shake' : '') + '" aria-label="' + buffer.length + '/4">';
  for (let i = 0; i < 4; i++) dots += '<i class="' + (i < buffer.length ? 'f' : '') + '"></i>';
  dots += '</div>';
  const dis = opts.locked ? ' disabled' : '';
  let keys = '';
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9']) keys += '<button data-act="pin-key" data-k="' + k + '" aria-label="' + t('pin.digit', { n: k }) + '"' + dis + '>' + k + '</button>';
  keys += (opts.left || '<span></span>') + '<button data-act="pin-key" data-k="0"' + dis + '>0</button>' +
    '<button class="x" data-act="pin-key" data-k="del" aria-label="' + t('pin.delete') + '">⌫</button>';
  return dots + '<div class="keypad">' + keys + '</div>';
}
/* ui.pad = { buffer, onComplete(pin) } — whoever opens the keypad decides what to do with the 4 digits. */
ACTIONS['pin-key'] = d => {
  const pad = ui.pad;
  if (!pad || pad.busy) return;
  if (d.k === 'del') pad.buffer = pad.buffer.slice(0, -1);
  else if (pad.buffer.length < 4) pad.buffer += d.k;
  pad.shake = false;
  render();
  if (pad.buffer.length === 4) {
    pad.busy = true;
    const pin = pad.buffer;
    setTimeout(async () => { await pad.onComplete(pin); pad.busy = false; }, 120);
  }
};
document.addEventListener('keydown', e => {
  if (!ui.pad || ui.modal || !$('.keypad')) return;
  if (/^\d$/.test(e.key)) ACTIONS['pin-key']({ k: e.key });
  else if (e.key === 'Backspace') ACTIONS['pin-key']({ k: 'del' });
});

function stepsBar(n) {
  let h = '<div class="steps" aria-label="' + t('wizard.step', { n }) + '">';
  for (let i = 1; i <= 4; i++) h += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
  return h + '</div>';
}

/* ---------- kid shell: bottom navigation (phone) or side rail (tablet/PC) ---------- */
const NAV = [['home', '🏠', 'nav.home'], ['play', '🎮', 'nav.play'], ['streak', '🔥', 'nav.streak'], ['bag', '🎒', 'nav.bag'], ['pets', '🐾', 'nav.pets'], ['trophies', '🏆', 'nav.trophies']];
function kidShell(active, inner) {
  const nav = NAV.filter(n => n[0] !== 'play' || S.settings.games !== 'off').map(([id, icon, key]) => '<button data-act="nav" data-s="' + id + '"' + (active === id ? ' aria-current="page"' : '') +
    '><span class="e">' + icon + '</span>' + t(key) + '</button>').join('');
  return '<div class="shell"><nav class="nav" aria-label="' + esc(APP.name) + '">' + nav + '</nav><div class="main">' + inner + '</div></div>';
}
ACTIONS.nav = d => go(d.s);

/** Lock button for the parents' area, with the number of pending approvals (RF-APR-05). */
function lockButton() {
  const n = Engine.pending(S).length;
  return '<button class="ibtn pbtn" data-act="parents" aria-label="' + t('players.parents') + (n ? ' · ' + t('players.pending', { n }) : '') + '">' +
    sprite('lock', 3) + '<span aria-hidden="true">' + t('device.parentsBtn') + '</span>' + (n ? '<span class="badge-n">' + n + '</span>' : '') + '</button>';
}

/* ---------- task pictures (RF-TAR-08): pixel art from assets/tasks.png; an emoji the sheet lacks stays an emoji ---------- */
function taskArt(icon, z) {
  const A = TASK_ART, i = A.at[String(icon || '').replace(/\uFE0F/g, '')];
  if (i == null) return '<span class="tico emo" style="--z:' + (z || 1) + '" aria-hidden="true">' + esc(icon) + '</span>';
  const pos = (n, of) => (of > 1 ? n * 100 / (of - 1) : 0) + '%';
  return '<i class="tico" style="--z:' + (z || 1) + ';background-size:' + A.cols * 100 + '% ' + A.rows * 100 + '%;background-position:' +
    pos(i % A.cols, A.cols) + ' ' + pos(Math.floor(i / A.cols), A.rows) + '" aria-hidden="true"></i>';
}

/* ---------- small animations (RF-V1-08): confetti, a floating text, the pet jumping with a heart ---------- */
const calmMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
/** Confetti from the middle of an element (or a saved DOMRect). */
function burst(target, n) {
  const r = target && (target.getBoundingClientRect ? target.getBoundingClientRect() : target);
  if (!r || calmMotion()) return;
  const box = document.createElement('div');
  box.className = 'fxburst';
  box.style.left = (r.left + r.width / 2) + 'px';
  box.style.top = (r.top + r.height / 2) + 'px';
  const colors = ['#F2B632', '#23877A', '#C2456E', '#D98B3A', '#2F74C6'];
  n = n || 14;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 2 * i / n + Math.random() * 0.5, d = 36 + Math.random() * 44, p = document.createElement('i');
    p.style.cssText = '--dx:' + Math.round(Math.cos(a) * d) + 'px;--dy:' + Math.round(Math.sin(a) * d) + 'px;background:' + colors[i % colors.length];
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 900);
}
/** Text that rises and fades from an element: "+3", "Ponto!" */
function floatText(target, html) {
  const r = target && (target.getBoundingClientRect ? target.getBoundingClientRect() : target);
  if (!r) return;
  const el = document.createElement('div');
  el.className = 'fxfloat pf';
  el.innerHTML = html;
  el.style.left = (r.left + r.width / 2) + 'px';
  el.style.top = r.top + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
/** The companion in the house jumps with a heart. */
function petCheer() {
  const w = $('#petwrap');
  if (!w || w.classList.contains('missing')) return;
  w.classList.remove('cheer');
  void w.offsetWidth; // restart the animation
  w.classList.add('cheer');
  const h = document.createElement('i');
  h.className = 'fxheart';
  h.innerHTML = sprite('heart', 3);
  w.appendChild(h);
  setTimeout(() => h.remove(), 1000);
}
ACTIONS['pet-poke'] = () => { petCheer(); Sound.play('pop'); };

/* ---------- items: sprite, sticker or background thumbnail ---------- */
function itemIcon(id, scale, cls) {
  const it = ITEM[id];
  if (!it) return '';
  if (it.type === 'background') return '<span class="bgthumb scene bg-' + it.scene + ' ' + (cls || '') + '" style="--ps:' + (scale / 2.6).toFixed(2) + '" aria-hidden="true"></span>';
  if (it.type === 'sticker') return '<span class="sticker' + (it.gold ? ' gold' : '') + ' ' + (cls || '') + '" aria-hidden="true">' + sprite(it.art, Math.max(2, scale - 1)) + '</span>';
  return sprite(id, scale, cls);
}
const rarityChip = r => '<span class="rar r-' + r + '">' + t('rarity.' + r) + '</span>';

/** Footer of the main screens: who made the app, its page on itch.io and the version. */
function appFooter() {
  return '<footer class="appfoot"><span>' + t('footer.by', { name: esc(APP.author) }) + ' · <a href="' + APP.itch + '" target="_blank" rel="noopener">itch.io</a></span>' +
    '<span>' + t('footer.version', { v: esc(APP.build) }) + ' · <button class="linkbtn" data-act="update-check">🔄 ' + t('update.check') + '</button></span></footer>';
}
