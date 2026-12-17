// Cloudflare Worker of the "família online": the API of api.mjs over a D1 database (schema.sql).
// Deploy: see cloud/README.md.
import { handle, purge } from './api.mjs';

function d1Store(db) {
  const one = (sql, ...args) => db.prepare(sql).bind(...args).first();
  const all = async (sql, ...args) => (await db.prepare(sql).bind(...args).all()).results;
  const run = (sql, ...args) => db.prepare(sql).bind(...args).run();
  const versionOf = async (id, name) => { const r = await one('SELECT version FROM docs WHERE family = ? AND name = ?', id, name); return r ? r.version : 0; };
  return {
    family: id => one('SELECT id, auth, created, touched FROM families WHERE id = ?', id),
    countCreatedSince: async ts => (await one('SELECT COUNT(*) AS n FROM families WHERE created >= ?', ts)).n,
    createFamily: (id, auth, now) => run('INSERT INTO families (id, auth, created, touched) VALUES (?, ?, ?, ?)', id, auth, now, now),
    touch: (id, now) => run('UPDATE families SET touched = ? WHERE id = ?', now, id),
    docs: id => all('SELECT name, version FROM docs WHERE family = ?', id),
    getDocs: (id, names) => all('SELECT name, version, data FROM docs WHERE family = ? AND name IN (' + names.map(() => '?').join(',') + ')', id, ...names),
    async putDoc(id, name, base, data, now) {
      // compare-and-swap: the write only happens over the version the app saw
      const r = base === 0
        ? await run('INSERT INTO docs (family, name, version, data, updated) VALUES (?, ?, 1, ?, ?) ON CONFLICT (family, name) DO NOTHING', id, name, data, now)
        : await run('UPDATE docs SET version = version + 1, data = ?, updated = ? WHERE family = ? AND name = ? AND version = ?', data, now, id, name, base);
      return r.meta.changes === 1 ? { ok: true, version: base + 1 } : { ok: false, version: await versionOf(id, name) };
    },
    async deleteDoc(id, name, base) {
      const r = await run('DELETE FROM docs WHERE family = ? AND name = ? AND version = ?', id, name, base);
      if (r.meta.changes === 1) return { ok: true, version: 0 };
      const v = await versionOf(id, name);
      return v ? { ok: false, version: v } : { ok: true, version: 0 };
    },
    deleteFamily: id => db.batch([db.prepare('DELETE FROM docs WHERE family = ?').bind(id), db.prepare('DELETE FROM families WHERE id = ?').bind(id)]),
    purge: before => db.batch([
      db.prepare('DELETE FROM docs WHERE family IN (SELECT id FROM families WHERE touched < ?)').bind(before),
      db.prepare('DELETE FROM families WHERE touched < ?').bind(before),
    ]),
  };
}

export default {
  fetch: (req, env) => handle(req, d1Store(env.DB)),
  scheduled: (event, env, ctx) => ctx.waitUntil(purge(d1Store(env.DB))),
};
