// Shared helpers for the tools: the app files referenced by index.html, in load order.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const read = p => readFileSync(join(ROOT, p), 'utf8');
export const indexHtml = () => read('index.html');
export const scripts = () => [...indexHtml().matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
export const styles = () => [...indexHtml().matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]);
/** Engine-side scripts (no DOM): everything except the UI layer, the boot file and the update probe (probe.js). */
export const engineScripts = () => scripts().filter(s => !s.startsWith('src/js/ui/') && s !== 'src/js/main.js' && s !== 'src/js/probe.js');
