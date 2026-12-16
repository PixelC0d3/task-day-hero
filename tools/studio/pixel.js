'use strict';
/* Pixel Studio: image functions with no DOM (tested in tests/pixel.test.mjs).
 * An image is { w, h, data } with data an RGBA Uint8ClampedArray, like ImageData. */

const Pixel = {
  create(w, h) { return { w, h, data: new Uint8ClampedArray(w * h * 4) }; },
  clone(img) { return { w: img.w, h: img.h, data: new Uint8ClampedArray(img.data) }; },
  get(img, x, y) { const i = (y * img.w + x) * 4; return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]]; },
  set(img, x, y, c) {
    if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
    const i = (y * img.w + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = c[3];
  },
  same(a, b) { return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]; },
  hex(c) { return '#' + [c[0], c[1], c[2]].map(v => v.toString(16).padStart(2, '0')).join(''); },
  fromHex(s, a = 255) { const n = parseInt(s.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a]; },

  /** Area average, weighted by alpha, so transparent pixels do not darken the edges. */
  downscale(src, w, h) {
    const out = Pixel.create(w, h);
    for (let ty = 0; ty < h; ty++) {
      const y0 = Math.floor(ty * src.h / h), y1 = Math.max(y0 + 1, Math.floor((ty + 1) * src.h / h));
      for (let tx = 0; tx < w; tx++) {
        const x0 = Math.floor(tx * src.w / w), x1 = Math.max(x0 + 1, Math.floor((tx + 1) * src.w / w));
        let r = 0, g = 0, b = 0, a = 0, n = 0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const i = (y * src.w + x) * 4, al = src.data[i + 3];
          r += src.data[i] * al; g += src.data[i + 1] * al; b += src.data[i + 2] * al; a += al; n++;
        }
        const o = (ty * w + tx) * 4;
        if (a > 0) { out.data[o] = r / a; out.data[o + 1] = g / a; out.data[o + 2] = b / a; }
        out.data[o + 3] = a / n;
      }
    }
    return out;
  },
  /** Pixel art has no half-transparent pixels: below the threshold it is gone, above it is solid. */
  hardAlpha(img, threshold = 128) {
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] >= threshold ? 255 : 0;
    return img;
  },
  /** Makes transparent the background that touches the border: colors close (tolerance 0-255) to the corners'. */
  removeBackground(img, tolerance = 40) {
    const { w, h, data } = img;
    const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map(([x, y]) => Pixel.get(img, x, y)).filter(c => c[3] > 0);
    if (!corners.length) return img; // the border is already transparent
    const near = i => data[i + 3] > 0 && corners.some(c => Math.abs(data[i] - c[0]) <= tolerance && Math.abs(data[i + 1] - c[1]) <= tolerance && Math.abs(data[i + 2] - c[2]) <= tolerance);
    const seen = new Uint8Array(w * h);
    const stack = [];
    for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
    while (stack.length) {
      const p = stack.pop();
      if (seen[p] || !near(p * 4)) continue;
      seen[p] = 1;
      data[p * 4 + 3] = 0;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) stack.push(p - 1);
      if (x < w - 1) stack.push(p + 1);
      if (y > 0) stack.push(p - w);
      if (y < h - 1) stack.push(p + w);
    }
    return img;
  },
  /** saturation and contrast: 1 changes nothing. */
  adjust(img, { saturation = 1, contrast = 1 } = {}) {
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      for (let k = 0; k < 3; k++) d[i + k] = ((l + (d[i + k] - l) * saturation) - 128) * contrast + 128;
    }
    return img;
  },
  /** Distance close to how the eye sees it (green weighs more). */
  dist(a, b) { const r = a[0] - b[0], g = a[1] - b[1], bl = a[2] - b[2]; return 2 * r * r + 4 * g * g + 3 * bl * bl; },
  nearest(c, palette) {
    let best = palette[0], bd = Infinity;
    for (const p of palette) { const d = Pixel.dist(c, p); if (d < bd) { bd = d; best = p; } }
    return best;
  },
  /** Colors of the opaque pixels, most used first: [[r, g, b, 255, count], ...]. Takes one image or a list. */
  colors(imgs) {
    const count = new Map();
    for (const img of [].concat(imgs)) {
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; count.set(k, (count.get(k) || 0) + 1); }
    }
    return [...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => [(k >> 16) & 255, (k >> 8) & 255, k & 255, 255, n]);
  },
  /** Reduces to at most k colors (k-means over the distinct colors, same result every time). Returns the palette. */
  quantize(img, k) {
    const cols = Pixel.colors(img);
    if (cols.length <= k) return cols.map(c => c.slice(0, 4));
    let seed = 1;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    // k-means++: the next center is far from the ones already chosen
    const centers = [cols[0].slice(0, 3)];
    while (centers.length < k) {
      const ds = cols.map(c => Math.min(...centers.map(m => Pixel.dist(c, m))) * c[4]);
      let r = rand() * ds.reduce((s, x) => s + x, 0), i = 0;
      while (i < ds.length - 1 && (r -= ds[i]) > 0) i++;
      centers.push(cols[i].slice(0, 3));
    }
    for (let it = 0; it < 16; it++) {
      const sum = centers.map(() => [0, 0, 0, 0]);
      for (const c of cols) {
        let bi = 0, bd = Infinity;
        centers.forEach((m, j) => { const d = Pixel.dist(c, m); if (d < bd) { bd = d; bi = j; } });
        const s = sum[bi]; s[0] += c[0] * c[4]; s[1] += c[1] * c[4]; s[2] += c[2] * c[4]; s[3] += c[4];
      }
      let moved = false;
      sum.forEach((s, j) => {
        if (!s[3]) return;
        const m = [Math.round(s[0] / s[3]), Math.round(s[1] / s[3]), Math.round(s[2] / s[3])];
        if (!Pixel.same([...m, 0], [...centers[j], 0])) { centers[j] = m; moved = true; }
      });
      if (!moved) break;
    }
    const palette = centers.map(m => [m[0], m[1], m[2], 255]);
    Pixel.mapToPalette(img, palette);
    return Pixel.colors(img).map(c => c.slice(0, 4));
  },
  mapToPalette(img, palette) {
    const d = img.data, memo = new Map();
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      let p = memo.get(k);
      if (!p) { p = Pixel.nearest([d[i], d[i + 1], d[i + 2]], palette); memo.set(k, p); }
      d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2];
    }
    return img;
  },
  /** A 1-pixel line around the drawing, in the transparent pixels next to it (sides only, like the app's art). */
  outline(img, color) {
    const src = Pixel.clone(img);
    const solid = (x, y) => x >= 0 && y >= 0 && x < img.w && y < img.h && src.data[(y * img.w + x) * 4 + 3] > 0;
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) Pixel.set(img, x, y, color);
    }
    return img;
  },
  /** Smallest box with every non-transparent pixel of all the images, or null when they are empty. */
  bounds(imgs) {
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (const img of [].concat(imgs)) for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
      if (img.data[(y * img.w + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  },
  crop(img, x, y, w, h) {
    const out = Pixel.create(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const sx = x + i, sy = y + j;
      if (sx >= 0 && sy >= 0 && sx < img.w && sy < img.h) Pixel.set(out, i, j, Pixel.get(img, sx, sy));
    }
    return out;
  },
  /** New canvas size; anchor 'bottom' keeps the drawing standing on the floor, centered (pets), 'topleft' or 'center'. */
  resize(img, w, h, anchor = 'bottom') {
    const dx = anchor === 'topleft' ? 0 : Math.floor((w - img.w) / 2);
    const dy = anchor === 'topleft' ? 0 : anchor === 'center' ? Math.floor((h - img.h) / 2) : h - img.h;
    return Pixel.crop(img, -dx, -dy, w, h);
  },
  /** Moves the whole drawing; what leaves the canvas is lost. */
  shift(img, dx, dy) { return Pixel.crop(img, -dx, -dy, img.w, img.h); },
  /** Paint bucket: the connected area with exactly the same color (4 neighbors). */
  fill(img, x, y, color) {
    const target = Pixel.get(img, x, y);
    if (Pixel.same(target, color)) return img;
    const stack = [[x, y]];
    while (stack.length) {
      const [px, py] = stack.pop();
      if (px < 0 || py < 0 || px >= img.w || py >= img.h || !Pixel.same(Pixel.get(img, px, py), target)) continue;
      Pixel.set(img, px, py, color);
      stack.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
    }
    return img;
  },
  flipX(img) {
    const out = Pixel.create(img.w, img.h);
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) Pixel.set(out, img.w - 1 - x, y, Pixel.get(img, x, y));
    return out;
  },
  /** A sheet cut into frames of fw x fh, row by row. */
  slice(img, fw, fh) {
    const cols = Math.max(1, Math.floor(img.w / fw)), rows = Math.max(1, Math.floor(img.h / fh));
    const frames = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) frames.push(Pixel.crop(img, c * fw, r * fh, fw, fh));
    return { frames, cols, rows };
  },
  /** Frames side by side in one row (the layout of the app's pet sheets). */
  join(frames) {
    const { w, h } = frames[0];
    const out = Pixel.create(w * frames.length, h);
    frames.forEach((f, n) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) Pixel.set(out, n * w + x, y, Pixel.get(f, x, y)); });
    return out;
  },
  /** Image to pixel art: background, size, solid edges, colors, outline. */
  pixelate(src, o) {
    let img = Pixel.clone(src);
    if (o.removeBackground) Pixel.removeBackground(img, o.tolerance);
    if (o.trim) { const b = Pixel.bounds(img); if (b) img = Pixel.crop(img, b.x, b.y, b.w, b.h); }
    const w = Math.max(1, Math.round(o.width));
    const h = Math.max(1, Math.round(o.height || w * img.h / img.w));
    img = Pixel.hardAlpha(Pixel.downscale(img, w, h), o.alpha || 128);
    Pixel.adjust(img, { saturation: o.saturation ?? 1, contrast: o.contrast ?? 1 });
    const palette = o.palette && o.palette.length ? (Pixel.mapToPalette(img, o.palette), o.palette) : Pixel.quantize(img, o.colors || 16);
    if (o.outline) Pixel.outline(img, o.outline);
    return { img, palette };
  },
};
