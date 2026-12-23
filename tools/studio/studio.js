'use strict';
/* Pixel Studio: see, edit and animate the app's pixel art, and turn any image into pixel art.
 * Open it with `npm start` at /tools/studio/: the dev server (tools/serve.mjs) lists and saves the art.
 * Image functions live in pixel.js (tested); this file is the screen. */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const CLEAR = [0, 0, 0, 0];
const ZOOMS = [1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48];
const ACT = {};

const st = {
  doc: null,     // { w, h, frames: [image], states: [{ name, start, count, fps }], path, json, name }
  frame: 0,
  state: -1,     // index in doc.states; -1 = every frame
  tool: 'pencil',
  color: [43, 36, 32, 255],
  zoom: 16,
  grid: true, onion: false, mirror: false,
  playing: true, fps: 6,
  undo: [], redo: [],
  dirty: false,
  version: 0,    // bumps at every change, so the preview redraws
  hover: null,
  library: null,
};

/* ---------- helpers ---------- */
function toast(msg, ms = 3200) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('on'), ms);
}
const loadImage = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
/** An <img> (or canvas) as pixels; with w/h it is resized smoothly first (only to shrink big photos). */
function toPixels(el, w, h) {
  const c = document.createElement('canvas');
  c.width = w || el.naturalWidth || el.width;
  c.height = h || el.naturalHeight || el.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = !!w;
  x.imageSmoothingQuality = 'high';
  x.drawImage(el, 0, 0, c.width, c.height);
  return { w: c.width, h: c.height, data: x.getImageData(0, 0, c.width, c.height).data };
}
const scratch = document.createElement('canvas');
const scratchCx = scratch.getContext('2d');
/** A canvas holding the image at 1:1, to be drawn scaled right away (it is reused). */
function asCanvas(img) {
  scratch.width = img.w;
  scratch.height = img.h;
  scratchCx.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.w, img.h), 0, 0);
  return scratch;
}
function paintScaled(canvas, img, scale) {
  canvas.width = img.w * scale;
  canvas.height = img.h * scale;
  const x = canvas.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.drawImage(asCanvas(img), 0, 0, canvas.width, canvas.height);
}
function pngBlob(img) { return new Promise(ok => { const c = document.createElement('canvas'); paintScaled(c, img, 1); c.toBlob(ok, 'image/png'); }); }
async function pngBase64(img) {
  const buf = new Uint8Array(await (await pngBlob(img)).arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return btoa(bin);
}
function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
const slug = s => String(s).toLowerCase().replace(/\.png$/, '').replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'sprite';
async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studio': '1' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  // an answer without our JSON error means there is no studio server here (e.g. opened from GitHub Pages)
  if (!r.ok) throw Object.assign(new Error(j.error || r.statusText), { server: !!j.error, out: j.out });
  return j;
}
function setDirty(v) { st.dirty = v; $('#dirty').hidden = !v; }

/* ---------- document ---------- */
const d = () => st.doc;
function newDoc(frames, meta = {}) {
  st.doc = { w: frames[0].w, h: frames[0].h, frames, states: meta.states || [], path: meta.path || null, json: meta.json || null, name: meta.name || 'novo.png' };
  const mv = st.doc.json && st.doc.json.moves; // where the accessories go in each frame: it follows the frames
  st.doc.marks = mv ? frames.map((_, i) => Object.fromEntries(Object.entries(mv).filter(([, v]) => v[i]).map(([k, v]) => [k, v[i]]))) : null;
  st.state = st.doc.states.length ? 0 : -1;
  st.frame = st.state >= 0 ? st.doc.states[0].start : 0;
  st.fps = meta.fps || 6;
  st.undo = [];
  st.redo = [];
  setDirty(false);
  fitZoom();
  refresh();
}
const range = () => {
  const doc = d();
  if (st.state >= 0) { const s = doc.states[st.state]; return Array.from({ length: s.count }, (_, i) => s.start + i).filter(i => i < doc.frames.length); }
  return doc.frames.map((_, i) => i);
};
const stateOf = i => d().states.find(s => i >= s.start && i < s.start + s.count) || null;
const currentFps = () => (st.state >= 0 ? d().states[st.state].fps : st.fps);
const snap = () => ({ w: d().w, h: d().h, frames: d().frames.map(Pixel.clone), states: d().states.map(s => ({ ...s })), marks: d().marks && d().marks.slice(), frame: st.frame });
function remember() {
  st.undo.push(snap());
  if (st.undo.length > 80) st.undo.shift();
  st.redo = [];
  setDirty(true);
}
function restore(s) {
  Object.assign(st.doc, { w: s.w, h: s.h, frames: s.frames, states: s.states, marks: s.marks });
  st.frame = Math.min(s.frame, s.frames.length - 1);
  if (st.state >= s.states.length) st.state = -1;
  refresh();
}
ACT.undo = () => { if (!st.undo.length) return; st.redo.push(snap()); restore(st.undo.pop()); setDirty(true); };
ACT.redo = () => { if (!st.redo.length) return; st.undo.push(snap()); restore(st.redo.pop()); setDirty(true); };

