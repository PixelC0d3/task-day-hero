'use strict';
/* Character composer (RF-PER-07): stacks the parts of tools/kid.py (back hair, body, head, face, front hair) in the 4
 * frames of the character, swaps the key colors for the chosen ones and registers the column as a CSS class (.lk-...).
 * The parts come inside the script (LOOK_PARTS.url), so their pixels can be read even with the page opened from disk. */

/* rest, breathe, blink, cheer: [arms, face, height of the head] */
const LOOK_FRAMES = [['down', 'open', 0], ['down', 'open', 1], ['down', 'closed', 0], ['up', 'happy', -1]];

const Looks = {
  ready: false,
  classes: new Set(),
  sheet: null,
  parts: null,
  load() {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        this.parts = img;
        this.sheet = document.head.appendChild(document.createElement('style')).sheet;
        this.ready = true;
        resolve();
      };
      img.onerror = resolve;
      img.src = LOOK_PARTS.url;
    });
  },
  /** CSS class for a look, composing it the first time. */
  classFor(look) {
    if (!this.ready || !look) return '';
    const cls = 'lk-' + ['hair', 'hairColor', 'skin', 'eyes', 'outfit', 'top', 'bottom', 'shoes'].map(k => look[k]).join('-');
    if (!this.classes.has(cls)) {
      this.sheet.insertRule('.' + cls + '{background-image:url(' + this.compose(look).toDataURL() + ')}', this.sheet.cssRules.length);
      this.classes.add(cls);
    }
    return cls;
  },
  /** Key color -> chosen color. Each choice of content.js gives 5 tones: shine, light, main, shade and line. */
  palette(look) {
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return x.map((v, i) => Math.round(v + (y[i] - v) * k)); };
    const white = '#FFFFFF', dark = '#1C1030', L = LOOK_OPTIONS, K = LOOK_PARTS.keys, map = {};
    const hair = L.hairColor[look.hairColor], skin = L.skin[look.skin], shoes = L.shoes[look.shoes];
    const cloth = c => [mix(c[0], white, .45), mix(c[0], white, .2), rgb(c[0]), rgb(c[1]), mix(c[1], dark, .45)];
    const put = (key, tones) => K[key].forEach((k, i) => { map[parseInt(k, 16)] = tones[i]; });
    put('hair', [mix(hair[1], white, .3), rgb(hair[1]), rgb(hair[0]), mix(hair[0], dark, .32), mix(hair[0], dark, .6)]);
    put('skin', [mix(skin[0], white, .45), mix(skin[0], white, .18), rgb(skin[0]), rgb(skin[1]), mix(skin[1], '#4A1420', .5)]);
    put('top', cloth(L.cloth[look.top]));
    put('bottom', cloth(L.cloth[look.bottom]));
    put('shoes', [mix(shoes, white, .3), rgb(shoes), mix(shoes, dark, .35)]);
    put('eyes', [rgb(L.eyes[look.eyes])]);
    put('blush', [rgb(skin[2])]);
    return map;
  },
  /** The column of 4 frames, as a canvas (the games draw from it). */
  compose(look) {
    const { w, h, cols, cells } = LOOK_PARTS, c = document.createElement('canvas');
    c.width = w; c.height = h * LOOK_FRAMES.length;
    const ctx = c.getContext('2d');
    LOOK_FRAMES.forEach(([arms, face, dy], f) => {
      for (const name of ['back_' + look.hair, 'body_' + look.outfit + '_' + arms, 'head', 'face_' + face, 'hair_' + look.hair]) {
        const i = cells.indexOf(name), y = name[0] === 'b' && name[1] === 'o' ? 0 : dy, cut = Math.max(0, y);
        if (i >= 0) ctx.drawImage(this.parts, i % cols * w, Math.floor(i / cols) * h, w, h - cut, 0, f * h + y, w, h - cut);
      }
    });
    const img = ctx.getImageData(0, 0, w, c.height), d = img.data, map = this.palette(look);
    for (let i = 0; i < d.length; i += 4) {
      const to = d[i + 3] && map[d[i] << 16 | d[i + 1] << 8 | d[i + 2]];
      if (to) { d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2]; }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  },
};
