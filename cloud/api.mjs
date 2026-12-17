// Sync server of Task Day Hero ("família online"). It keeps each family's documents, already encrypted by the app:
// the key comes from the invitation code, which never reaches the server, so here they are just text.
// The same handler runs on Cloudflare Workers (worker.mjs, with D1) and in the local dev server (tools/serve.mjs).
//
//   POST   /v1/families                 { auth }              → 201 { id }          a new family
//   POST   /v1/families/:id/pull        { have: {name: v} }   → { names, docs }     the documents newer than `have`
//   POST   /v1/families/:id/push        { docs: [{ name, base, data|null }] } → { results }
//   DELETE /v1/families/:id                                    → { ok }              erases the family
//
// Each document has a version. A write says which version it was made over (`base`, 0 for a new one) and is refused
// when someone wrote in between; the app then pulls, merges and tries again. `auth` is a token derived from the code;
// only its SHA-256 is stored. The requests carry it as "Authorization: Bearer <token>".

export const LIMITS = {
  docChars: 600_000,     // one encrypted document (the app compresses before encrypting; a kid with a year of history is ~60 KB)
  bodyChars: 4_000_000,
  docsPerFamily: 12,     // the plan + up to RULES.maxProfiles kids, with room to spare
  familiesPerDay: 1000,  // a brake against someone filling the database
  keepDays: 400,         // families untouched for this long are erased by the daily cron
};
const NAME = /^[a-z0-9_]{1,40}$/;
const ID = /^[0-9A-HJKMNP-TV-Z]{8}$/;
const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32, the same as the invitation code
const DAY = 86_400_000;

// No cookies are used, only the bearer token, so any page may call (GitHub Pages, itch.io, localhost).
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => ALPHABET[b & 31]).join('');
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function readJson(req) {
  if (Number(req.headers.get('content-length') || 0) > LIMITS.bodyChars) throw reply(413, { error: 'too_big' });
  const text = await req.text();
  if (text.length > LIMITS.bodyChars) throw reply(413, { error: 'too_big' });
  try {
    const body = JSON.parse(text || '{}');
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    return body;
  } catch (e) { throw reply(400, { error: 'bad_json' }); }
}

/** Answers one request. `store` is where the data lives (D1 or memory); `now` is injectable for the tests. */
export async function handle(req, store, now = Date.now()) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  try {
    const parts = new URL(req.url).pathname.split('/').filter(Boolean);
    const at = parts.indexOf('v1'); // the dev server mounts the API under /__cloud
    const [, coll, id, action, extra] = at < 0 ? [] : parts.slice(at);
    if (coll !== 'families' || extra) return reply(404, { error: 'not_found' });

    if (!id) {
      if (req.method !== 'POST') return reply(405, { error: 'method' });
      const { auth } = await readJson(req);
      if (typeof auth !== 'string' || !TOKEN.test(auth)) return reply(400, { error: 'bad_auth' });
      if ((await store.countCreatedSince(now - DAY)) >= LIMITS.familiesPerDay) return reply(429, { error: 'busy' });
      let fid = newId();
      for (let i = 0; i < 4 && (await store.family(fid)); i++) fid = newId();
      await store.createFamily(fid, await sha256(auth), now);
      return reply(201, { id: fid });
    }

    if (!ID.test(id)) return reply(404, { error: 'not_found' });
    const family = await store.family(id);
    if (!family) return reply(404, { error: 'not_found' });
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!TOKEN.test(token) || !sameText(await sha256(token), family.auth)) return reply(401, { error: 'auth' });

    if (!action && req.method === 'DELETE') {
      await store.deleteFamily(id);
      return reply(200, { ok: true });
    }
    if (req.method !== 'POST') return reply(405, { error: 'method' });
    const body = await readJson(req);

    if (action === 'pull') {
      const have = body.have && typeof body.have === 'object' ? body.have : {};
      const list = await store.docs(id);
      const want = list.filter(d => !(Number(have[d.name]) >= d.version)).map(d => d.name);
      const docs = want.length ? await store.getDocs(id, want) : [];
      if (family.touched < now - DAY) await store.touch(id, now); // at most one write a day for reading
      return reply(200, { names: Object.fromEntries(list.map(d => [d.name, d.version])), docs });
    }

    if (action === 'push') {
      if (!Array.isArray(body.docs) || body.docs.length > LIMITS.docsPerFamily) return reply(400, { error: 'bad_docs' });
      const versions = new Map((await store.docs(id)).map(d => [d.name, d.version]));
      const results = [];
      for (const d of body.docs) {
        const name = d && typeof d.name === 'string' ? d.name : '';
        if (!NAME.test(name) || !Number.isInteger(d.base) || d.base < 0) { results.push({ name, ok: false, error: 'bad_doc' }); continue; }
        if (d.data === null) {
          const r = await store.deleteDoc(id, name, d.base);
          if (r.ok) versions.delete(name);
          results.push({ name, ...r });
          continue;
        }
        if (typeof d.data !== 'string' || d.data.length > LIMITS.docChars) { results.push({ name, ok: false, error: 'too_big' }); continue; }
        if (!versions.has(name) && versions.size >= LIMITS.docsPerFamily) { results.push({ name, ok: false, error: 'too_many' }); continue; }
        const r = await store.putDoc(id, name, d.base, d.data, now);
        if (r.ok) versions.set(name, r.version);
        results.push({ name, ...r });
      }
      await store.touch(id, now);
      return reply(200, { results });
    }
    return reply(404, { error: 'not_found' });
  } catch (e) {
    if (e instanceof Response) return e;
    return reply(500, { error: 'server' });
  }
}

