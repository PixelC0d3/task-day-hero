#!/usr/bin/env node
// RNF-14: extrai o JS inline do index.html e roda `node --check` em cada bloco.
// Também confere RNF-01/02: nada de <script src>, <link> externo ou URL http(s) no app.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const blocks = [...html.matchAll(/<script(?: id="([^"]+)")?>([\s\S]*?)<\/script>/g)];
const dir = mkdtempSync(join(tmpdir(), 'tdh-check-'));
let fail = 0;
for (const [, id = 'inline', code] of blocks) {
  const f = join(dir, id + '.js');
  writeFileSync(f, code);
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); console.log('ok   node --check', id, `(${code.length} chars)`); }
  catch (e) { fail++; console.error('FAIL node --check', id, '\n' + e.stderr); }
}
rmSync(dir, { recursive: true, force: true });
const ext = [...html.matchAll(/(?:src|href)=["'](https?:)?\/\/[^"']+/g)].map(m => m[0]);
if (ext.length) { fail++; console.error('FAIL recursos externos encontrados:', ext); } else console.log('ok   sem recursos externos (RNF-01/02)');
const kb = Math.round(Buffer.byteLength(html) / 1024);
console.log((kb <= 600 ? 'ok  ' : 'FAIL') + ` tamanho do index.html: ${kb} KB (limite 600 KB, RNF-07)`);
if (kb > 600) fail++;
process.exit(fail ? 1 : 0);
