'use strict';
/* Look editor: hair style and color, skin, eyes, outfit and colors, shoes.
 * Used by character creation (T5) and by the profile settings (RF-PER-07).
 * ui.lookEdit = { look, tab, gender } — the screen that shows the editor re-renders on change. */

const LOOK_TABS = [['hair', '💇'], ['face', '🙂'], ['clothes', '👕'], ['shoes', '👟']];

function lookVariant(look, key, value) { const o = Object.assign({}, look); o[key] = value; return o; }
function lookSprite(look, scale) {
  const cls = Looks.classFor(look);
  return '<i class="sp ' + cls + '" style="--s:' + scale + '" aria-hidden="true"></i>';
}
function lookOptions(look, key, values, label) {
  return '<div class="opt-grid">' + values.map(v => '<button class="opt" data-act="look-set" data-k="' + key + '" data-v="' + v + '" aria-pressed="' + (look[key] === v) +
    '" aria-label="' + label(v) + '" title="' + label(v) + '">' + lookSprite(lookVariant(look, key, v), 3) + '</button>').join('') + '</div>';
}
function lookSwatches(look, key, colors, label) {
  return '<div class="swatches">' + Object.entries(colors).map(([id, c]) => '<button class="swatch" data-act="look-set" data-k="' + key + '" data-v="' + id +
    '" style="--c:' + (Array.isArray(c) ? c[0] : c) + '" aria-pressed="' + (look[key] === id) + '" aria-label="' + label(id) + '" title="' + label(id) + '"></button>').join('') + '</div>';
}
function lookSection(title, body) { return '<h3 class="lbl">' + title + '</h3>' + body; }

function lookEditor(edit) {
  const look = edit.look;
  const presets = AVATARS[edit.gender || 'F'].map(a => '<button class="opt" data-act="look-preset" data-a="' + a + '" aria-label="' + t('look.preset', { n: AVATARS[edit.gender || 'F'].indexOf(a) + 1 }) +
    '">' + lookSprite(LOOK_PRESETS[a], 3) + '</button>').join('');
  const tabs = '<div class="tabs" role="tablist">' + LOOK_TABS.map(([id, icon]) => '<button role="tab" data-act="look-tab" data-tab="' + id + '" aria-selected="' + (edit.tab === id) +
    '"><span aria-hidden="true">' + icon + '</span>' + t('look.tab.' + id) + '</button>').join('') + '</div>';
  let body = '';
  if (edit.tab === 'hair') {
    body = lookSection(t('look.style'), lookOptions(look, 'hair', LOOK_OPTIONS.hair, v => t('look.hair.' + v))) +
      lookSection(t('look.hairColor'), lookSwatches(look, 'hairColor', LOOK_OPTIONS.hairColor, v => t('hairColor.' + v)));
  } else if (edit.tab === 'face') {
    const tones = Object.keys(LOOK_OPTIONS.skin);
    body = lookSection(t('look.skin'), lookSwatches(look, 'skin', LOOK_OPTIONS.skin, v => t('look.skinTone', { n: tones.indexOf(v) + 1 }))) +
      lookSection(t('look.eyes'), lookSwatches(look, 'eyes', LOOK_OPTIONS.eyes, v => t('eyeColor.' + v)));
  } else if (edit.tab === 'clothes') {
    body = lookSection(t('look.outfit'), lookOptions(look, 'outfit', LOOK_OPTIONS.outfit, v => t('look.outfit.' + v))) +
      lookSection(t(look.outfit === 'dress' ? 'look.top.dress' : 'look.top'), lookSwatches(look, 'top', LOOK_OPTIONS.cloth, v => t('color.' + v))) +
      (look.outfit === 'dress' ? '' : lookSection(t('look.bottom.' + look.outfit), lookSwatches(look, 'bottom', LOOK_OPTIONS.cloth, v => t('color.' + v))));
  } else {
    body = lookSection(t('look.shoes'), lookSwatches(look, 'shoes', LOOK_OPTIONS.shoes, v => t('color.' + v)));
  }
  return '<div class="looked"><div class="look-preview"><div class="lookbig">' + lookSprite(look, 'var(--ls)') + '</div>' +
    '<button class="btn sm gold" data-act="look-random">🎲 ' + t('look.random') + '</button></div>' +
    '<div class="look-panel"><h3 class="lbl">' + t('look.presets') + '</h3><div class="opt-grid">' + presets + '</div>' + tabs + '<div class="look-body">' + body + '</div></div></div>';
}

ACTIONS['look-tab'] = d => { ui.lookEdit.tab = d.tab; render(); };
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
