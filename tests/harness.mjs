// Loads the engine scripts (same order as index.html, without the UI) into a Node VM
// with an in-memory localStorage. Any top-level name is reachable as T.<name>.
import vm from 'node:vm';
import { read, engineScripts } from '../tools/files.mjs';

export function loadEngine() {
  const mem = new Map();
  const localStorage = {
    getItem: k => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: k => mem.delete(k),
    _mem: mem,
  };
  const ctx = { console, localStorage, crypto: globalThis.crypto, TextEncoder, TextDecoder, btoa, atob, setTimeout, clearTimeout, navigator: { languages: ['pt-BR'] },
    // for the online family (core/cloud.js): compression, and a fetch the tests replace
    Blob, Response, CompressionStream, DecompressionStream, AbortController, fetch: () => Promise.reject(new Error('no network in tests')) };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const file of engineScripts()) vm.runInContext(read(file), ctx, { filename: file });
  const helpers = {
    localStorage,
    /** Replaces a global inside the VM (e.g. fetch). */
    setGlobal(name, value) { ctx[name] = value; },
    /** Sets the clock to a local date/time 'YYYY-MM-DDTHH:MM'. */
    at(s) {
      const [d, h = '10:00'] = s.split('T');
      const [y, m, dd] = d.split('-').map(Number);
      const [hh, mi] = h.split(':').map(Number);
      vm.runInContext('Clock', ctx).offsetMinutes = (new Date(y, m - 1, dd, hh, mi).getTime() - Date.now()) / 60000;
    },
  };
  return new Proxy(helpers, { get: (target, k) => (k in target ? target[k] : vm.runInContext(String(k), ctx)) });
}
