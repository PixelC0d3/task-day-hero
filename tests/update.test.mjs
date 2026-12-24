// The new version reaching an installed app: the service worker written by tools/sw.mjs and the page side (src/js/ui/update.js),
// both in a VM with a fake server, cache and clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { read, ROOT } from '../tools/files.mjs';
import { swSource, precacheList } from '../tools/sw.mjs';

const plain = f => readFileSync(join(ROOT, f === './' ? 'index.html' : f));
/** The worker of this version. old(file, n, cache) = true: the nth answer for that file is still the one of the version before. */
function worker(old = () => false) {
  const on = {}, stores = new Map(), asked = {}, w = { on, stores, asked, took: 0, waited: 0 };
  const store = name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return { match: async f => m.get(f), put: async (f, r) => { m.set(f, r); } };
  };
  const ctx = {
    self: { addEventListener: (k, f) => { on[k] = f; }, skipWaiting: async () => { w.took += 1; }, clients: { claim: async () => {} }, location: { hostname: 'app.test', origin: 'https://app.test' } },
    caches: { open: async name => store(name), keys: async () => [...stores.keys()], delete: async name => stores.delete(name) },
    fetch: async (file, { integrity, cache }) => {
      asked[file] = (asked[file] || 0) + 1;
      const body = old(file, asked[file], cache) ? 'the version before' : plain(file);
      if (integrity !== 'sha256-' + createHash('sha256').update(body).digest('base64')) throw new TypeError('Failed to fetch');
      return { ok: true, body };
    },
    setTimeout: (f, ms) => { w.waited += ms; setImmediate(f); }, URL, Response,
  };
  vm.runInNewContext(swSource(), ctx);
  w.install = () => { let done; on.install({ waitUntil: p => { done = p; } }); return done; };
  return w;
}

test('sw.js keeps every file of the app, one request each, and takes over', async () => {
  const w = worker();
  await w.install();
  const [files] = w.stores.values();
  assert.deepEqual([...files.keys()].sort(), precacheList().sort());
  assert.ok(Object.values(w.asked).every(n => n === 1));
  assert.equal(w.took, 1);
});
test('sw.js does not wait when only the browser still has the old files: until 1.9.0 the app reloads 15 s after the OK', async () => {
  const w = worker((file, n, cache) => cache === 'default');
  await w.install();
  assert.equal(w.took, 1);
  assert.ok(Object.values(w.asked).every(n => n === 2));
  assert.equal(w.waited, 0);
});
test('sw.js never keeps an old file: it asks again until the new one comes', async () => {
  const w = worker((file, n) => file === 'src/js/config.js' && n < 4);
  await w.install();
  const [files] = w.stores.values();
  assert.deepEqual(files.get('src/js/config.js').body, plain('src/js/config.js'));
  assert.equal(w.asked['src/js/config.js'], 4);
  assert.equal(w.took, 1);
});
test('sw.js: a file that does not come stops the new version, and the next try goes on from there', async () => {
  let late = true;
  const w = worker(file => late && file === './');
  await assert.rejects(w.install());
  assert.equal(w.took, 0, 'the version in use stays');
  late = false;
  await w.install();
  assert.equal(w.took, 1);
  assert.equal(w.asked['src/js/config.js'], 1, 'what was here is not downloaded again');
});