/* ---------- drawing the screen ---------- */
const cv = $('#cv');
const cx = cv.getContext('2d');
function checker(z) {
  const cell = Math.max(4, Math.round(z / 2));
  const c = document.createElement('canvas');
  c.width = c.height = cell * 2;
  const x = c.getContext('2d');
  x.fillStyle = '#3a3330'; x.fillRect(0, 0, cell * 2, cell * 2);
  x.fillStyle = '#4a423e'; x.fillRect(0, 0, cell, cell); x.fillRect(cell, cell, cell, cell);
  return cx.createPattern(c, 'repeat');
}
function draw() {
  const doc = d(), z = st.zoom, W = doc.w * z, H = doc.h * z;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cx.imageSmoothingEnabled = false;
  cx.fillStyle = checker(z);
  cx.fillRect(0, 0, W, H);
  const r = range(), pos = r.indexOf(st.frame);
  if (st.onion && r.length > 1) {
    cx.globalAlpha = 0.3;
    cx.drawImage(asCanvas(doc.frames[r[(pos - 1 + r.length) % r.length]]), 0, 0, W, H);
    cx.globalAlpha = 1;
  }
  cx.drawImage(asCanvas(doc.frames[st.frame]), 0, 0, W, H);
  if (st.grid && z >= 6) {
    cx.strokeStyle = 'rgba(0,0,0,.28)';
    cx.lineWidth = 1;
    cx.beginPath();
    for (let x = 1; x < doc.w; x++) { cx.moveTo(x * z + 0.5, 0); cx.lineTo(x * z + 0.5, H); }
    for (let y = 1; y < doc.h; y++) { cx.moveTo(0, y * z + 0.5); cx.lineTo(W, y * z + 0.5); }
    cx.stroke();
  }
  if (st.hover) {
    cx.strokeStyle = 'rgba(255,255,255,.85)';
    cx.strokeRect(st.hover.x * z + 0.5, st.hover.y * z + 0.5, z - 1, z - 1);
  }
  st.version++;
}
function drawFrames() {
  const doc = d(), box = $('#frames'), inRange = new Set(range());
  const scale = Math.max(1, Math.floor(44 / Math.max(doc.w, doc.h)));
  box.replaceChildren(...doc.frames.map((f, i) => {
    const b = document.createElement('button');
    b.className = 'frame' + (i === st.frame ? ' on' : '') + (inRange.has(i) ? '' : ' out');
    b.dataset.frame = i;
    b.title = 'Quadro ' + (i + 1) + (stateOf(i) ? ' (' + stateOf(i).name + ')' : '');
    const c = document.createElement('canvas');
    paintScaled(c, f, scale);
    if (c.height > 52) c.style.height = '52px';
    const n = document.createElement('i');
    n.textContent = i + 1;
    b.append(c, n);
    return b;
  }));
  const on = box.querySelector('.on');
  if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function drawStates() {
  const doc = d(), box = $('#states');
  if (!doc.states.length) { box.replaceChildren(); return; }
  const chip = (label, i) => {
    const b = document.createElement('button');
    b.className = 'chip' + (st.state === i ? ' on' : '');
    b.dataset.state = i;
    b.textContent = label;
    return b;
  };
  box.replaceChildren(chip('Todos · ' + doc.frames.length, -1), ...doc.states.map((s, i) => chip(s.name + ' · ' + s.count, i)));
}
function drawPalette() {
  const cols = Pixel.colors(d().frames).slice(0, 48), cur = Pixel.hex(st.color);
  $('#palette').innerHTML = cols.map(c => {
    const h = Pixel.hex(c);
    return '<button class="swatch' + (h === cur ? ' on' : '') + '" style="background:' + h + '" data-color="' + h + '" title="' + h + ' · ' + c[4] + ' px"></button>';
  }).join('');
}
function drawInfo() {
  const doc = d();
  $('#docname').textContent = doc.path || doc.name;
  $('#size-info').textContent = doc.w + ' × ' + doc.h + ' px · ' + doc.frames.length + ' quadro' + (doc.frames.length > 1 ? 's' : '') + ' · ' + Pixel.colors(doc.frames).length + ' cores';
  $('#rw').value = doc.w;
  $('#rh').value = doc.h;
  $('#zoom').textContent = st.zoom + '×';
  $('#fps').value = currentFps();
  $('#color').value = Pixel.hex(st.color);
  $('#color-hex').textContent = Pixel.hex(st.color);
  $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === st.tool));
  $$('[data-toggle]').forEach(b => b.classList.toggle('on', !!st[b.dataset.toggle]));
  $('#play').textContent = st.playing ? '⏸ Pausar' : '▶ Tocar';
}
function refresh() { draw(); drawFrames(); drawStates(); drawPalette(); drawInfo(); }

