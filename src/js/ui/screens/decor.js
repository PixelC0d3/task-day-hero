'use strict';
/* T26 · The home of a pet (RF-CAS-01..05): the kid puts, drags, flips and takes away the things, and changes the scenery.
 * ui.params = { id, from }: whose home, and the screen Back returns to. */

const Decor = {
  tab: 'decor',
  now: null, // the thing being moved
  pet: () => { const P = currentProfile(); return P.pets[ui.params.id] ? ui.params.id : P.activePet; },
  /** The bar under the picture: what to do, or the buttons of the thing in hand. */
  bar(home) {
    const now = home.items.some(x => x[0] === Decor.now) && Decor.now;
    return now ? '<b class="grow">' + t('item.' + now) + '<small>' + t('decor.drag') + '</small></b><button class="ibtn tx" data-act="decor-turn">' + icon('refresh') + t('decor.turn') + '</button><button class="ibtn tx" data-act="decor-take">' + icon('bag') + t('decor.take') + '</button>' :
      '<span class="grow b">' + t(home.items.length ? 'decor.drag' : 'decor.tip') + '</span>';
  },
  /** Paints only the things and the bar: a finger may still be on the picture. */
  paint(focus) {
    const home = Engine.homeOf(currentProfile(), Decor.pet());
    $('#things').innerHTML = homeThings(home.items, home.scene, Decor.now);
    $('#decor-bar').innerHTML = Decor.bar(home);
    $('#decor-n').textContent = home.items.length + '/' + HOME_RULES.max;
    $$('#decor-tray [data-act=decor-add]').forEach(el => el.setAttribute('aria-pressed', home.items.some(x => x[0] === el.dataset.i)));
    const el = focus && Decor.now && $('#things [data-i="' + Decor.now + '"]');
    if (el) el.focus({ preventScroll: true });
  },
  /** Puts something in the home, in the place with the fewest things. */
  add(id) {
    const P = currentProfile(), pet = Decor.pet(), list = Engine.homeOf(P, pet).items, kind = ITEM[id].place;
    if (!list.some(x => x[0] === id)) {
      const spots = kind === 'rug' ? [50] : kind === 'air' ? [50, 22, 78, 36, 64] : [14, 86, 30, 70, 6, 94, 42, 58];
      const free = x => list.filter(it => ITEM[it[0]].place === kind).reduce((n, it) => Math.min(n, Math.abs(it[1] - x)), 99);
      // what is small goes in front of the characters
      if (!Engine.placeItem(P, pet, id, spots.reduce((a, b) => (free(a) < 13 && free(b) > free(a) ? b : a)), kind === 'floor' ? (SPRITE[id].h < 20 ? 4 : 16) : null)) return toast(t('decor.full'));
      Sound.play('pop');
    }
    Decor.now = id;
    save();
    return true;
  },
  /** Follows the finger. The thing moves by itself; the home is saved when the finger leaves. */
  grab(e) {
    const el = e.target.closest('.thing'), scene = $('#decor-scene');
    if (!el || e.button > 0) return;
    const id = el.dataset.i, box = scene.getBoundingClientRect(), z = parseFloat(getComputedStyle(scene).getPropertyValue('--ps')) / 2, from = Engine.homeOf(currentProfile(), Decor.pet()).items.find(x => x[0] === id);
    const [lo, hi] = HOME_RULES[ITEM[id].place], sx = e.clientX, sy = e.clientY;
    let to = null;
    if (e.isTrusted) el.setPointerCapture(e.pointerId);
    const move = ev => {
      if (!to && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      to = [Math.round(Math.max(0, Math.min(100, from[1] + (ev.clientX - sx) / box.width * 100))), Math.round(Math.max(lo, Math.min(hi, from[2] - (ev.clientY - sy) / z)))];
      el.style.cssText = thingPlace(id, ...to);
      el.classList.add('now', 'up');
    };
    const end = () => {
      for (const type of ['pointermove', 'pointerup', 'pointercancel']) el.removeEventListener(type, { pointermove: move }[type] || end);
      if (!to) return; // a tap: decor-pick
      Decor.now = id;
      Engine.placeItem(currentProfile(), Decor.pet(), id, ...to);
      Sound.play('pop');
      save();
      Decor.dropped = PetPlay.now(); // the click that comes after it is the end of the drag
      Decor.paint();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  },
  key(e) {
    const el = e.target.closest && e.target.closest('.thing'), step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[e.key];
    if (!el || (!step && !['Delete', 'Backspace'].includes(e.key))) return;
    e.preventDefault();
    const P = currentProfile(), pet = Decor.pet(), id = el.dataset.i, at = Engine.homeOf(P, pet).items.find(x => x[0] === id);
    if (step) { Decor.now = id; Engine.placeItem(P, pet, id, at[1] + step[0], at[2] + step[1]); save(); return Decor.paint(true); }
    Decor.now = id;
    ACTIONS['decor-take']();
  },
};
SCREENS.decor = {
  render() {
    const P = currentProfile();
    if (!P) return '';
    const pet = Decor.pet(), home = Engine.homeOf(P, pet), name = t('pet.' + pet);
    const cell = (act, v, pic, label, on) => '<button class="card cell sale" data-act="' + act + '" data-i="' + v + '" aria-pressed="' + on + '"><span class="pic">' + pic + '</span><b>' + label + '</b></button>';
    const thumb = scene => '<span class="bgthumb" aria-hidden="true">' + Scenery.html(scene, 1, 'still') + '</span>';
    const mine = type => ITEMS.filter(it => it.type === type && Engine.owns(P, it.id));
    const tray = Decor.tab === 'decor' ? mine('decor').map(it => cell('decor-add', it.id, itemIcon(it.id, 4), t('item.' + it.id), home.items.some(x => x[0] === it.id))) :
      [cell('decor-bg', '', thumb(PET[pet].habitat), t('decor.own', { pet: name, _g: petG(pet) }), home.scene === PET[pet].habitat)].concat(PET[pet].habitat === 'house' ? [] : cell('decor-bg', 'house', thumb('house'), t('decor.house'), home.bg === 'house'),
        mine('background').filter(it => it.scene !== PET[pet].habitat).map(it => cell('decor-bg', it.id, thumb(it.scene), t('item.' + it.id), home.bg === it.id)));
    return kidShell(ui.params.from === 'pet' ? 'pets' : 'home', '<div class="page wide petpage decor"><div><div class="topbar"><button class="ibtn" data-act="decor-done" data-back aria-label="' + t('common.back') + '">' + icon('back') + '</button>' +
      '<h1 class="pf t-m grow">' + t('decor.title', { pet: name, _g: petG(pet) }) + '</h1><span class="chip" id="decor-n">' + home.items.length + '/' + HOME_RULES.max + '</span></div>' +
      '<div class="scene framed" id="decor-scene">' + Scenery.html(home.scene) + '<div id="things">' + homeThings(home.items, home.scene, Decor.now) + '</div><div class="actors">' + avatarFigure(P, 'var(--ps)') + petFigure(pet, pet === P.activePet && Engine.petWear(P), 'var(--ps)') + '</div></div>' +
      '<div class="card row" id="decor-bar" aria-live="polite">' + Decor.bar(home) + '</div></div><div>' + tabRow('decor-tab', [['decor', () => icon('brush')], ['background', () => icon('image')]], Decor.tab, 'decor.tab.') +
      '<div class="bag-grid" id="decor-tray">' + tray.join('') + shopLink('cell', 'background') + '</div><button class="btn gold mt" data-act="decor-done">' + t('decor.done') + '</button></div></div>');
  },
  after() {
    const scene = $('#decor-scene');
    if (!scene) return;
    scene.addEventListener('pointerdown', Decor.grab);
    scene.addEventListener('keydown', Decor.key);
  },
};
/** d.i: something to put there at once (from the backpack or the shop). */
ACTIONS['decor-open'] = d => {
  Decor.now = null;
  Decor.tab = 'decor';
  go('decor', { id: d.pet, from: d.s || 'home' });
};
ACTIONS['decor-put'] = d => {
  const from = ui.screen;
  closeModal();
  ACTIONS['decor-open']({ pet: currentProfile().activePet, s: from });
  if (Decor.add(d.i)) render();
};
ACTIONS['decor-done'] = () => { const { id, from } = ui.params; Decor.now = null; go(SCREENS[from] ? from : 'home', { id }); };
ACTIONS['decor-tab'] = d => { Decor.tab = d.t; render(); };
ACTIONS['decor-add'] = d => { if (Decor.add(d.i)) Decor.paint(); if ($('#decor-scene').getBoundingClientRect().top < 0) window.scrollTo(0, 0); };
ACTIONS['decor-pick'] = d => { if (PetPlay.now() - (Decor.dropped || -999) < 400) return; Decor.now = Decor.now === d.i ? null : d.i; Decor.paint(true); };
ACTIONS['decor-turn'] = () => {
  const P = currentProfile(), pet = Decor.pet(), at = Engine.homeOf(P, pet).items.find(x => x[0] === Decor.now);
  if (at) Engine.placeItem(P, pet, Decor.now, at[1], at[2], !at[3]);
  save();
  Decor.paint();
};
ACTIONS['decor-take'] = () => { Engine.takeItem(currentProfile(), Decor.pet(), Decor.now); Decor.now = null; Sound.play('tap'); save(); Decor.paint(); };
ACTIONS['decor-bg'] = d => { if (Engine.setHome(currentProfile(), Decor.pet(), d.i || null)) { Sound.play('pop'); commit(); } };
