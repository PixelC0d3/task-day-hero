'use strict';
/* Pixel art (RNF-12): one sheet for items, icons, boxes and scenery, one strip of frames per pet. The tables come
 * from tools/sprites.py; here they become CSS classes (.sp-<name>, .pet-<id>) and pictures for the canvases.
 * The art has density 2: with --s 4, one pixel of it is 2 px of the screen, always a whole number. */
const SPRITE = {};
const Pixels = {
  images: {},
  /** Reads the tables, writes the CSS and loads the pictures the canvases draw. */
  load() {
    let css = '.sp{background-image:url(' + SPRITE_SHEET.url + ');background-size:calc(' + SPRITE_SHEET.w + '*var(--z)) calc(' + SPRITE_SHEET.h + '*var(--z))}';
    for (const row of SPRITE_SHEET.at.split(';')) {
      const [name, ...n] = row.split(' '), [w, h, u, v, ax, ay, d] = n.map(Number);
      SPRITE[name] = { w, h, u, v, ax: ax || 0, ay: ay || 0 };
      css += '.sp-' + name + '{--w:' + w + ';--h:' + h + ';--u:' + u + ';--v:' + v + (n.length > 4 ? ';--ax:' + ax + ';--ay:' + ay : '') + (d ? ';--d:' + d : '') + '}';
    }
    for (const [id, a] of Object.entries(PET_ANIMS)) {
      css += '.pet-' + id + '{--w:' + a.w + ';--h:' + a.h + (a.d ? ';--d:' + a.d : '') + ';background-image:url(' + a.url + ');background-size:calc(' + a.w + '*var(--z)) calc(' + a.h * a.n + '*var(--z))}';
    }
    document.head.appendChild(document.createElement('style')).textContent = css;
    return this.image(SPRITE_SHEET.url).ready;
  },
  /** A picture, loaded once. .ready resolves even when it fails. */
  image(url) {
    if (!this.images[url]) {
      const img = this.images[url] = new Image();
      img.ready = new Promise(resolve => { img.onload = img.onerror = resolve; });
      img.src = url;
    }
    return this.images[url];
  },
  /** Draws a sprite with its top left at (x, y), in pixels of the canvas; k = whole-number zoom. */
  draw(ctx, name, x, y, k, flip) {
    const s = SPRITE[name], img = this.image(SPRITE_SHEET.url);
    if (!s || !img.naturalWidth) return;
    this.blit(ctx, img, s.u, s.v, s.w, s.h, x, y, k || 1, flip);
  },
  blit(ctx, img, u, v, w, h, x, y, k, flip) {
    ctx.imageSmoothingEnabled = false;
    if (!flip) return ctx.drawImage(img, u, v, w, h, Math.round(x), Math.round(y), w * k, h * k);
    ctx.save();
    ctx.translate(Math.round(x) + w * k, Math.round(y));
    ctx.scale(-1, 1);
    ctx.drawImage(img, u, v, w, h, 0, 0, w * k, h * k);
    ctx.restore();
  },
};

/** A sprite in the middle of the HTML. scale: 4 = 2 px per pixel of the art. */
function sprite(name, scale, cls) {
  return '<i class="sp sp-' + name + (cls ? ' ' + cls : '') + '"' + (scale ? ' style="--s:' + scale + '"' : '') + ' aria-hidden="true"></i>';
}
/** Interface icon: 16 px of art (32 on the screen); names ending in _s are small, for the middle of a text. */
const icon = (name, cls) => sprite(name, 0, 'ic' + (cls ? ' ' + cls : ''));
