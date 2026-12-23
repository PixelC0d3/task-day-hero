'use strict';
/* Reusable UI pieces: character and pet figures, house scene, PIN keypad, kid shell. Sprites and icons: sprites.js. */

/** The character with the equipped accessory. opts: bare = without it, state = idle or cheer, still = does not move. */
function avatarFigure(P, scale, opts) {
  opts = opts || {};
  const it = !opts.bare && P.equipped && ITEM[P.equipped.head];
  const acc = it ? '<i class="sp sp-' + it.id + ' acc' + (it.back ? ' back' : '') + '" aria-hidden="true"></i>' : '';
  return '<span class="fig' + (opts.still ? '' : ' kidfig') + '" data-st="' + (opts.state || 'idle') + '" data-seed="' + PetPlay.seed(P.name || 'kid') + '" style="--s:' + scale + '">' +
    acc + '<i class="sp ' + avatarClass(P) + ' body" aria-hidden="true"></i></span>';
}
const avatarClass = P => Looks.classFor(P.look || LOOK_PRESETS[P.avatar]);

/** Pet with its accessories, always on the right place (RF-V1-04). worn: null, one id or a list. state: idle, happy, sad, sleep, party, walk, eat. */
function petFigure(petId, worn, scale, cls, state) {
  const list = petOutfit(petId, worn);
  const st = PetPlay.states(petId), over = list.some(w => w.slot === 'neck') && st.over, tail = PetPlay.beyond(petId, list); // asleep, the head goes over what is around the neck
  return '<span class="fig petfig' + (cls ? ' ' + cls : '') + '" data-pet="' + petId + '" data-st="' + (state || 'idle') + '" data-seed="' + PetPlay.seed(petId + scale) + '" style="--s:' + scale + (tail > 0 ? ';--r:' + tail : '') + '">' +
    '<i class="sp pet-' + petId + ' body" aria-hidden="true"></i>' + list.map(w => '<i class="sp sp-' + w.id + ' acc" data-i="' + w.id + '" data-slot="' + w.slot + '" aria-hidden="true"></i>').join('') +
    (over ? '<i class="sp pet-' + petId + ' top" style="--o:' + (over[0] - st.sleep[0]) + '" aria-hidden="true"></i>' : '') + '</span>';
}
function faceBadge(P, large) {
  return '<span class="face ' + P.gender + (large ? ' lg' : '') + '">' + avatarFigure(P, 4, { still: !large, bare: !large }) + '</span>';
}
/** The face of a pet, cut around the place of its hat. */
function petFace(id) {
  const [x, y] = PetPlay.point(id, 'head', 0);
  return '<span class="face M"><i style="display:block;margin:' + (4 - y * 2) + 'px 0 0 ' + (36 - x * 2) + 'px">' + petFigure(id, null, 4) + '</i></span>';
}
/** Top of a kid's screen: a strip of scenery with the companion, the title and what the pet says. big: 1 = twice the height, 2 = taller, with the pet under the words. */
function kidHead(P, scene, title, text, state, big) {
  return '<header class="khead' + (big ? ' big' + (big > 1 ? ' tall' : '') : '') + '">' + Scenery.html(scene) + '<div class="grow"><h1 class="pf ' + (!big && title.length > 18 ? 't-m' : 't-l') + '">' + title + '</h1>' + (text ? '<p class="bubble">' + text + '</p>' : '') + '</div>' +
    petFigure(P.activePet, Engine.petWear(P), 'var(--ps)', '', state) + '</header>';
}
/** Pet name with the Portuguese article: "A Capi", "o Bicudo". English has no article. */
function petWithArticle(id, capital) {
  const name = t('pet.' + id);
  if (LANG !== 'pt-BR') return name;
  const a = PET[id].gender === 'f' ? 'a' : 'o';
  return (capital ? a.toUpperCase() : a) + ' ' + name;
}
/** The home of the companion: scenery, what the kid put there, character and pet (its life is in house.js). --ps scales with the screen size. opts.bg: another scenery, to try it. */
function houseScene(P, opts) {
  opts = opts || {};
  const home = Engine.homeOf(P, P.activePet), scene = opts.bg || home.scene, pet = P.activePet;
  const night = scene === 'night' || dayPart() === 'night';
  return '<div class="scene ' + (opts.cls || '') + '" id="' + (opts.id || 'scene') + '">' + Scenery.html(scene) + homeThings(home.items, scene) + '<div class="actors">' + avatarFigure(P, 'var(--ps)') +
    '<span class="petwrap' + (opts.missing ? ' missing' : '') + '"' + (opts.id ? ' data-still="1"' : ' id="petwrap" data-act="pet-poke"') + ' data-night="' + (night ? 1 : 0) + '" title="' + t('home.petPoke') + '">' +
    petFigure(pet, Engine.petWear(P), 'var(--ps)', '', opts.missing ? 'sad' : 'idle') + sprite('zzz', 'var(--ps)', 'zz') +
    (opts.missing ? '<span class="miss-bubble">' + t('pets.missing.bubble') + '</span>' : '') + '</span></div></div>';
}

