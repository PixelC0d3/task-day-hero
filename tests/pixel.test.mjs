// Pixel Studio (tools/studio/pixel.js): the image functions, without the browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { read } from '../tools/files.mjs';

const ctx = vm.createContext({});
vm.runInContext(read('tools/studio/pixel.js'), ctx, { filename: 'tools/studio/pixel.js' });
const Pixel = vm.runInContext('Pixel', ctx);
const RED = [255, 0, 0, 255], BLUE = [0, 0, 255, 255], WHITE = [255, 255, 255, 255], CLEAR = [0, 0, 0, 0];
const paint = (w, h, at) => { const img = Pixel.create(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) Pixel.set(img, x, y, at(x, y)); return img; };
const px = (img, x, y) => [...Pixel.get(img, x, y)];

test('downscale averages each block and keeps transparent blocks transparent', () => {
  const src = paint(4, 2, x => (x < 2 ? RED : CLEAR));
  const out = Pixel.downscale(src, 2, 1);
  assert.deepEqual(px(out, 0, 0), RED);
  assert.equal(Pixel.get(out, 1, 0)[3], 0);
  // half transparent block: the color is not darkened by the empty pixels, and hardAlpha decides
  const half = Pixel.downscale(paint(2, 1, x => (x ? RED : CLEAR)), 1, 1);
  assert.deepEqual(px(half, 0, 0).slice(0, 3), [255, 0, 0]);
  assert.equal(half.data[3], 128, 'half covered: 127.5 rounds to 128');
  assert.equal(Pixel.hardAlpha(Pixel.clone(half), 200).data[3], 0, 'below the threshold it is gone');
  assert.equal(Pixel.hardAlpha(half, 128).data[3], 255, 'at the threshold it is solid');
});

test('removeBackground clears the border color, not the same color inside a closed shape', () => {
  // white background, blue ring, white inside the ring
  const img = paint(5, 5, (x, y) => (x === 0 || y === 0 || x === 4 || y === 4 ? WHITE : (x === 2 && y === 2 ? WHITE : BLUE)));
  Pixel.removeBackground(img, 10);
  assert.equal(Pixel.get(img, 0, 0)[3], 0);
  assert.equal(Pixel.get(img, 4, 2)[3], 0);
  assert.deepEqual(px(img, 1, 1), BLUE);
  assert.deepEqual(px(img, 2, 2), WHITE, 'enclosed white stays');
});

test('quantize leaves at most k colors and is the same every time', () => {
  const img = paint(16, 1, x => [x * 16, 255 - x * 16, 100, 255]);
  const a = Pixel.clone(img), b = Pixel.clone(img);
  const pa = Pixel.quantize(a, 4), pb = Pixel.quantize(b, 4);
  assert.ok(pa.length <= 4);
  assert.equal(Pixel.colors(a).length, pa.length);
  assert.deepEqual([...a.data], [...b.data]);
  assert.deepEqual(pa, pb);
  // fewer colors than k: nothing changes
  const two = paint(2, 1, x => (x ? RED : BLUE));
  assert.equal(Pixel.quantize(two, 8).length, 2);
});

test('outline goes around the drawing, only on transparent sides', () => {
  const img = paint(3, 3, (x, y) => (x === 1 && y === 1 ? RED : CLEAR));
  Pixel.outline(img, BLUE);
  assert.deepEqual(px(img, 1, 0), BLUE);
  assert.deepEqual(px(img, 0, 1), BLUE);
  assert.equal(Pixel.get(img, 0, 0)[3], 0, 'corners stay empty');
  assert.deepEqual(px(img, 1, 1), RED);
});

test('fill paints the connected area of the same color only', () => {
  const img = paint(3, 1, x => (x === 1 ? BLUE : RED));
  Pixel.fill(img, 0, 0, WHITE);
  assert.deepEqual(px(img, 0, 0), WHITE);
  assert.deepEqual(px(img, 2, 0), RED, 'the blue pixel walls it off');
});

test('slice and join give back the same sheet; resize keeps the drawing on the floor', () => {
  const sheet = paint(6, 2, x => [x * 40, 0, 0, 255]);
  const { frames, cols, rows } = Pixel.slice(sheet, 2, 2);
  assert.equal(frames.length, 3); assert.equal(cols, 3); assert.equal(rows, 1);
  assert.deepEqual([...Pixel.join(frames).data], [...sheet.data]);
  const big = Pixel.resize(paint(2, 2, () => RED), 4, 4, 'bottom');
  assert.deepEqual(px(big, 1, 3), RED);
  assert.equal(Pixel.get(big, 1, 0)[3], 0);
  assert.deepEqual({ ...Pixel.bounds(big) }, { x: 1, y: 2, w: 2, h: 2 }); // spread: the object comes from the vm realm
});

test('pixelate: a big photo-like image becomes a small sprite with few colors and solid pixels', () => {
  // 64x64: white background, a red circle with a blue stripe
  const src = paint(64, 64, (x, y) => ((x - 32) ** 2 + (y - 32) ** 2 < 400 ? (y > 30 && y < 34 ? BLUE : [230 + (x % 3), 10, 10, 255]) : WHITE));
  const { img, palette } = Pixel.pixelate(src, { width: 16, colors: 3, removeBackground: true, tolerance: 20, trim: true, outline: [0, 0, 0, 255] });
  assert.ok(img.w <= 16 + 0 && img.h <= 16);
  assert.ok(palette.length <= 3);
  for (let i = 3; i < img.data.length; i += 4) assert.ok(img.data[i] === 0 || img.data[i] === 255, 'no half-transparent pixel');
  assert.equal(Pixel.get(img, 0, 0)[3], 0, 'the background is gone');
});