/** The page of version 1.0.0 with 1.1.0 published; the server gives the new sw.js only `late` seconds later and the download takes 2 s. */
function page({ late = 0, sw = true, screen = 'home' } = {}) {
  let now = 1e12, saved = '1.0.0';
  const start = now, modals = [], tasks = [], w = { modals, reloads: [], updates: 0 };
  const later = (f, ms) => { tasks.push({ at: now + ms, f }); return tasks.length; };
  const reg = { installing: null, waiting: null, update: async () => {
    w.updates += 1;
    if (now - start < late * 1000 || saved === '1.1.0' || reg.installing) return;
    reg.installing = {};
    later(() => { reg.installing = null; saved = '1.1.0'; if (w.changed) w.changed(); }, 2000);
  } };
  class FakeDate extends Date { static now() { return now; } }
  const ctx = {
    ACTIONS: {}, PANEL_ROWS: [], S: null, ui: { screen, modal: null }, APP: { build: '1.0.0' }, BUILD: 'dev', Date: FakeDate, URL,
    openModal: html => { ctx.ui.modal = html; modals.push(html); }, petFigure: () => '', t: (k, v) => k + (v ? ' ' + JSON.stringify(v) : ''), esc: x => x, toast: m => modals.push(m), save() {},
    location: { hostname: 'app.test', pathname: '/', reload: () => { w.reloads.push(Math.round((now - start) / 1000)); } },
    document: { visibilityState: 'visible', addEventListener() {} }, isTyping: () => false, navigator: sw ? { onLine: true, serviceWorker: { getRegistration: async () => reg, addEventListener() {} } } : { onLine: true },
    sessionStorage: { getItem: k => ctx.kept[k] ?? null, setItem: (k, v) => { ctx.kept[k] = v; } }, kept: {},
    fetch: async () => ({ ok: true, json: async () => ({ version: '1.1.0' }) }),
    caches: { match: async () => ({ text: async () => "build: '" + saved + "'" }) },
    setTimeout: later, setInterval() {}, clearTimeout() {}, window: { addEventListener() {} },
  };
  vm.runInNewContext(read('src/js/ui/update.js') + '\n;this.Update = Update; this.checkUpdate = checkUpdate; this.offerUpdate = offerUpdate;', ctx);
  w.ctx = ctx;
  /** Lets `s` seconds go by. */
  w.pass = async s => {
    for (const end = now + s * 1000; ;) {
      for (let i = 0; i < 20; i++) await new Promise(setImmediate);
      const next = tasks.filter(x => x.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) { now = end; return; }
      tasks.splice(tasks.indexOf(next), 1);
      now = Math.max(now, next.at);
      next.f();
    }
  };
  return w;
}

test('update: the app says there is a new version only when it is on the device, and OK reloads at once', async () => {
  const w = page({ late: 40 });
  assert.equal(await w.ctx.checkUpdate(), 'busy');
  assert.equal(w.modals.length, 0);
  for (let s = 0; s < 120 && !w.modals.length; s += 5) { await w.pass(5); await w.ctx.checkUpdate(); }
  assert.equal(w.modals.length, 1);
  assert.match(w.modals[0], /update\.title.*1\.0\.0.*1\.1\.0/);
  w.ctx.ACTIONS['update-now']();
  assert.equal(w.reloads.length, 1);
});
test('update: asked by the button while the server still gives the old sw.js for 40 s, one OK ends in the new version', async () => {
  const w = page({ late: 40 });
  assert.equal(await w.ctx.checkUpdate(true), 'new');
  w.ctx.ACTIONS['update-now']();
  await w.pass(39);
  assert.deepEqual(w.reloads, [], 'it never reloads into the same version');
  await w.pass(10);
  assert.equal(w.reloads.length, 1);
  assert.ok(w.reloads[0] >= 42 && w.reloads[0] <= 47, 'reloaded at ' + w.reloads[0] + ' s');
});
test('update: too slow, the app goes on as it is and offers it again when it is ready', async () => {
  const w = page({ late: 90 });
  await w.ctx.checkUpdate(true);
  w.ctx.ACTIONS['update-now']();
  await w.pass(70);
  assert.deepEqual(w.reloads, []);
  assert.match(w.modals.at(-1), /update\.later/);
  w.ctx.ui.modal = null;
  for (let s = 0; s < 240 && !/update\.title/.test(w.modals.at(-1)); s += 10) { await w.pass(10); await w.ctx.checkUpdate(); }
  assert.match(w.modals.at(-1), /update\.title/);
  w.ctx.ACTIONS['update-now']();
  assert.equal(w.reloads.length, 1);
});
test('update: it does not stop a game, and without a service worker it offers once for each visit', async () => {
  const game = page({ screen: 'game' });
  await game.ctx.checkUpdate();
  await game.pass(5);
  game.ctx.Update.last = 0;
  assert.equal(await game.ctx.checkUpdate(), 'new');
  assert.equal(game.modals.length, 0);
  game.ctx.ui.screen = 'games';
  game.ctx.offerUpdate();
  assert.equal(game.modals.length, 1);

  const bare = page({ sw: false });
  assert.equal(await bare.ctx.checkUpdate(), 'new');
  bare.ctx.ACTIONS['update-now']();
  await bare.pass(1);
  assert.equal(bare.reloads.length, 1);
  Object.assign(bare.ctx.Update, { target: null, last: 0 });
  assert.equal(await bare.ctx.checkUpdate(), 'busy');
});