/* what gives light, or has its own */
const LIT = ['lamp', 'campfire', 'light_string', 'fish_tank'];
/** Where something of a home goes (RF-CAS-02): the middle in % of the width, the base in pixels of the art. The rugs stay under everything; what is far stays behind the characters. */
const thingPlace = (id, x, y) => '--x:' + x + ';--y:' + y + ';--hw:' + SPRITE[id].w / 2 + ';z-index:' + { rug: 1, air: 2, floor: y > 8 ? 34 - y : 60 - y }[ITEM[id].place];
/** The things of a home over its scenery. Out in the dark they lose their colors, like the land. now = the one the kid is moving; it makes them buttons (decor.js). */
function homeThings(items, scene, now) {
  const dim = scene === 'night' || (SCENES[scene].sky && dayPart() === 'night'), edit = now !== undefined;
  return items.map(([id, x, y, flip]) => {
    const cls = 'thing ' + ITEM[id].place + (dim && !LIT.includes(id) ? ' dim' : '') + (flip ? ' flip' : '') + (['balloons', 'kite'].includes(id) ? ' bob' : '') + (id === now ? ' now' : ''), pic = sprite(id, 'var(--ps)');
    return edit ? '<button class="' + cls + '" data-act="decor-pick" data-i="' + id + '" style="' + thingPlace(id, x, y) + '" aria-pressed="' + (id === now) + '" aria-label="' + t('decor.item', { item: t('item.' + id) }) + '">' + pic + '</button>' :
      '<span class="' + cls + '" style="' + thingPlace(id, x, y) + '">' + pic + '</span>';
  }).join('');
}

/* ---------- levels of the pets (RF-NIV) ---------- */
const levelPill = (P, petId) => '<span class="pill lv">' + t('level.short', { n: Engine.levelOf(P, petId) }) + '</span>';
/** The bar of XP and what is missing for the next level. */
function levelBar(P, petId) {
  const { level, into, need } = Engine.petLevel((P.pets[petId] || {}).xp);
  return '<span class="bar xp"><b style="width:' + (need ? Math.round(into / need * 100) : 100) + '%"></b></span><small class="sub">' + (need ? t('level.next', { n: need - into, m: level + 1 }) : t('level.max')) + '</small>';
}
/** What a new level brings: its coins and the toy of the park that opens with it. */
function levelNews(P, up, coins) {
  const toy = PARK_TOYS.find(x => x.level === up && Engine.bestLevel(P) === up);
  return (coins ? '<p class="pf t-m row ctr gcoins">' + icon('coin') + '+' + t('home.coins', { n: coins }) + '</p>' : '') + (toy ? '<p class="b">' + icon('balloon') + ' ' + t('level.toy', { toy: t('toy.' + toy.id) }) + '</p>' : '');
}

/** A new level, over the screen of now (the park). got = what Engine.addXp gave. */
function levelUp(P, petId, got) {
  openModal('<div class="celeb" role="dialog" aria-modal="true" aria-labelledby="celeb-t"><div class="rays" aria-hidden="true"></div><div class="celeb-card">' + CELEBRATIONS.level(P, { pet: petId, xp: got.up, coins: got.coins }).replace('"celeb-next"', '"modal-close"') + '</div></div>', { locked: true, bare: true });
  Sound.play('unlock');
  holdTaps(700); // the last taps were for the toy
}

