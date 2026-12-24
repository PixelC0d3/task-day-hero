#!/usr/bin/env node
// RNF-14: `node --check` on every JS file, plus structure checks:
// every src file is referenced by index.html, referenced files exist, no external resources (RNF-01/02), size budget (RNF-07).
import { readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { join, relative, dirname, resolve } from 'node:path';
import { ROOT, scripts, styles, indexHtml } from './files.mjs';
import { swSource, precacheList, versionSource } from './sw.mjs';
import { bundle } from './build.mjs';

let fail = 0;
const ok = m => console.log('ok   ' + m);
const bad = m => { fail++; console.error('FAIL ' + m); };
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rel = p => relative(ROOT, p).split('\\').join('/');

const jsFiles = walk(join(ROOT, 'src/js')).filter(f => f.endsWith('.js')).concat(['sw.js'].map(f => join(ROOT, f)).filter(existsSync));
for (const f of jsFiles) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { bad('node --check ' + rel(f) + '\n' + e.stderr); }
}
ok(`node --check em ${jsFiles.length} arquivos JS`);

const refScripts = scripts(), refStyles = styles();
for (const f of [...refScripts, ...refStyles]) if (!existsSync(join(ROOT, f))) bad('referenciado mas não existe: ' + f);
for (const f of walk(join(ROOT, 'src/js')).map(rel)) if (!refScripts.includes(f)) bad('script fora do index.html: ' + f);
for (const f of walk(join(ROOT, 'src/styles')).map(rel)) if (!refStyles.includes(f)) bad('CSS fora do index.html: ' + f);
ok(`${refScripts.length} scripts e ${refStyles.length} folhas de estilo referenciados`);
if (refScripts[0] !== 'src/js/probe.js') bad('src/js/probe.js tem de ser o primeiro script do index.html (atualização no itch.io)');

// The scripts share one global scope: a top-level name declared twice breaks the page at load time.
const seen = new Map();
for (const f of refScripts) {
  for (const m of readFileSync(join(ROOT, f), 'utf8').matchAll(/^(?:const|let|class|function\*?|async function)\s+([A-Za-z_$][\w$]*)/gm)) {
    if (seen.has(m[1])) bad(`nome global repetido "${m[1]}" em ${f} e ${seen.get(m[1])}`); else seen.set(m[1], f);
  }
}
ok(`${seen.size} nomes globais sem repetição`);

// i18n: every key has its text in both languages (RF-V1-06)
{
  const texts = new Function('APP', 'const I18N = {};' + readFileSync(join(ROOT, 'src/js/i18n/texts.js'), 'utf8') + ';return TEXTS;')({ languages: ['pt-BR', 'en'] });
  const keys = Object.keys(texts), half = keys.filter(k => typeof texts[k] !== 'string' && !(Array.isArray(texts[k]) && texts[k].length === 2 && texts[k].every(s => typeof s === 'string' && s)));
  if (half.length) bad('texts.js: sem os dois idiomas: ' + half.join(', '));
  ok(`i18n: ${keys.length} chaves em pt-BR e en`);
}

// url(...) in CSS must point to existing local files
for (const css of refStyles) {
  const text = readFileSync(join(ROOT, css), 'utf8');
  for (const [, u] of text.matchAll(/url\(([^)]+)\)/g)) {
    const url = u.replace(/["']/g, '');
    if (url.startsWith('data:')) continue;
    if (/^https?:|^\/\//.test(url)) bad('recurso externo em ' + css + ': ' + url);
    else if (!existsSync(resolve(dirname(join(ROOT, css)), url))) bad('arquivo ausente em ' + css + ': ' + url);
  }
}
const external = [indexHtml(), ...jsFiles.map(f => readFileSync(f, 'utf8'))].flatMap(s => [...s.matchAll(/(?:src|href)=["'](?:https?:)?\/\/[^"']+|fetch\(["']https?:[^"']+/g)].map(m => m[0]));
if (external.length) bad('recursos externos: ' + external.join(', ')); else ok('sem recursos externos (RNF-01/02)');

// The budget is for the one file that is delivered (npm run build), compressed as the network sends it: what a family downloads. The other sizes are only shown.
const BUDGET = 350;
try {
  const shipped = ['index.html', ...refScripts, ...refStyles, ...walk(join(ROOT, 'assets')).map(rel)];
  const loose = Math.round(shipped.reduce((s, f) => s + statSync(join(ROOT, f)).size, 0) / 1024);
  const { html } = bundle(), kb = Math.round(gzipSync(html).length / 1024);
  const text = `arquivo único: ${kb} KB comprimido (limite ${BUDGET} KB, RNF-07), ${Math.round(Buffer.byteLength(html) / 1024)} KB no aparelho; arquivos soltos, com comentários: ${loose} KB`;
  if (kb > BUDGET) bad(text); else ok(text);
} catch (e) { bad('não deu para montar o arquivo único: ' + e.message); }
// PWA: manifest icons exist, the service worker caches every file and is up to date
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
const missingIcons = manifest.icons.map(i => i.src).filter(src => !existsSync(join(ROOT, src)));
if (missingIcons.length) bad('ícones do manifest ausentes: ' + missingIcons.join(', '));
else if (!existsSync(join(ROOT, 'sw.js')) || readFileSync(join(ROOT, 'sw.js'), 'utf8') !== swSource()) bad('sw.js desatualizado: rode npm run sw');
else ok(`PWA: manifest com ${manifest.icons.length} ícones; sw.js em dia com ${precacheList().length} arquivos`);
// sw.js refuses a file that is not the one summed here, and git publishes text with \n: with \r\n no installed app would ever update
const crlf = precacheList().map(f => (f === './' ? 'index.html' : f)).filter(f => /\.(js|css|html|webmanifest)$/.test(f) && readFileSync(join(ROOT, f), 'utf8').includes('\r'));
if (crlf.length) bad('fim de linha do Windows (CRLF) em: ' + crlf.join(', ')); else ok('arquivos do app com fim de linha LF, como o git publica');
if (!existsSync(join(ROOT, 'version.json')) || readFileSync(join(ROOT, 'version.json'), 'utf8') !== versionSource()) bad('version.json desatualizado: rode npm run sw');
else ok('version.json em dia (' + JSON.parse(versionSource()).version + ')');
process.exit(fail ? 1 : 0);