/* ---------- animation preview ---------- */
const pv = $('#pv');
let pvKey = '';
function loop(t) {
  requestAnimationFrame(loop);
  if (!st.doc) return;
  const r = range(), fps = currentFps();
  const i = st.playing && r.length > 1 ? r[Math.floor(t / (1000 / fps)) % r.length] : st.frame;
  const key = i + ':' + st.version;
  if (key === pvKey) return;
  pvKey = key;
  const doc = d(), scale = Math.max(1, Math.floor(Math.min(200 / doc.w, 150 / doc.h)));
  paintScaled(pv, doc.frames[i], scale);
  const s = st.state >= 0 ? doc.states[st.state].name : 'todos';
  $('#pv-info').textContent = s + ' · quadro ' + (r.indexOf(i) + 1) + '/' + r.length + ' · ' + fps + ' fps · ' + scale + '×';
}

/* ---------- painting ---------- */
let drag = null;
function pixelAt(e, outside) {
  const r = cv.getBoundingClientRect(), doc = d();
  const x = Math.floor((e.clientX - r.left) / r.width * doc.w), y = Math.floor((e.clientY - r.top) / r.height * doc.h);
  if (!outside && (x < 0 || y < 0 || x >= doc.w || y >= doc.h)) return null;
  return { x, y };
}
function plot(f, x, y, color) {
  Pixel.set(f, x, y, color);
  if (st.mirror) Pixel.set(f, d().w - 1 - x, y, color);
}
function line(f, a, b, color) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - x), dy = -Math.abs(b.y - y), sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    plot(f, x, y, color);
    if (x === b.x && y === b.y) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function pick(p) {
  const c = Pixel.get(d().frames[st.frame], p.x, p.y);
  if (!c[3]) return toast('Pixel transparente: para apagar, use a borracha.');
  st.color = [c[0], c[1], c[2], 255];
  st.tool = 'pencil';
  drawPalette();
  drawInfo();
}
// the events go to the box around the canvas: a quick tap can reach the box before the canvas is hit
const wrap = $('#wrap');
wrap.addEventListener('pointerdown', e => {
  const p = pixelAt(e);
  if (!p) return;
  e.preventDefault();
  wrap.setPointerCapture(e.pointerId);
  const tool = e.altKey ? 'picker' : e.button === 2 ? 'eraser' : st.tool;
  if (tool === 'picker') return pick(p);
  remember();
  const f = d().frames[st.frame];
  if (tool === 'fill') {
    Pixel.fill(f, p.x, p.y, st.color);
    if (st.mirror) Pixel.fill(f, d().w - 1 - p.x, p.y, st.color);
    return refresh();
  }
  if (tool === 'move') { drag = { tool, start: p, base: Pixel.clone(f) }; return; }
  drag = { tool, last: p, color: tool === 'eraser' ? CLEAR : st.color };
  plot(f, p.x, p.y, drag.color);
  draw();
});
wrap.addEventListener('pointermove', e => {
  const p = pixelAt(e, !!drag);
  const inside = p && p.x >= 0 && p.y >= 0 && p.x < d().w && p.y < d().h;
  st.hover = inside ? p : null;
  $('#cursor').textContent = inside ? p.x + ', ' + p.y + ' · ' + (() => { const c = Pixel.get(d().frames[st.frame], p.x, p.y); return c[3] ? Pixel.hex(c) : 'transparente'; })() : '';
  if (drag && p) {
    if (drag.tool === 'move') d().frames[st.frame] = Pixel.shift(drag.base, p.x - drag.start.x, p.y - drag.start.y);
    else { line(d().frames[st.frame], drag.last, p, drag.color); drag.last = p; }
  }
  draw();
});
const endDrag = () => { if (drag) { drag = null; refresh(); } };
wrap.addEventListener('pointerup', endDrag);
wrap.addEventListener('pointercancel', endDrag);
wrap.addEventListener('pointerleave', () => { st.hover = null; $('#cursor').textContent = ''; if (!drag) draw(); });
wrap.addEventListener('contextmenu', e => { if (pixelAt(e)) e.preventDefault(); });
wrap.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoomStep(e.deltaY < 0 ? 1 : -1); }, { passive: false });

