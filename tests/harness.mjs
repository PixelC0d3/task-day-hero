// Carrega o <script id="engine"> do index.html numa VM do Node, com localStorage em memória.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
const code = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];

export function loadEngine({ now } = {}) {
  const mem = new Map();
  const localStorage = {
    getItem: k => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: k => mem.delete(k),
    _mem: mem,
  };
  const ctx = { console, localStorage, crypto: globalThis.crypto, TextEncoder, setTimeout, clearTimeout };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'engine.js' });
  const T = ctx.TDH;
  if (now) T.Clock.offsetMin = Math.round((new Date(now) - Date.now()) / 60000);
  /** Ajusta o relógio para uma data/hora local 'AAAA-MM-DDTHH:MM'. */
  T.at = s => { const [d, h = '10:00'] = s.split('T'); const [y, m, dd] = d.split('-').map(Number); const [hh, mi] = h.split(':').map(Number);
    T.Clock.offsetMin = (new Date(y, m - 1, dd, hh, mi).getTime() - Date.now()) / 60000; };
  T.localStorage = localStorage;
  return T;
}
