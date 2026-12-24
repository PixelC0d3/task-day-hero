'use strict';
/* Look editor: ready-made looks, hair style and color, skin, eyes, outfit and colors, shoes.
 * Used by character creation (T5) and by the profile settings (RF-PER-07).
 * ui.lookEdit = { look, tab, part, gender } — the screen that shows the editor re-renders on change. */

const LOOK_TABS = { ready: 'star', hair: 'hair', face: 'face', clothes: 'shirt', shoes: 'shoe' };

const lookFigure = (look, scale) => '<i class="sp ' + Looks.classFor(look) + '" style="--s:' + scale + '" aria-hidden="true"></i>';
/** Whole figures to choose from: ready-made looks, hair styles, outfits. list = [attributes, look, chosen, name]. */
const lookCards = (list, cls) => '<div class="opts ' + cls + '">' + list.map(([attrs, look, on, name]) => '<button class="card opt" ' + attrs + ' aria-pressed="' + on + '" aria-label="' + name + '" title="' + name + '">' + lookFigure(look, 'var(--os,4)') + '</button>').join('') + '</div>';
function lookOptions(look, key, label) {
  return lookCards(LOOK_OPTIONS[key].map(v => ['data-act="look-set" data-k="' + key + '" data-v="' + v + '"', Object.assign({}, look, { [key]: v }), look[key] === v, label(v)]), key);
}
function lookSwatches(look, key, colors, label) {
  return '<div class="swatches">' + Object.entries(colors).map(([id, c]) => '<button class="card swatch" data-act="look-set" data-k="' + key + '" data-v="' + id +
    '" style="--c:' + (Array.isArray(c) ? c[0] : c) + '" aria-pressed="' + (look[key] === id) + '" aria-label="' + label(id) + '" title="' + label(id) + '">' + (look[key] === id ? icon('check_s') : '') + '</button>').join('') + '</div>';
}
const sameLook = (a, b) => Object.keys(b).every(k => a[k] === b[k]);

/** The parts of each tab: [name, options]. */
const LOOK_BODY = {
  ready: (look, edit) => [['', lookCards(AVATARS[edit.gender || 'F'].map((a, i) => ['data-act="look-preset" data-a="' + a + '"', LOOK_PRESETS[a], sameLook(look, LOOK_PRESETS[a]), t('look.preset', { n: i + 1 })]), 'full')]],
  hair: look => [[t('look.style'), lookOptions(look, 'hair', v => t('look.hair.' + v))], [t('look.hairColor'), lookSwatches(look, 'hairColor', LOOK_OPTIONS.hairColor, v => t('hairColor.' + v))]],
  face(look) {
    const tones = Object.keys(LOOK_OPTIONS.skin);
    return [[t('look.skin'), lookSwatches(look, 'skin', LOOK_OPTIONS.skin, v => t('look.skinTone', { n: tones.indexOf(v) + 1 }))], [t('look.eyes'), lookSwatches(look, 'eyes', LOOK_OPTIONS.eyes, v => t('eyeColor.' + v))]];
  },
  clothes(look) {
    const color = v => t('color.' + v), dress = look.outfit === 'dress';
    return [[t('look.outfit'), lookOptions(look, 'outfit', v => t('look.outfit.' + v))], [t(dress ? 'look.top.dress' : 'look.top'), lookSwatches(look, 'top', LOOK_OPTIONS.cloth, color)]]
      .concat(dress ? [] : [[t('look.bottom.' + look.outfit), lookSwatches(look, 'bottom', LOOK_OPTIONS.cloth, color)]]);
  },
  shoes: look => [[t('look.shoes'), lookSwatches(look, 'shoes', LOOK_OPTIONS.shoes, v => t('color.' + v))]],
};
/** The character stays in sight, in its bedroom, while the options change below it. On a short screen the parts of the tab show one at a time (.lparts in start.css). */
function lookEditor(edit) {
  const parts = LOOK_BODY[edit.tab](edit.look, edit), at = Math.min(edit.part || 0, parts.length - 1);
  return '<div class="looked lk-' + edit.tab + (parts.length > 2 ? ' p3' : '') + '"><div class="look-top">' + Scenery.html('bedroom') + avatarFigure({ name: 'look', look: edit.look }, 'var(--ps)') +
    '<button class="btn sm gold" data-act="look-random" aria-label="' + t('look.random') + '">' + icon('dice') + t('look.random') + '</button></div><div><div class="seg tabs" role="tablist">' +
    Object.keys(LOOK_TABS).map(id => '<button role="tab" data-act="look-tab" data-tab="' + id + '" aria-selected="' + (edit.tab === id) + '">' + icon(LOOK_TABS[id]) + t(id === 'ready' ? 'look.presets' : 'look.tab.' + id) + '</button>').join('') +
    '</div>' + (parts.length > 1 ? '<div class="seg lparts" role="tablist">' + parts.map(([title], i) => '<button role="tab" data-act="look-part" data-i="' + i + '" aria-selected="' + (i === at) + '">' + title + '</button>').join('') + '</div>' : '') +
    parts.map(([title, body], i) => '<div class="lpart' + (i === at ? ' on' : '') + '">' + (title ? '<h3 class="lbl">' + title + '</h3>' : '') + body + '</div>').join('') + '</div></div>';
}

ACTIONS['look-tab'] = d => { ui.lookEdit.tab = d.tab; ui.lookEdit.part = 0; render(); };
ACTIONS['look-part'] = d => { ui.lookEdit.part = +d.i; render(); };
ACTIONS['look-set'] = d => { ui.lookEdit.look[d.k] = d.v; lookChanged(); };
ACTIONS['look-preset'] = d => { ui.lookEdit.look = Object.assign({}, LOOK_PRESETS[d.a]); ui.lookEdit.avatar = d.a; lookChanged(); };
ACTIONS['look-random'] = () => {
  const L = LOOK_OPTIONS;
  const look = { hair: pick(L.hair), hairColor: pick(Object.keys(L.hairColor)), skin: pick(Object.keys(L.skin)), eyes: pick(Object.keys(L.eyes)),
    outfit: pick(L.outfit), top: pick(Object.keys(L.cloth)), bottom: pick(Object.keys(L.cloth)), shoes: pick(Object.keys(L.shoes)) };
  ui.lookEdit.look = look;
  lookChanged();
};
function lookChanged() { if (ui.lookEdit.onChange) ui.lookEdit.onChange(ui.lookEdit); render(); }
