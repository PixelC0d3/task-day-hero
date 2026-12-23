#!/usr/bin/env node
// Builds dist/index.html: ONE self-contained file (CSS, JS, sprites and font inlined as base64),
// the format the itch.io upload expects (RNF-01). The source app itself needs no build.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, read, indexHtml } from './files.mjs';

const MIME = { '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
/* JS string literals pointing to assets (the sheets of sprites and pets) become data URIs too. */
const inlineAssets = js => js.replace(/'(assets\/[^']+\.(?:png|webp))'/g, (m, p) => "'data:" + MIME[extname(p)] + ';base64,' + readFileSync(join(ROOT, p)).toString('base64') + "'");
const inlineUrls = (css, cssPath) => css.replace(/url\(([^)]+)\)/g, (m, u) => {
  const url = u.replace(/["']/g, '');
  if (url.startsWith('data:')) return m;
  const file = resolve(dirname(join(ROOT, cssPath)), url);
  return 'url(data:' + MIME[extname(file)] + ';base64,' + readFileSync(file).toString('base64') + ')';
});
/** Drops the lines that are only a comment and the indentation: the source keeps them, the one file has to be small (RNF-07).
 * A comment that starts with "/*!" stays (license notices), and a file with a template literal, where spaces count, is not touched. */
const slim = code => {
  let inside = false;
  const out = [];
  for (const raw of code.split('\n')) {
    let line = raw.trim();
    if (!inside && line.startsWith('//')) continue;
    if (inside || (line.startsWith('/*') && !line.startsWith('/*!'))) {
      const end = line.indexOf('*/', inside ? 0 : 2);
      inside = end < 0;
      line = inside ? '' : line.slice(end + 2).trim();
    }
    if (line) out.push(line);
  }
  const text = out.join('\n');
  return inside || text.includes('`') ? code : text;
};
/** The one file and its build stamp, without writing it: tools/check.mjs measures the same text (RNF-07). */
export function bundle() {
  const html = indexHtml()
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>/* ' + href + ' */\n' + inlineUrls(slim(read(href)), href) + '</style>')
    .replace(/<img src="(assets\/[^"]+)"/g, (m, p) => '<img src="data:' + MIME[extname(p)] + ';base64,' + readFileSync(join(ROOT, p)).toString('base64') + '"')
    .replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>/* ' + src + ' */\n' + inlineAssets(slim(read(src))).replace(/<\/script/gi, '<\\/script') + '</script>')
    .replace(/<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>\n?/g, '');
  // the build stamp (src/js/probe.js): a hash of everything, so any change is a new version for the update check
  const STAMP = "const BUILD = 'dev';";
  if (!html.includes(STAMP)) throw new Error('src/js/probe.js: ' + STAMP + ' não encontrado');
  const build = createHash('sha256').update(html).digest('hex').slice(0, 12);
  return { html: html.replace(STAMP, "const BUILD = '" + build + "';"), build };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { html, build } = bundle();
  mkdirSync(join(ROOT, 'dist'), { recursive: true });
  writeFileSync(join(ROOT, 'dist/index.html'), html);
  console.log('dist/index.html', Math.round(Buffer.byteLength(html) / 1024) + ' KB', 'build ' + build);
}