/* ---------- zoom ---------- */
function fitZoom() {
  const w = $('#wrap'), doc = d();
  const z = Math.floor(Math.min((w.clientWidth - 48) / doc.w, (w.clientHeight - 48) / doc.h));
  st.zoom = ZOOMS.filter(x => x <= Math.max(1, z)).pop() || 1;
}
function zoomStep(dir) {
  const i = ZOOMS.indexOf(st.zoom);
  st.zoom = ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, (i < 0 ? 8 : i) + dir))];
  draw();
  drawInfo();
}
ACT['zoom-in'] = () => zoomStep(1);
ACT['zoom-out'] = () => zoomStep(-1);
ACT['zoom-fit'] = () => { fitZoom(); draw(); drawInfo(); };

/* ---------- frames and states ---------- */
function selectFrame(i) {
  const doc = d();
  st.frame = Math.max(0, Math.min(doc.frames.length - 1, i));
  if (st.state >= 0 && !range().includes(st.frame)) st.state = doc.states.indexOf(stateOf(st.frame));
  refresh();
}
function insertAfter(i, img) {
  const doc = d(), s0 = stateOf(i);
  doc.frames.splice(i + 1, 0, img);
  if (doc.marks) doc.marks.splice(i + 1, 0, doc.marks[i]);
  for (const s of doc.states) { if (s === s0) s.count++; else if (s.start > i) s.start++; }
  st.frame = i + 1;
}
ACT['frame-add'] = () => { remember(); insertAfter(st.frame, Pixel.create(d().w, d().h)); refresh(); };
ACT['frame-dup'] = () => { remember(); insertAfter(st.frame, Pixel.clone(d().frames[st.frame])); refresh(); };
ACT['frame-del'] = () => {
  const doc = d(), i = st.frame, s0 = stateOf(i);
  if (doc.frames.length === 1) return toast('O desenho precisa de pelo menos um quadro.');
  if (s0 && s0.count === 1) return toast('O estado "' + s0.name + '" precisa de pelo menos um quadro.');
  remember();
  doc.frames.splice(i, 1);
  if (doc.marks) doc.marks.splice(i, 1);
  for (const s of doc.states) { if (s === s0) s.count--; else if (s.start > i) s.start--; }
  st.frame = Math.min(i, doc.frames.length - 1);
  refresh();
};
function moveFrame(dir) {
  const doc = d(), i = st.frame, j = i + dir;
  if (j < 0 || j >= doc.frames.length) return;
  remember();
  [doc.frames[i], doc.frames[j]] = [doc.frames[j], doc.frames[i]];
  if (doc.marks) [doc.marks[i], doc.marks[j]] = [doc.marks[j], doc.marks[i]];
  st.frame = j;
  refresh();
}
ACT['frame-left'] = () => moveFrame(-1);
ACT['frame-right'] = () => moveFrame(1);
ACT.play = () => { st.playing = !st.playing; drawInfo(); };
$('#fps').addEventListener('change', e => {
  const v = Math.max(1, Math.min(30, Number(e.target.value) || 6));
  if (st.state >= 0) { d().states[st.state].fps = v; setDirty(true); } else st.fps = v;
  drawInfo();
});

