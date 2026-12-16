'use strict';
/* Character composer: draws the outfit layer and the hair layer on a 20x22 canvas, swaps the
 * key colors for the chosen ones and registers the result as a CSS class (.lk-...).
 * If the canvas cannot be read (e.g. opening index.html straight from disk), the app falls back
 * to the 6 ready-made sprites in assets/sprites/characters/. */

const LOOK_PARTS = {
  hair_pigtails: 'assets/sprites/characters/parts/hair_pigtails.png',
  hair_long: 'assets/sprites/characters/parts/hair_long.png',
  hair_puffs: 'assets/sprites/characters/parts/hair_puffs.png',
  hair_short: 'assets/sprites/characters/parts/hair_short.png',
  hair_curly: 'assets/sprites/characters/parts/hair_curly.png',
  hair_cap: 'assets/sprites/characters/parts/hair_cap.png',
  body_dress: 'assets/sprites/characters/parts/body_dress.png',
  body_skirt: 'assets/sprites/characters/parts/body_skirt.png',
  body_pants: 'assets/sprites/characters/parts/body_pants.png',
};
/* Key colors painted in the parts (see the README in the parts folder). */
const LOOK_KEYS = {
  hair: 'ff0000', hairLight: 'ff7f7f', skin: '00ff00', skinShade: '008000', blush: '7fff7f', eyes: '0000ff',
  top: 'ffff00', topShade: '808000', bottom: '00ffff', bottomShade: '008080', shoes: 'ff8000',
};

const Looks = {
  images: {},
  ready: false,
  classes: new Set(),
  sheet: null,
  load() {
    const jobs = Object.entries(LOOK_PARTS).map(([name, src]) => new Promise(resolve => {
      const img = new Image();
      img.onload = () => { this.images[name] = img; resolve(); };
      img.onerror = () => resolve();
      img.src = src;
    }));
    return Promise.all(jobs).then(() => { this.ready = this.canvasUsable(); });
  },
  canvasUsable() {
    if (Object.keys(this.images).length !== Object.keys(LOOK_PARTS).length) return false;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      const ctx = c.getContext('2d');
      ctx.drawImage(this.images.body_dress, 0, 0);
      ctx.getImageData(0, 0, 1, 1); // throws on a tainted canvas
      const style = document.createElement('style');
      style.id = 'looks';
      document.head.appendChild(style);
      this.sheet = style.sheet;
      return true;
    } catch (e) { return false; }
  },
  /** CSS class for a look, composing it the first time; null when composing is not possible. */
  classFor(look) {
    if (!this.ready || !look) return null;
    const cls = 'lk-' + ['hair', 'hairColor', 'skin', 'eyes', 'outfit', 'top', 'bottom', 'shoes'].map(k => look[k]).join('-');
    if (!this.classes.has(cls)) {
      this.sheet.insertRule('.' + cls + '{--w:20;--h:22;background-image:url(' + this.compose(look) + ')}', this.sheet.cssRules.length);
      this.classes.add(cls);
    }
    return cls;
  },
  palette(look) {
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const [hairMain, hairLight] = LOOK_OPTIONS.hairColor[look.hairColor];
    const [skin, skinShade, blush] = LOOK_OPTIONS.skin[look.skin];
    const [top, topShade] = LOOK_OPTIONS.cloth[look.top], [bottom, bottomShade] = LOOK_OPTIONS.cloth[look.bottom];
    return {
      [LOOK_KEYS.hair]: rgb(hairMain), [LOOK_KEYS.hairLight]: rgb(hairLight),
      [LOOK_KEYS.skin]: rgb(skin), [LOOK_KEYS.skinShade]: rgb(skinShade), [LOOK_KEYS.blush]: rgb(blush),
      [LOOK_KEYS.eyes]: rgb(LOOK_OPTIONS.eyes[look.eyes]),
      [LOOK_KEYS.top]: rgb(top), [LOOK_KEYS.topShade]: rgb(topShade),
      [LOOK_KEYS.bottom]: rgb(bottom), [LOOK_KEYS.bottomShade]: rgb(bottomShade),
      [LOOK_KEYS.shoes]: rgb(LOOK_OPTIONS.shoes[look.shoes]),
    };
  },
  compose(look) {
    const c = document.createElement('canvas');
    c.width = 20; c.height = 22;
    const ctx = c.getContext('2d');
    ctx.drawImage(this.images['body_' + look.outfit], 0, 0);
    ctx.drawImage(this.images['hair_' + look.hair], 0, 0);
    const img = ctx.getImageData(0, 0, 20, 22);
    const d = img.data, map = this.palette(look);
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const to = map[((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).padStart(6, '0')];
      if (to) { d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2]; }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  },
};
