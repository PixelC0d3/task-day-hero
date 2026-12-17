// The sync server (cloud/api.mjs) with the in-memory store: families, versions, auth and limits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, memoryStore, purge, LIMITS } from '../cloud/api.mjs';

const TOKEN = 'a'.repeat(43), OTHER = 'b'.repeat(43);
function api(store, now) {
  return async (method, path, body, token = TOKEN) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await handle(new Request('https://sync.test/v1/families' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), store, now);
    return { status: res.status, body: res.status === 204 ? null : await res.json(), cors: res.headers.get('access-control-allow-origin') };
  };
}

test('creates a family and keeps versioned documents', async () => {
  const call = api(memoryStore());
  const made = await call('POST', '', { auth: TOKEN });
  assert.equal(made.status, 201);
  assert.match(made.body.id, /^[0-9A-HJKMNP-TV-Z]{8}$/);
  assert.equal(made.cors, '*');
  const id = '/' + made.body.id;

  let r = await call('POST', id + '/push', { docs: [{ name: 'plan', base: 0, data: 'x1' }, { name: 'p_ana', base: 0, data: 'y1' }] });
  assert.deepEqual(r.body.results.map(x => [x.name, x.ok, x.version]), [['plan', true, 1], ['p_ana', true, 1]]);

  r = await call('POST', id + '/pull', { have: {} });
  assert.deepEqual(r.body.names, { plan: 1, p_ana: 1 });
  assert.equal(r.body.docs.length, 2);
  r = await call('POST', id + '/pull', { have: { plan: 1, p_ana: 1 } });
  assert.equal(r.body.docs.length, 0, 'nothing new');

  // a write over an old version is refused and tells the current one
  r = await call('POST', id + '/push', { docs: [{ name: 'plan', base: 1, data: 'x2' }] });
  assert.equal(r.body.results[0].version, 2);
  r = await call('POST', id + '/push', { docs: [{ name: 'plan', base: 1, data: 'x2-late' }] });
  assert.deepEqual([r.body.results[0].ok, r.body.results[0].version], [false, 2]);
  r = await call('POST', id + '/pull', { have: { plan: 1, p_ana: 1 } });
  assert.deepEqual(r.body.docs.map(d => [d.name, d.version, d.data]), [['plan', 2, 'x2']]);

  // delete a document, then the family
  r = await call('POST', id + '/push', { docs: [{ name: 'p_ana', base: 1, data: null }] });
  assert.equal(r.body.results[0].ok, true);
  assert.deepEqual((await call('POST', id + '/pull', { have: {} })).body.names, { plan: 2 });
  assert.equal((await call('DELETE', id)).status, 200);
  assert.equal((await call('POST', id + '/pull', { have: {} })).status, 404);
});

test('refuses wrong tokens, bad names and oversized documents', async () => {
  const call = api(memoryStore());
  const id = '/' + (await call('POST', '', { auth: TOKEN })).body.id;
  assert.equal((await call('POST', id + '/pull', {}, OTHER)).status, 401);
  assert.equal((await call('POST', id + '/pull', {}, null)).status, 401);
  assert.equal((await call('DELETE', id, undefined, OTHER)).status, 401);
  assert.equal((await call('POST', '/ZZZZZZZZ/pull', {})).status, 404);
  assert.equal((await call('POST', '', { auth: 'short' })).status, 400);
  const r = await call('POST', id + '/push', { docs: [{ name: '../x', base: 0, data: 'a' }, { name: 'big', base: 0, data: 'z'.repeat(LIMITS.docChars + 1) }, { name: 'neg', base: -1, data: 'a' }] });
  assert.deepEqual(r.body.results.map(x => x.error), ['bad_doc', 'too_big', 'bad_doc']);
  const many = Array.from({ length: LIMITS.docsPerFamily }, (_, i) => ({ name: 'd' + i, base: 0, data: 'a' }));
  await call('POST', id + '/push', { docs: many });
  const extra = await call('POST', id + '/push', { docs: [{ name: 'one_more', base: 0, data: 'a' }] });
  assert.equal(extra.body.results[0].error, 'too_many');
  assert.equal((await handle(new Request('https://sync.test/v1/families' + id + '/pull', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: '{oops' }), memoryStore())).status, 404, 'unknown family in another store');
});

test('daily limit of new families and cleanup of forgotten ones', async () => {
  const store = memoryStore();
  const day = 86_400_000, t0 = Date.UTC(2026, 0, 1);
  for (let i = 0; i < LIMITS.familiesPerDay; i++) await store.createFamily('F' + i, 'h', t0);
  assert.equal((await api(store, t0 + 1000)('POST', '', { auth: TOKEN })).status, 429);
  assert.equal((await api(store, t0 + day + 1000)('POST', '', { auth: TOKEN })).status, 201, 'a day later it works again');
  await purge(store, t0 + (LIMITS.keepDays + 1) * day);
  assert.equal(await store.countCreatedSince(0), 1, 'only the recent family is left');
});

test('CORS preflight and bad JSON', async () => {
  const pre = await handle(new Request('https://sync.test/v1/families/X/pull', { method: 'OPTIONS' }), memoryStore());
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get('access-control-allow-headers'), /Authorization/);
  const store = memoryStore();
  const call = api(store);
  const id = (await call('POST', '', { auth: TOKEN })).body.id;
  const bad = await handle(new Request('https://sync.test/__cloud/v1/families/' + id + '/pull', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: '{oops' }), store);
  assert.equal(bad.status, 400);
});
