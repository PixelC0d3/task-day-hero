'use strict';
/* Translation engine (RNF-11, RF-V1-06). Dictionaries register themselves in I18N['<lang>'].
 * Placeholders: {name} = variable. {o|a} = Portuguese gender agreement, picked by vars._g ('m' | 'f'). */

const I18N = {};
let LANG = 'pt-BR';

function detectLanguage() {
  const nav = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || [];
  for (const l of nav) if (String(l).toLowerCase().startsWith('pt')) return 'pt-BR';
  return nav.length ? 'en' : 'pt-BR';
}
function setLanguage(lang) {
  LANG = APP.languages.includes(lang) ? lang : 'pt-BR';
  if (typeof document === 'undefined') return;
  document.documentElement.lang = LANG;
  const meta = document.querySelector('meta[name="description"]');
  if (meta && hasKey('meta.description')) meta.content = t('meta.description');
}
function t(key, vars) {
  let s = I18N[LANG] && I18N[LANG][key];
  if (s === undefined) s = I18N['pt-BR'][key];
  if (s === undefined) return key;
  if (vars) {
    if (vars._g) s = s.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (m, a, b) => (vars._g === 'f' ? b : a));
    s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  }
  return s;
}
function hasKey(key) { return I18N['pt-BR'][key] !== undefined; }
function formatNumber(n) { return Number(n || 0).toLocaleString(LANG === 'en' ? 'en-US' : 'pt-BR'); }
/** Short date of a 'YYYY-MM-DD' in the current language (16/12 · 12/16). */
function formatDate(ymd, opts) {
  return new Intl.DateTimeFormat(LANG === 'en' ? 'en-US' : 'pt-BR', opts || { day: '2-digit', month: '2-digit' }).format(Dates.parse(ymd));
}
/** Plural: uses key + '.one' when n is 1 and that key exists. */
function tn(key, n, vars) { return t(n === 1 && hasKey(key + '.one') ? key + '.one' : key, Object.assign({ n }, vars || {})); }