/* ---------- canvas size ---------- */
/** The accessory points move with the drawing. fn(x, y) in pixels of the sheet. */
function moveMarks(fn, only) {
  const doc = d(), k = (doc.json && doc.json.density) || 1;
  if (!doc.marks) return;
  doc.marks = doc.marks.map((m, i) => (only != null && i !== only ? m : Object.fromEntries(Object.entries(m).map(([slot, [x, y]]) => [slot, fn(x * k, y * k).map(v => v / k)]))));
}
ACT.resize = () => {
  const w = Math.max(1, Math.min(512, Number($('#rw').value) || 0)), h = Math.max(1, Math.min(512, Number($('#rh').value) || 0));
  if (w === d().w && h === d().h) return;
  remember();
  const at = $('#ranchor').value, dx = at === 'topleft' ? 0 : Math.floor((w - d().w) / 2), dy = at === 'topleft' ? 0 : at === 'center' ? Math.floor((h - d().h) / 2) : h - d().h;
  moveMarks((x, y) => [x + dx, y + dy]);
  d().frames = d().frames.map(f => Pixel.resize(f, w, h, at));
  d().w = w;
  d().h = h;
  fitZoom();
  refresh();
};
ACT.trim = () => {
  const b = Pixel.bounds(d().frames);
  if (!b) return toast('Não há nada desenhado.');
  if (b.w === d().w && b.h === d().h) return toast('Não há sobra para cortar.');
  remember();
  moveMarks((x, y) => [x - b.x, y - b.y]);
  d().frames = d().frames.map(f => Pixel.crop(f, b.x, b.y, b.w, b.h));
  d().w = b.w;
  d().h = b.h;
  fitZoom();
  refresh();
};
ACT.flip = () => { remember(); moveMarks((x, y) => [d().w - x, y], st.frame); d().frames[st.frame] = Pixel.flipX(d().frames[st.frame]); refresh(); };
ACT['flip-all'] = () => { remember(); moveMarks((x, y) => [d().w - x, y]); d().frames = d().frames.map(Pixel.flipX); refresh(); };

/* ---------- library (the project's art, through npm start) ---------- */
async function loadLibrary() {
  try {
    const r = await fetch('/__studio/sprites');
    if (!r.ok) throw new Error();
    st.library = await r.json();
  } catch (e) {
    st.library = null;
    $('#lib').innerHTML = '<p class="muted small">A arte do projeto aparece aqui quando o estúdio é aberto pelo <code>npm start</code> ' +
      '(<code>http://localhost:5173/tools/studio/</code>). Daqui dá para abrir uma imagem ou soltar um PNG na tela.</p>';
    return;
  }
  drawLibrary();
}
function drawLibrary() {
  if (!st.library) return;
  const q = $('#lib-filter').value.trim().toLowerCase();
  const groups = new Map();
  for (const it of st.library) {
    if (q && !it.path.toLowerCase().includes(q)) continue;
    const parts = it.path.replace('art/', '').split('/');
    const g = parts.slice(0, -1).join('/') || 'folhas';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(it);
  }
  const v = loadLibrary.v || 0;
  $('#lib').innerHTML = [...groups].map(([g, items]) => '<div class="lib-group"><h3>' + g + (g === 'pets' ? ' (animações)' : '') + '</h3><div class="lib-items">' +
    items.map(it => {
      const name = it.path.split('/').pop().replace(/\.png$/, '');
      const tag = it.sheet ? '<span class="tag">▶ ' + Object.keys(it.sheet.states || {}).length + ' estados</span>' : '';
      return '<button class="lib-item' + (d() && d().path === it.path ? ' on' : '') + '" data-lib="' + it.path + '" title="' + it.path + '"><img src="../../' + it.path + '?v=' + v + '" alt=""><span>' + name + '</span>' + tag + '</button>';
    }).join('') + '</div></div>').join('') || '<p class="muted small">Nada com esse nome.</p>';
}
$('#lib-filter').addEventListener('input', drawLibrary);
async function openFromLibrary(path) {
  const it = st.library && st.library.find(x => x.path === path);
  if (!it) return toast('Não achei ' + path);
  if (st.dirty && !confirm('Descartar o que não foi salvo?')) return;
  let img;
  try { img = toPixels(await loadImage('../../' + it.path + '?v=' + Date.now())); } catch (e) { return toast('Não consegui abrir ' + it.path); }
  const name = it.path.split('/').pop();
  if (it.sheet && Array.isArray(it.sheet.frame)) {
    const [fw, fh] = it.sheet.frame;
    const { frames, cols } = Pixel.slice(img, fw, fh);
    const states = Object.entries(it.sheet.states || {}).map(([n, s]) => ({ name: n, start: (s.row || 0) * cols + (s.start || 0), count: s.frames || 1, fps: s.fps || 6 }));
    newDoc(frames, { path: it.path, json: it.sheet, states, name });
  } else newDoc([img], { path: it.path, name });
  drawLibrary();
}