/** A big option: picture (an icon or ready-made HTML), title and a line of text. attrs = its data-act and data-*; on = chosen or not. */
const choiceCard = (pic, title, text, attrs, on) => '<button class="card choice" ' + attrs + (on == null ? '' : ' aria-pressed="' + on + '"') + '>' + (pic[0] === '<' ? pic : icon(pic)) + '<span class="grow"><b>' + title + '</b>' + text + '</span></button>';
/** A pet on a plate of its own color: album, first pet. */
const petHue = id => PETS.findIndex(p => p.id === id) * 108 % 360;
const petPlate = (id, html) => '<span class="plate" style="--hue:' + petHue(id) + '">' + html + '</span>';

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
    '<button data-act="pin-key" data-k="del" aria-label="' + t('pin.delete') + '">' + icon('left') + '</button>';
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
const NAV = [['home', 'home'], ['play', 'games'], ['shop', 'shop'], ['bag', 'bag'], ['pets', 'paw'], ['trophies', 'trophy']];
function kidShell(active, inner) {
  const nav = NAV.filter(n => n[0] !== 'play' || S.settings.games !== 'off').map(([id, pic]) => '<button data-act="nav" data-s="' + id + '"' + (active === id ? ' aria-current="page"' : '') +
    '>' + icon(pic) + t('nav.' + id) + '</button>').join('');
  return '<div class="shell"><nav class="nav" aria-label="' + esc(APP.name) + '">' + nav + '</nav><div class="main">' + inner + '</div></div>';
}
ACTIONS.nav = d => go(d.s);

/** Lock button for the parents' area, with the number of pending approvals (RF-APR-05). */
function lockButton() {
  const n = Engine.pending(S).length;
  return '<button class="ibtn tx" data-act="parents" title="' + t('players.parents') + '" aria-label="' + t('players.parents') + (n ? ' · ' + t('players.pending', { n }) : '') + '">' +
    icon('lock') + t('device.parentsBtn') + (n ? '<span class="badge-n">' + n + '</span>' : '') + '</button>';
}

/* ---------- task pictures (RF-TAR-08): pixel art from assets/tasks.webp; an emoji the sheet lacks stays an emoji ---------- */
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
  const colors = ['#FFC53D', '#5AD1C0', '#FF7FA8', '#8BDD62', '#6BC4F5'];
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
/** The companion in the house jumps with a heart; the one that missed the kid cheers up for a moment. */
function petCheer(state) {
  const w = $('#petwrap');
  if (!w) return;
  House.play(state || 'happy', 1500);
  w.insertAdjacentHTML('beforeend', '<i class="fxheart">' + sprite('heart_s', 'var(--ps)') + '</i>');
  const h = w.lastElementChild;
  setTimeout(() => h.remove(), 1000);
}
/** Coins that come out of a pet, beside its heart (RF-MOE-02); the counter of the house changes at once. */
function coinUp(pet, n) {
  const r = pet.getBoundingClientRect(), hud = $('#hud-coins');
  floatText({ left: r.left - r.width / 3, width: r.width, top: r.top }, '+' + n + icon('coin_s'));
  if (hud) hud.textContent = formatNumber(currentProfile().coins);
}
ACTIONS['pet-poke'] = () => {
  petCheer();
  Sound.play('pop');
  if (Engine.pokePet(currentProfile())) { save(); coinUp($('#petwrap'), 1); }
};

/* ---------- items: sprite, sticker or background thumbnail ---------- */
function itemIcon(id, scale, cls) {
  const it = ITEM[id];
  if (!it) return '';
  if (it.type === 'background') return '<span class="bgthumb ' + (scale > 5 ? 'lg ' : '') + (cls || '') + '" aria-hidden="true">' + Scenery.html(it.scene, scale > 5 ? 2 : 1, 'still') + '</span>';
  if (it.type === 'decor') { const s = SPRITE[id], room = scale > 5 ? [250, 190] : [96, 66]; scale = 2 * Math.max(1, Math.min(scale - 1, Math.floor(room[0] / s.w), Math.floor(room[1] / s.h))); }
  if (it.type === 'sticker') return '<span class="sticker' + (it.gold ? ' gold' : '') + ' ' + (cls || '') + '" aria-hidden="true">' + (PET[it.art] ? '<i class="sp pet-' + it.art + '" style="--s:' + scale + '"></i>' : sprite(it.art, scale)) + '</span>';
  return sprite(id, scale, cls);
}
const rarityChip = r => '<span class="rar r-' + r + '">' + t('rarity.' + r) + '</span>';

/** Footer of the main screens: who made the app, its page on itch.io and the version. */
function appFooter() {
  return '<footer class="appfoot"><span>' + t('footer.by', { name: esc(APP.author) }) + ' · <a href="' + APP.itch + '" target="_blank" rel="noopener">itch.io</a></span>' +
    '<span>' + t('footer.version', { v: esc(APP.build) }) + ' · <button class="linkbtn" data-act="update-check">' + t('update.check') + '</button></span></footer>';
}
