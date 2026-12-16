#!/usr/bin/env node
// Tiny static server for local testing (PWA install works on http://localhost). No dependencies.
// Usage: node tools/serve.mjs [port]   — add --host to listen on the local network.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { ROOT } from './files.mjs';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8' };
const port = Number(process.argv.find(a => /^\d+$/.test(a))) || 5173;
const host = process.argv.includes('--host') ? '0.0.0.0' : '127.0.0.1';
createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try {
    if (!(await stat(file)).isFile()) throw new Error();
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end('not found'); }
}).listen(port, host, () => console.log(`Task Day Hero em http://${host === '0.0.0.0' ? 'localhost' : host}:${port}/`));