/* ---------- saving ---------- */
/** The JSON of a pet sheet after the edits: one row, the states where their frames are now. */
function sheetJson() {
  const doc = d(), j = JSON.parse(JSON.stringify(doc.json));
  j.frame = [doc.w, doc.h];
  j.states = {};
  for (const s of doc.states) j.states[s.name] = Object.assign({}, doc.json.states && doc.json.states[s.name], { row: 0, start: s.start, frames: s.count, fps: s.fps });
  if (doc.marks) for (const slot of Object.keys(j.moves)) j.moves[slot] = doc.marks.map(m => m[slot] || doc.json.anchors[slot]);
  return j;
}
const sheetImage = () => (d().frames.length > 1 ? Pixel.join(d().frames) : d().frames[0]);
ACT.download = async () => {
  const doc = d(), base = slug(doc.name);
  download(await pngBlob(sheetImage()), base + '.png');
  if (doc.json) download(new Blob([JSON.stringify(sheetJson(), null, 1) + '\n'], { type: 'application/json' }), base + '.json');
  toast(doc.frames.length > 1 ? 'Baixei a folha com os ' + doc.frames.length + ' quadros lado a lado.' : 'PNG baixado.');
};
ACT.save = async () => {
  const doc = d();
  let path = doc.path;
  if (!path) {
    path = prompt('Onde salvar? Um caminho dentro de art, terminando em .png', 'art/items/' + slug(doc.name) + '.png');
    if (!path) return;
    path = path.trim().replace(/^\/+/, '');
    if (!/^art\/.+\.png$/.test(path)) return toast('O caminho precisa começar com art/ e terminar em .png');
  }
  if (st.library && doc.path !== path && st.library.some(x => x.path === path) && !confirm(path + ' já existe. Trocar pelo desenho aberto?')) return;
  const payload = { png: { path, base64: await pngBase64(sheetImage()) } };
  const json = doc.json && sheetJson();
  if (json) payload.json = { path: path.replace(/\.png$/, '.json'), text: JSON.stringify(json, null, 1) + '\n' };
  try {
    await post('/__studio/save', payload);
  } catch (e) {
    if (e.server) return toast('Não salvei: ' + e.message, 6000);
    await ACT.download();
    return toast('Sem o servidor do projeto (npm start): baixei o arquivo em vez de salvar.', 6000);
  }
  doc.path = path;
  if (json) doc.json = json;
  setDirty(false);
  drawInfo();
  toast('Salvo em ' + path + '. Atualizando os sprites do app…', 8000);
  try {
    const r = await post('/__studio/rebuild', {});
    toast('Salvo em ' + path + ' e sprites do app atualizados. Recarregue o app para ver.\n' + r.out.split('\n').slice(-2).join('\n'), 7000);
  } catch (e) {
    toast('Salvo em ' + path + ', mas o gerador de sprites falhou:\n' + String(e.out || e.message).slice(-400), 10000);
  }
  loadLibrary.v = Date.now();
  await loadLibrary();
};

/* ---------- new, open, drop, paste ---------- */
ACT.new = () => $('#newdoc').showModal();
$('#newdoc').addEventListener('close', () => {
  if ($('#newdoc').returnValue !== 'ok') return;
  if (st.dirty && !confirm('Descartar o que não foi salvo?')) return;
  const w = Math.max(1, Math.min(512, Number($('#n-w').value) || 32)), h = Math.max(1, Math.min(512, Number($('#n-h').value) || 32));
  const n = Math.max(1, Math.min(64, Number($('#n-f').value) || 1));
  newDoc(Array.from({ length: n }, () => Pixel.create(w, h)), { name: 'novo.png' });
});
ACT.open = () => $('#file').click();
$('#file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) openImageFile(f); });
async function openImageFile(file) {
  if (!/^image\//.test(file.type)) return toast('Isso não é uma imagem.');
  const url = URL.createObjectURL(file);
  try { openConvert(await loadImage(url), file.name || 'imagem.png'); } catch (e) { toast('Não consegui abrir essa imagem.'); } finally { URL.revokeObjectURL(url); }
}
let dragDepth = 0;
window.addEventListener('dragenter', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { dragDepth++; $('#drop').classList.add('on'); } });
window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('#drop').classList.remove('on'); });
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => {
  e.preventDefault();
  dragDepth = 0;
  $('#drop').classList.remove('on');
  const f = e.dataTransfer.files[0];
  if (f) openImageFile(f);
});
window.addEventListener('paste', e => {
  const item = [...(e.clipboardData ? e.clipboardData.items : [])].find(i => i.type.startsWith('image/'));
  if (item) openImageFile(item.getAsFile());
});

