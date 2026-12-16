'use strict';
/* Small helpers shared by the engine and the UI. */

const pad2 = n => String(n).padStart(2, '0');
function makeId(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

/* Random source, replaceable in tests. */
const RNG = { random: () => Math.random() };
function randInt(min, max) { return min + Math.floor(RNG.random() * (max - min + 1)); }
function pick(list) { return list[Math.floor(RNG.random() * list.length)]; }
/** Draws a key from { key: weight } (weights need not sum to 100). */
function weightedPick(odds) {
  const entries = Object.entries(odds).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = RNG.random() * total;
  for (const [k, w] of entries) { if ((r -= w) < 0) return k; }
  return entries[entries.length - 1][0];
}
