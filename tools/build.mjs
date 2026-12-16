#!/usr/bin/env node
// Builds dist/index.html: ONE self-contained file (CSS, JS, sprites and font inlined as base64),
// the format the itch.io upload expects (RNF-01). The source app itself needs no build.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve, extname } from 'node:path';
import { ROOT, read, indexHtml } from './files.mjs';

const MIME = { '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
/* JS string literals pointing to assets (e.g. the character layers) become data URIs too. */
const inlineAssets = js => js.replace(/'(assets\/[^']+\.png)'/g, (m, p) => "'data:image/png;base64," + readFileSync(join(ROOT, p)).toString('base64') + "'");
const inlineUrls = (css, cssPath) => css.replace(/url\(([^)]+)\)/g, (m, u) => {
  const url = u.replace(/["']/g, '');
  if (url.startsWith('data:')) return m;
  const file = resolve(dirname(join(ROOT, cssPath)), url);
  return 'url(data:' + MIME[extname(file)] + ';base64,' + readFileSync(file).toString('base64') + ')';
});
let html = indexHtml()
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>/* ' + href + ' */\n' + inlineUrls(read(href), href) + '</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>/* ' + src + ' */\n' + inlineAssets(read(src)).replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace(/<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>\n?/g, '');
// the build stamp (src/js/probe.js): a hash of everything, so any change is a new version for the update check
const STAMP = "const BUILD = 'dev';";
if (!html.includes(STAMP)) throw new Error('src/js/probe.js: ' + STAMP + ' não encontrado');
const build = createHash('sha256').update(html).digest('hex').slice(0, 12);
html = html.replace(STAMP, "const BUILD = '" + build + "';");
mkdirSync(join(ROOT, 'dist'), { recursive: true });
writeFileSync(join(ROOT, 'dist/index.html'), html);
console.log('dist/index.html', Math.round(Buffer.byteLength(html) / 1024) + ' KB', 'build ' + build);
