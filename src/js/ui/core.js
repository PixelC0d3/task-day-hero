'use strict';
/* UI core: router, rendering, event delegation, modal sheet and toast.
 * Screens register in SCREENS[name] = { render(params) → html, after?(params) }.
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
const ui = { screen: 'boot', params: {}, modal: null, modalLocked: false, celebration: null, celeb: null, box: null, toastTimer: 0, profileId: null };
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
  app.className = 'scr-' + ui.screen + (screen && screen.parent ? ' parent' : '');
  app.innerHTML = screen ? screen.render(ui.params) : '';
  if (screen && screen.after) screen.after(ui.params);
  renderLayer();
}
function renderLayer() {
  let html = '';
  if (ui.celebration) html += ui.celebration;
  if (ui.modal) html += '<div class="backdrop"' + (ui.modalLocked ? '' : ' data-act="modal-close"') + '></div><div class="sheet" role="dialog" aria-modal="true">' + ui.modal + '</div>';
  $('#layer').innerHTML = html;
}
/** locked: tapping outside does not close it, only its own buttons do. */
function openModal(html, { locked = false } = {}) {
  ui.modal = html;
  ui.modalLocked = locked;
  renderLayer();
  const f = $('#layer .sheet [autofocus]');
  if (f) f.focus();
}
function closeModal() { ui.modal = null; ui.modalLocked = false; renderLayer(); }
ACTIONS['modal-close'] = () => closeModal();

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

SCREENS.boot = { render: () => '<div class="page mid ctr"><p class="sub">' + t('boot.loading') + '</p></div>' };
