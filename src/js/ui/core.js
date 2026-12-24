'use strict';
/* UI core: router, rendering, event delegation, modal sheet and toast.
 * Screens register in SCREENS[name] = { render(params) → html, after?(params), parent?, tab? }: parent = only with the PIN,
 * tab = the button of the parents' menu it belongs to (panel.js).
 * Clickable elements carry data-act="name" and call ACTIONS[name](dataset, element, event). */

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* The saved state. */
let S = null;
/** Saves after every action (RF-DAD-01) and redraws. */
function commit() { Store.save(S); render(); if (window.syncSoon) syncSoon(); }
function save() { Store.save(S); if (window.syncSoon) syncSoon(); }

/* Interface state (not saved). */
const ui = { screen: 'boot', params: {}, modal: null, modalLocked: false, modalBare: false, celebration: null, celeb: null, box: null, toastTimer: 0, profileId: null };
const SCREENS = {};
const ACTIONS = {};

function go(screen, params) {
  ui.screen = screen;
  ui.params = params || {};
  render();
  window.scrollTo(0, 0);
}
function render() {
  const screen = SCREENS[ui.screen];
  const app = $('#app');
  document.body.classList.toggle('adults', !!(screen && (screen.parent || screen.adults)));
  app.className = 'scr-' + ui.screen + (screen && screen.parent ? ' parent' : '');
  const html = screen ? screen.render(ui.params) : '';
  app.innerHTML = html && screen.tab && parentsUnlocked() ? parentShell(screen.tab, html) : html;
  bringToLife(app);
  if (screen && screen.after) screen.after(ui.params);
  renderLayer();
}
function renderLayer() {
  let html = '';
  if (ui.celebration) html += ui.celebration;
  if (ui.modal) html += ui.modalBare ? ui.modal : '<div class="backdrop"' + (ui.modalLocked ? '' : ' data-act="modal-close"') + '></div><div class="sheet" role="dialog" aria-modal="true">' + ui.modal + '</div>';
  $('#layer').innerHTML = html;
  bringToLife($('#layer'));
  markTyping(); // Safari says nothing when the field in use leaves the screen
  Back.soon(); // back.js
}
/** New HTML: paints the scenery and puts each character on its frame of now (petplay.js, scenery.js). */
function bringToLife(root) {
  if (!root.firstChild) return;
  Scenery.mount(root);
  PetPlay.tick(PetPlay.now(), root);
}
/** locked: tapping outside does not close it, only its own buttons do. bare: the html fills the screen by itself. */
function openModal(html, { locked = false, bare = false } = {}) {
  ui.modal = html;
  ui.modalLocked = locked;
  ui.modalBare = bare;
  renderLayer();
  const f = $('#layer [autofocus]');
  if (f) f.focus();
}
/** Someone is in a field: what redraws or reopens the app waits. */
const isTyping = () => !!document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
/* The keyboard of a phone leaves little room: the bar that keeps a button at the bottom of the screen lets go while someone writes (.typing).
 * It comes back a moment after the field is left, so that the button is still under the finger that taps it. */
const markTyping = () => document.body.classList.toggle('typing', isTyping());
document.addEventListener('focusin', markTyping);
document.addEventListener('focusout', () => setTimeout(markTyping, 300));
function closeModal() { ui.modal = null; ui.modalLocked = false; renderLayer(); }
ACTIONS['modal-close'] = () => closeModal();
/** What just opened ignores taps for a moment: a quick one was meant for what was there before. */
function holdTaps(ms) {
  const els = document.querySelectorAll('#layer [data-act]');
  els.forEach(el => el.setAttribute('aria-disabled', 'true'));
  setTimeout(() => els.forEach(el => el.removeAttribute('aria-disabled')), ms);
}
/** Title, content and two buttons: cancel (or `no`) and one action (cls = its color, data = its data-*). */
function askModal(title, body, act, label, cls, data, no) {
  const attrs = Object.entries(data || {}).map(([k, v]) => ' data-' + k + '="' + esc(v) + '"').join('');
  openModal('<h2 class="pf t-m">' + title + '</h2>' + body + '<div class="row gap mt2"><button class="btn" data-act="modal-close">' + t(no || 'common.cancel') +
    '</button><button class="btn ' + cls + '" data-act="' + act + '"' + attrs + '>' + label + '</button></div>');
}

function toast(message, ms) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('on');
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => el.classList.remove('on'), ms || 2600);
}

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  ev.preventDefault();
  fn(el.dataset, el, ev);
});
window.addEventListener('pagehide', () => { if (S) Store.save(S); });

/** First screen: no data → welcome (T1); at least one profile → who is playing (T2). RF-PER-01 */
function startScreen() { return S && (S.profiles.length || S.cloud) ? deviceStart() : 'welcome'; }
function currentProfile() { return Engine.profile(S, ui.profileId); }

SCREENS.boot = { render: () => $('#app').innerHTML }; // the opening, already in index.html
