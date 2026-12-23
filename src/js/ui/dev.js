'use strict';
/* Test mode (RF-DEV-01, RF-DEV-02): ?debug=1 in the URL + parents' PIN. The simulated date replaces the real one in every rule
 * while it is on, and a "TEST MODE" strip stays visible. State in localStorage (APP.devKey): { active, offsetMinutes }. */

const Dev = {
  active: false,
  load() {
    try { const d = JSON.parse(localStorage.getItem(APP.devKey) || 'null'); if (d && d.active) { Dev.active = true; Clock.offsetMinutes = Number(d.offsetMinutes) || 0; } } catch (e) { /* ignore */ }
  },
  persist() {
    try { Dev.active ? localStorage.setItem(APP.devKey, JSON.stringify({ active: true, offsetMinutes: Clock.offsetMinutes })) : localStorage.removeItem(APP.devKey); } catch (e) { /* ignore */ }
    Dev.bar();
  },
  requested: () => /[?&]debug=1\b/.test(location.search),
  bar() {
    const el = $('#devbar');
    if (!el) return;
    el.hidden = !Dev.active;
    document.body.classList.toggle('dev', Dev.active);
    if (Dev.active) el.innerHTML = '<b>🧪 ' + t('dev.banner') + '</b><span>' + formatDate(Dates.today(), { weekday: 'short', day: '2-digit', month: '2-digit' }) + ' ' + Dates.hhmm(Dates.stamp()) +
      '</span><button class="btn sm" data-act="dev-tools">' + t('dev.tools') + '</button>';
  },
};
/** After the real date is restored, nothing stays blocked by the "clock moved back" rule. */
function devBackToRealDate() {
  Clock.offsetMinutes = 0;
  const today = Dates.today();
  if (S) {
    S.lastSeenDate = today;
    S.clockWarning = null;
    for (const P of S.profiles) {
      if (P.base.date >= today) P.base.date = Dates.add(today, -1);
      for (const d of Object.keys(P.days)) if (d >= today) delete P.days[d];
      Engine.recompute(P);
    }
    S.log = S.log.filter(e => e.date <= today);
    save();
  }
}
function devTick() { Dev.persist(); tick(); render(); }
ACTIONS['dev-tools'] = () => {
  if (parentsUnlocked()) return devSheet();
  ui.devBack = SCREENS[ui.screen] && !SCREENS[ui.screen].parent ? ui.screen : startScreen();
  askPin(() => { go(ui.devBack); devSheet(); }, { title: 'dev.banner' });
};
function devSheet() {
  const profs = (S ? S.profiles : []).map(P => '<option value="' + P.id + '"' + (P.id === ui.profileId ? ' selected' : '') + '>' + esc(P.name) + '</option>').join('');
  const btn = (act, label) => '<button class="btn sm" data-act="' + act + '">' + label + '</button>';
  openModal('<h2 class="pf t-m">🧪 ' + t('dev.tools') + '</h2><p class="sub">' + t('dev.warn') + '</p>' +
    '<p class="lbl mt">' + t('dev.date') + '</p><div class="row gap">' + btn('dev-day', '⏩ ' + t('dev.day')) + btn('dev-miss', '💤 ' + t('dev.miss')) + btn('dev-real', '🕒 ' + t('dev.real')) + '</div>' +
    (profs ? '<p class="lbl mt">' + t('dev.profile') + '</p><select class="field" id="dev-p">' + profs + '</select><div class="row gap mt">' + btn('dev-stars', '⭐ +100') + btn('dev-coins', '🪙 +100') + btn('dev-box', '🎁 ' + t('dev.box')) + btn('dev-reset', '♻️ ' + t('dev.reset')) + '</div>' : '') +
    '<p class="lbl mt">' + t('dev.rarity') + '</p><div class="seg">' + RARITIES.concat(Engine.season() ? ['seasonal'] : []).map(r => '<button data-act="dev-rarity" data-r="' + r + '" aria-pressed="' + (Engine.forcedRarity === r) + '">' + t('rarity.' + r) + '</button>').join('') + '</div>' +
    '<div class="row gap mt2"><button class="btn rose" data-act="dev-off">' + t('dev.off') + '</button><button class="btn ghost" data-act="modal-close">' + t('common.close') + '</button></div>');
}
const devProfile = () => Engine.profile(S, $('#dev-p') && $('#dev-p').value);
ACTIONS['dev-day'] = () => { Clock.offsetMinutes += 1440; closeModal(); devTick(); toast(t('dev.done.day', { day: formatDate(Dates.today()) })); };
/** Goes to 12:30 of tomorrow: today's late-approval window is over, so an incomplete today becomes a missed day. */
ACTIONS['dev-miss'] = () => {
  const target = Dates.parse(Dates.add(Dates.today(), 1));
  target.setHours(12, 30, 0, 0);
  Clock.offsetMinutes = Math.round((target.getTime() - Date.now()) / 60000);
  closeModal(); devTick(); toast(t('dev.done.miss'));
};
ACTIONS['dev-real'] = () => { devBackToRealDate(); closeModal(); devTick(); };
ACTIONS['dev-stars'] = () => { const P = devProfile(); if (P) { Engine.credit(S, P, 100, 'dev'); commit(); toast('+100 ⭐ ' + P.name); } };
ACTIONS['dev-coins'] = () => { const P = devProfile(); if (P) { Engine.earnCoins(P, 100); commit(); toast('+100 🪙 ' + P.name); } };
ACTIONS['dev-box'] = () => {
  const P = devProfile();
  if (!P) return;
  const tier = Engine.tierFor(Math.max(1, P.streak));
  P.pendingBoxes.push({ id: makeId('b'), earnedOn: Dates.today(), tier: tier.id, streakAt: P.streak, voucher: false });
  commit(); toast(t('tier.' + tier.id) + ' → ' + P.name);
};
ACTIONS['dev-reset'] = () => { const P = devProfile(); if (P && confirm(t('dev.reset.q', { name: P.name }))) { Engine.resetProfile(S, P.id); commit(); toast(t('dev.done.reset')); } };
ACTIONS['dev-rarity'] = d => { Engine.forcedRarity = Engine.forcedRarity === d.r ? null : d.r; devSheet(); };
ACTIONS['dev-off'] = () => { devBackToRealDate(); Dev.active = false; Engine.forcedRarity = null; closeModal(); Dev.persist(); render(); toast(t('dev.done.off')); };

/** Called by boot: turns on with ?debug=1 after the PIN; keeps the strip while on. */
function devBoot() {
  Dev.load();
  Dev.bar();
  if (Dev.active || !Dev.requested() || !S || !S.pinHash) return;
  ui.devBack = ui.screen;
  askPin(() => { Dev.active = true; Dev.persist(); go(ui.devBack || startScreen()); devSheet(); }, { title: 'dev.banner' });
}
setInterval(() => { if (Dev.active) Dev.bar(); }, 30000);