/* ---------- image to pixel art ---------- */
const conv = { full: null, src: null, name: '', result: null };
function fitCanvas(canvas, img, box) { paintScaled(canvas, img, Math.max(1, Math.min(16, Math.floor(Math.min(box / img.w, box / img.h))))); }
function openConvert(el, name) {
  const W = el.naturalWidth, H = el.naturalHeight;
  conv.name = name;
  conv.full = W * H <= 2048 * 2048 ? toPixels(el) : null;
  const k = Math.min(1, 512 / Math.max(W, H));
  conv.src = k === 1 && conv.full ? conv.full : toPixels(el, Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k)));
  const colors = conv.full ? Pixel.colors(conv.full).length : Infinity;
  const pixelArt = !!conv.full && Math.max(W, H) <= 512 && colors <= 256;
  $('#c-hint').textContent = pixelArt
    ? 'Parece pixel art (' + W + '×' + H + ', ' + colors + ' cores): use "Abrir como está", ou divida em quadros se for uma folha de animação.'
    : 'Imagem de ' + W + '×' + H + '. Ajuste as opções e veja o resultado ao lado.';
  $('#c-width').max = Math.max(8, Math.min(256, W));
  $('#c-width').value = pixelArt ? Math.min(W, 256) : Math.min(32, W);
  $('#c-raw').disabled = !conv.full;
  $('#c-raw').classList.toggle('primary', pixelArt);
  $('#c-new').classList.toggle('primary', !pixelArt);
  // a strip of square frames is the usual sheet: frames as tall as the image
  $('#c-fh').value = H;
  $('#c-fw').value = W % H === 0 ? H : W;
  $('#c-slice').open = pixelArt && W > H && W % H === 0;
  sliceInfo();
  fitCanvas($('#c-src'), conv.src, 300);
  updateConvert();
  $('#convert').showModal();
}
function convertOptions() {
  const n = id => Number($(id).value);
  return {
    width: n('#c-width'), colors: n('#c-colors'), saturation: n('#c-sat') / 100, contrast: n('#c-con') / 100,
    removeBackground: $('#c-bg').checked, tolerance: n('#c-tol'), trim: $('#c-trim').checked,
    outline: $('#c-outline').checked ? Pixel.fromHex($('#c-outline-color').value) : null,
    palette: $('#c-pal').checked && st.doc ? Pixel.colors(d().frames).map(c => c.slice(0, 4)) : null,
  };
}
function updateConvert() {
  $$('#convert output').forEach(o => { o.textContent = $('#' + o.htmlFor).value; });
  const { img, palette } = Pixel.pixelate(conv.src, convertOptions());
  conv.result = img;
  fitCanvas($('#c-out'), img, 300);
  $('#c-info').textContent = 'Pixel art · ' + img.w + '×' + img.h + ' px · ' + palette.length + ' cores';
  const doc = d();
  $('#c-frame').title = img.w === doc.w && img.h === doc.h ? 'Entra depois do quadro atual' : 'Entra depois do quadro atual, ajustado para ' + doc.w + '×' + doc.h + ' (no chão)';
}
$$('#convert .opts input').forEach(i => i.addEventListener('input', updateConvert));
function sliceInfo() {
  if (!conv.full) { $('#c-slice-info').textContent = 'Imagem grande demais para dividir.'; return; }
  const fw = Number($('#c-fw').value), fh = Number($('#c-fh').value);
  $('#c-slice-info').textContent = fw > 0 && fh > 0 ? Math.floor(conv.full.w / fw) * Math.floor(conv.full.h / fh) + ' quadros (' + Math.floor(conv.full.w / fw) + ' por linha, ' + Math.floor(conv.full.h / fh) + ' linha(s)).' : '';
}
['#c-fw', '#c-fh'].forEach(s => $(s).addEventListener('input', sliceInfo));
const base = () => conv.name.replace(/\.[^.]+$/, '') + '.png';
function leaveConvert(open) {
  if (open && st.dirty && !confirm('Descartar o que não foi salvo?')) return;
  $('#convert').close();
  if (open) open();
}
$('#c-new').addEventListener('click', () => leaveConvert(() => newDoc([conv.result], { name: base() })));
$('#c-raw').addEventListener('click', () => leaveConvert(() => newDoc([conv.full], { name: base() })));
$('#c-frame').addEventListener('click', () => {
  $('#convert').close();
  const doc = d(), img = conv.result.w === doc.w && conv.result.h === doc.h ? conv.result : Pixel.resize(conv.result, doc.w, doc.h, 'bottom');
  remember();
  insertAfter(st.frame, img);
  refresh();
  toast('Quadro ' + (st.frame + 1) + ' adicionado.');
});
$('#c-sliceit').addEventListener('click', () => {
  const fw = Number($('#c-fw').value), fh = Number($('#c-fh').value);
  if (!conv.full || !(fw > 0 && fh > 0)) return;
  let { frames } = Pixel.slice(conv.full, fw, fh);
  while (frames.length > 1 && !Pixel.bounds(frames[frames.length - 1])) frames.pop(); // empty cells at the end
  if ($('#c-flip').checked) frames = frames.map(Pixel.flipX);
  leaveConvert(() => { newDoc(frames, { name: base(), fps: 8 }); toast(frames.length + ' quadros. A prévia ao lado mostra a animação.'); });
});

