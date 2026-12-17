#!/usr/bin/env node
// Tiny static server for local testing (PWA install works on http://localhost). No dependencies.
// Usage: node tools/serve.mjs [port]   — add --host to listen on the local network.
// Also serves the Pixel Studio (tools/studio/) with three routes for it, answered only to this computer:
//   GET  /__studio/sprites   every PNG in assets/sprites (and the JSON of the pet animation sheets)
//   POST /__studio/save      writes a PNG in assets/sprites (and the JSON of a pet sheet)
//   POST /__studio/rebuild   runs tools/sprites.py and tools/sw.mjs (CSS, pet animations, service worker)
// And the online family's sync server (cloud/api.mjs) under /__cloud/v1/…, kept in .cloud-dev.json, also only for
// this computer: the app on localhost uses it instead of the Cloudflare Worker.
import { createServer } from 'node:http';
import { readFile, stat, readdir, writeFile, mkdir } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { join, extname, normalize, dirname, relative } from 'node:path';
import { ROOT } from './files.mjs';
import { handle as cloudApi, memoryStore } from '../cloud/api.mjs';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8' };
const port = Number(process.argv.find(a => /^\d+$/.test(a))) || 5173;
const host = process.argv.includes('--host') ? '0.0.0.0' : '127.0.0.1';

const PNG_PATH = /^assets\/sprites\/(?:[\w-]+\/)*[\w@.-]+\.png$/;
const JSON_PATH = /^assets\/sprites\/pets\/anim\/[\w-]+\.json$/;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const send = (res, code, body) => res.writeHead(code, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
const walk = async d => (await Promise.all((await readdir(d, { withFileTypes: true })).map(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)])))).flat();
const run = (cmd, args) => new Promise(done => execFile(cmd, args, { cwd: ROOT, timeout: 120000 }, (err, out, errOut) => done({ ok: !err, out: String(out) + String(errOut) })));
const body = req => new Promise((done, fail) => {
  const parts = [];
  let size = 0;
  req.on('data', c => { size += c.length; if (size > 16e6) { fail(new Error('too big')); req.destroy(); } else parts.push(c); });
  req.on('end', () => done(Buffer.concat(parts).toString('utf8')));
  req.on('error', fail);
});

async function studio(req, res, path) {
  // only this computer (even with --host), and writes only from the studio's own page: the custom header makes the
  // browser ask first (CORS preflight), which this server never allows, so another site cannot post here; the host
  // must be this computer's own name, so a site that points its name at 127.0.0.1 (DNS rebinding) is refused too
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return send(res, 403, { error: 'só neste computador' });
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '')) return send(res, 403, { error: 'abra pelo localhost' });
  if (req.method === 'POST' && (req.headers['x-studio'] !== '1' || req.headers.origin !== 'http://' + req.headers.host)) return send(res, 403, { error: 'origem' });
  if (path === '/__studio/sprites' && req.method === 'GET') {
    const files = (await walk(join(ROOT, 'assets/sprites'))).map(f => relative(ROOT, f).split('\\').join('/')).filter(f => f.endsWith('.png')).sort();
    const list = await Promise.all(files.map(async f => {
      const json = f.replace(/\.png$/, '.json');
      let sheet = null;
      if (JSON_PATH.test(json)) try { sheet = JSON.parse(await readFile(join(ROOT, json), 'utf8')); } catch { /* still sprite */ }
      return { path: f, sheet };
    }));
    return send(res, 200, list);
  }
  if (path === '/__studio/save' && req.method === 'POST') {
    let data;
    try { data = JSON.parse(await body(req)); } catch { return send(res, 400, { error: 'pedido inválido' }); }
    const png = data.png && Buffer.from(String(data.png.base64 || ''), 'base64');
    if (!data.png || !PNG_PATH.test(data.png.path || '') || data.png.path.includes('..') || !png.subarray(0, 8).equals(PNG_SIGNATURE)) return send(res, 400, { error: 'PNG ou caminho inválido (só assets/sprites/...png)' });
    if (data.json) {
      if (!JSON_PATH.test(data.json.path || '')) return send(res, 400, { error: 'JSON só para folhas de pets (assets/sprites/pets/anim)' });
      try { JSON.parse(data.json.text); } catch { return send(res, 400, { error: 'JSON inválido' }); }
    }
    await mkdir(dirname(join(ROOT, data.png.path)), { recursive: true });
    await writeFile(join(ROOT, data.png.path), png);
    if (data.json) await writeFile(join(ROOT, data.json.path), data.json.text);
    return send(res, 200, { ok: true, saved: [data.png.path, data.json && data.json.path].filter(Boolean) });
  }
  if (path === '/__studio/rebuild' && req.method === 'POST') {
    const sprites = await run('python3', ['tools/sprites.py']);
    const sw = sprites.ok ? await run(process.execPath, ['tools/sw.mjs']) : { ok: false, out: '' };
    return send(res, sprites.ok && sw.ok ? 200 : 500, { ok: sprites.ok && sw.ok, out: (sprites.out + sw.out).trim() });
  }
  return send(res, 404, { error: 'rota desconhecida' });
}

const CLOUD_FILE = join(ROOT, '.cloud-dev.json');
const cloudStore = memoryStore(await readFile(CLOUD_FILE, 'utf8').then(JSON.parse).catch(() => null), data => writeFile(CLOUD_FILE, JSON.stringify(data)).catch(() => {}));
async function cloud(req, res) {
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return send(res, 403, { error: 'só neste computador' });
  const text = req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS' ? undefined : await body(req);
  const answer = await cloudApi(new Request('http://localhost' + req.url, { method: req.method, headers: req.headers, body: text }), cloudStore);
  res.writeHead(answer.status, Object.fromEntries(answer.headers));
  res.end(Buffer.from(await answer.arrayBuffer()));
}

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.startsWith('/__cloud/')) return cloud(req, res).catch(e => send(res, 500, { error: String(e.message || e) }));
  if (path.startsWith('/__studio/')) return studio(req, res, path).catch(e => send(res, 500, { error: String(e.message || e) }));
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try {
    if (!(await stat(file)).isFile()) throw new Error();
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end('not found'); }
}).listen(port, host, () => {
  const base = `http://${host === '0.0.0.0' ? 'localhost' : host}:${port}/`;
  console.log(`Task Day Hero em ${base}`);
  console.log(`Pixel Studio em ${base}tools/studio/`);
});