/** Daily cleanup: erases the families nobody opened for LIMITS.keepDays (data minimization). */
export const purge = (store, now = Date.now()) => store.purge(now - LIMITS.keepDays * DAY);

/** Everything in memory: the tests and the local dev server use it (`onChange` lets the dev server save to a file). */
export function memoryStore(saved, onChange = () => {}) {
  const families = new Map(saved ? saved.families : []);
  const docs = new Map(saved ? saved.docs : []); // 'family/name' → { version, data, updated }
  const key = (id, name) => id + '/' + name;
  const changed = () => onChange({ families: [...families], docs: [...docs] });
  const namesOf = id => [...docs.keys()].filter(k => k.startsWith(id + '/')).map(k => k.slice(id.length + 1));
  return {
    async family(id) { return families.get(id) || null; },
    async countCreatedSince(ts) { return [...families.values()].filter(f => f.created >= ts).length; },
    async createFamily(id, auth, now) { families.set(id, { id, auth, created: now, touched: now }); changed(); },
    async touch(id, now) { const f = families.get(id); if (f) { f.touched = now; changed(); } },
    async docs(id) { return namesOf(id).map(name => ({ name, version: docs.get(key(id, name)).version })); },
    async getDocs(id, names) { return names.filter(n => docs.has(key(id, n))).map(name => ({ name, version: docs.get(key(id, name)).version, data: docs.get(key(id, name)).data })); },
    async putDoc(id, name, base, data, now) {
      const cur = docs.get(key(id, name));
      if ((cur ? cur.version : 0) !== base) return { ok: false, version: cur ? cur.version : 0 };
      docs.set(key(id, name), { version: base + 1, data, updated: now });
      changed();
      return { ok: true, version: base + 1 };
    },
    async deleteDoc(id, name, base) {
      const cur = docs.get(key(id, name));
      if (!cur) return { ok: true, version: 0 };
      if (cur.version !== base) return { ok: false, version: cur.version };
      docs.delete(key(id, name));
      changed();
      return { ok: true, version: 0 };
    },
    async deleteFamily(id) { for (const n of namesOf(id)) docs.delete(key(id, n)); families.delete(id); changed(); },
    async purge(before) { for (const f of [...families.values()]) if (f.touched < before) await this.deleteFamily(f.id); },
  };
}