/* ---------- buttons, tools, keys ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.act && ACT[b.dataset.act]) return ACT[b.dataset.act]();
  if (b.dataset.tool) { st.tool = b.dataset.tool; return drawInfo(); }
  if (b.dataset.toggle) { st[b.dataset.toggle] = !st[b.dataset.toggle]; draw(); return drawInfo(); }
  if (b.dataset.frame) return selectFrame(Number(b.dataset.frame));
  if (b.dataset.state) {
    st.state = Number(b.dataset.state);
    if (st.state >= 0) st.frame = d().states[st.state].start;
    return refresh();
  }
  if (b.dataset.color) { st.color = Pixel.fromHex(b.dataset.color); if (st.tool !== 'fill') st.tool = 'pencil'; drawPalette(); return drawInfo(); }
  if (b.dataset.lib) return openFromLibrary(b.dataset.lib);
});
$('#color').addEventListener('input', e => { st.color = Pixel.fromHex(e.target.value); if (st.tool === 'eraser' || st.tool === 'picker') st.tool = 'pencil'; drawPalette(); drawInfo(); });
const KEYS = { b: 'pencil', e: 'eraser', g: 'fill', i: 'picker', m: 'move' };
document.addEventListener('keydown', e => {
  if (e.target.closest('input, select, textarea') || document.querySelector('dialog[open]')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); return e.shiftKey ? ACT.redo() : ACT.undo(); }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); return ACT.redo(); }
  if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); return ACT.save(); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (KEYS[k]) { st.tool = KEYS[k]; return drawInfo(); }
  if (k === 'x' || k === 'h' || k === 'o') { const t = { x: 'mirror', h: 'grid', o: 'onion' }[k]; st[t] = !st[t]; draw(); return drawInfo(); }
  if (k === 'arrowleft' || k === 'arrowright') {
    e.preventDefault();
    const r = range(), pos = r.indexOf(st.frame), next = r[(pos + (k === 'arrowright' ? 1 : -1) + r.length) % r.length];
    return selectFrame(next === undefined ? st.frame : next);
  }
  if (k === ' ') { e.preventDefault(); return ACT.play(); }
  if (k === '+' || k === '=') return zoomStep(1);
  if (k === '-') return zoomStep(-1);
  if (k === '0') return ACT['zoom-fit']();
});
window.addEventListener('beforeunload', e => { if (st.dirty) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('resize', () => { if (st.doc) draw(); });

/* ---------- start ---------- */
newDoc([Pixel.create(32, 32)], { name: 'novo.png' });
requestAnimationFrame(loop);
loadLibrary().then(() => {
  // /tools/studio/?open=art/pets/capi.png opens that art right away
  const open = new URLSearchParams(location.search).get('open');
  if (open && st.library) openFromLibrary(open);
});
