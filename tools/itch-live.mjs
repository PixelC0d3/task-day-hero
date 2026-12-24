#!/usr/bin/env node
// Last step of `npm run itch:push`: waits until itch.io opens the version butler has just sent, and says which one it is.
// butler only delivers the file. itch.io prepares it when somebody opens the game's page ("Loading game for the first
// time..."), and until then whoever has the game open gets no notice of a new version (src/js/ui/update.js). So this asks
// for it, the way the page itself does, and then opens the copy that is on the air.
import { execFileSync } from 'node:child_process';
import { read } from './files.mjs';

const PAGE = read('src/js/config.js').match(/itch: '([^']+)'/)[1];
const CHANNEL = 'pixelcodes/task-day-hero:html5';
const VERSION = JSON.parse(read('package.json')).version;
const MINUTES = 5;

const get = async url => (await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20000) })).text();
const wait = ms => new Promise(done => setTimeout(done, ms));
/** The number of the newest build sent ("✓ #2851772 (from #2851731)"): the same version may have been sent twice. */
function newestBuild() {
  try {
    const status = execFileSync('butler', ['status', CHANNEL], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 });
    return Math.max(0, ...[...status.matchAll(/[^|\s] +#(\d+)/g)].map(m => +m[1]));
  } catch (e) { return 0; } // no butler here: only the version is compared
}
/** The version on the air, or null while the page is not on that build yet. */
async function onAir(build) {
  const page = await get(PAGE), ask = page.match(/"load_url":"([^"]+)"/);
  if (ask) return await get(JSON.parse('"' + ask[1] + '"')), null; // not prepared yet: this is what makes itch.io do it
  const at = page.match(/https:\/\/[\w-]+\.itch\.zone\/html\/(\d+)-(\d+)\/[^"]+/);
  if (!at || +at[2] < build) return null;
  if (!(await get('https://itch.io/embed-upload/' + at[1])).includes(at[0])) return null; // where the open games look for a new version
  return ((await get(at[0])).match(/build: '([^']+)'/) || [])[1] || null;
}

const build = newestBuild(), end = Date.now() + MINUTES * 60000;
let live = null;
while (!live && Date.now() < end) {
  try { live = await onAir(build); } catch (e) { /* slow or offline: tries again */ }
  if (!live) await wait(3000);
}
if (live === VERSION) console.log('No ar no itch.io: ' + live + ' (' + PAGE + ')');
else {
  console.error(live ? 'O itch.io está com a ' + live + ', e o package.json diz ' + VERSION + '.'
    : 'Ainda não vi a ' + VERSION + ' no ar no itch.io. Abra ' + PAGE + ' num navegador, espere o jogo aparecer e rode npm run itch:live.');
  process.exit(1);
}
