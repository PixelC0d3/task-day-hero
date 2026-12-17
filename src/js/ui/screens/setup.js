'use strict';
/* First-use parents' setup: PIN typed twice, security question, task pack, tips (RF-PER-04, RF-TAR-02).
 * A new family (ui.setup.onboarding, RF-PER-08) also adds the kids and asks where they play. */

function adultHeader() { return '<div class="adult row"><span style="font-size:28px" aria-hidden="true">🔒</span><b>' + esc(APP.name) + '</b></div>'; }
/** A security question is either a dictionary key or free text written by the parent. */
function questionText(q) { return q && hasKey(q) ? t(q) : (q || ''); }

const SETUP_STEPS = {
  intro: st => adultHeader() + '<div class="grow"></div><div class="col ctr" style="align-items:center">' + sprite('capi', 6, 'hop') +
    '<h1 class="pf t-l">' + t(st.onboarding ? 'setup.family.title' : 'setup.intro.title') + '</h1><p class="b">' + t(st.onboarding ? 'setup.family.text' : 'setup.intro.text') + '</p></div><div class="grow"></div>' +
    '<button class="btn navy" data-act="setup-go">' + t(st.onboarding ? 'setup.family.go' : 'setup.intro.go') + '</button>' +
    (st.onboarding ? '<button class="btn ghost" data-act="start-back">' + t('common.back') + '</button>' : ''),
  kids: () => adultHeader() + '<h1 class="pf t-l mt2">' + t('setup.kids.title') + '</h1><p class="sub">' + t('setup.kids.text') + '</p>' +
    '<div class="kidrows mt">' + S.profiles.map(P => '<div class="kidrow">' + faceBadge(P) + '<b class="grow">' + esc(P.name) + '</b><span class="pill">✓</span></div>').join('') + '</div>' +
    (Engine.canAddProfile(S) ? '<button class="btn mt" data-act="wizard-start">+ ' + t(S.profiles.length ? 'setup.kids.more' : 'setup.kids.add') + '</button>' : '') +
    '<div class="grow"></div><button class="btn navy" data-act="setup-kids-done"' + (S.profiles.length ? '' : ' disabled') + '>' + t('common.next') + '</button>',
  where: st => adultHeader() + '<h1 class="pf t-l mt2">' + t('setup.where.title') + '</h1><p class="sub">' + t('setup.where.text') + '</p><div class="choices mt">' +
    '<button class="choice" data-act="setup-where" data-w="together"><b>📱 ' + t('setup.where.together') + '</b><span>' + t('setup.where.together.text') + '</span></button>' +
    '<button class="choice" data-act="setup-where" data-w="own"' + (Family.busy ? ' disabled' : '') + '><b>☁️ ' + t(Family.busy ? 'family.creating' : 'setup.where.own') + '</b><span>' + t('setup.where.own.text') + '</span></button></div>' +
    '<p class="err" role="alert">' + (st.msg || '') + '</p>',
  pin: st => adultHeader() + '<div class="ctr"><h1 class="pf t-l mt2">' + t(st.first ? 'setup.pin2' : 'setup.pin1') + '</h1>' +
    '<p class="err">' + (st.msg || '') + '</p>' + keypad(ui.pad.buffer, { shake: ui.pad.shake }) + '<p class="sub mt">' + t('setup.pin.note') + '</p></div>',
  question(st) {
    const options = SECURITY_QUESTIONS.map(k => '<option value="' + k + '"' + (st.q === k ? ' selected' : '') + '>' + t(k) + '</option>').join('') +
      '<option value="custom"' + (st.q === 'custom' ? ' selected' : '') + '>' + t('setup.question.custom') + '</option>';
    return adultHeader() + '<h1 class="pf t-l mt2">' + t('setup.question.title') + '</h1><p class="sub">' + t('setup.question.text') + '</p>' +
      '<select class="field" id="sq-q">' + options + '</select>' +
      '<input class="field mt" id="sq-custom" placeholder="' + t('setup.question.customPlaceholder') + '" maxlength="80"' + (st.q === 'custom' ? '' : ' hidden') + '>' +
      '<label class="lbl" for="sq-a">' + t('setup.question.answer') + '</label><input class="field" id="sq-a" autocomplete="off" maxlength="60">' +
      '<p class="err" id="sq-err"></p><div class="grow"></div><button class="btn navy" data-act="setup-question">' + t('common.next') + '</button>';
  },
  pack: st => adultHeader() + '<h1 class="pf t-l mt2">' + t('setup.pack.title') + '</h1>' + templatePicker({ forIds: st.onboarding ? null : [st.profileId], skip: 'setup-pack-skip', ctx: 'setup' }),
  tips: st => adultHeader() + '<h1 class="pf t-l mt2">' + t('setup.tips.title') + '</h1><ul class="tips">' +
    [1, 2, 3, 4].map(i => '<li>' + t('setup.tips.' + i) + '</li>').join('') + '</ul>' + (st.onboarding ? '<p class="sub">' + t('setup.tips.switch') + '</p>' : '') + '<div class="grow"></div>' +
    '<button class="btn teal" data-act="setup-done">' + t(st.onboarding ? 'setup.tips.kids' : 'setup.tips.go') + '</button>',
};
SCREENS.setup = {
  render: () => (ui.setup ? '<div class="page">' + SETUP_STEPS[ui.setup.step](ui.setup) + '</div>' : ''),
  after() {
    const q = $('#sq-q');
    if (q) q.addEventListener('change', () => { ui.setup.q = q.value; $('#sq-custom').hidden = q.value !== 'custom'; });
  },
};
ACTIONS['setup-go'] = () => {
  const st = ui.setup;
  st.step = 'pin'; st.first = null; st.msg = '';
  ui.pad = { buffer: '', onComplete: async pin => {
    if (!st.first) { st.first = pin; st.msg = ''; ui.pad.buffer = ''; render(); return; }
    if (pin !== st.first) { st.first = null; st.msg = t('setup.pin.mismatch'); ui.pad.buffer = ''; ui.pad.shake = true; render(); return; }
    await Engine.setPin(S, pin);
    ui.pad = null; st.first = null; st.step = 'question'; st.q = SECURITY_QUESTIONS[0];
    commit();
  } };
  render();
};
ACTIONS['setup-question'] = async () => {
  const q = $('#sq-q').value, custom = $('#sq-custom').value.trim(), answer = $('#sq-a').value;
  const question = q === 'custom' ? custom : q;
  if (!question || Crypto.normalizeAnswer(answer).length < 2) { $('#sq-err').textContent = t('setup.question.short'); return; }
  await Engine.setSecurityQuestion(S, question, answer);
  ui.setup.step = ui.setup.onboarding ? 'kids' : 'pack';
  commit();
};
ACTIONS['setup-kids-done'] = () => { if (S.profiles.length) { ui.setup.step = 'pack'; ui.setup.msg = ''; render(); } };
/* After the templates (or skipping them): where the kids play (a new family) or the tips. */
function setupAfterPack() {
  const st = ui.setup;
  st.msg = '';
  st.step = st.onboarding && Cloud.available() ? 'where' : 'tips';
  commit();
}
ACTIONS['setup-pack-skip'] = () => { ui.tpl = null; setupAfterPack(); };
/* Where the kids play: here, with the parents (together), or each on their own device (an online family; this one becomes the parents'). */
ACTIONS['setup-where'] = async d => {
  const st = ui.setup;
  if (d.w === 'together') { S.deviceMode = null; st.step = 'tips'; return commit(); }
  if (Family.busy) return;
  Family.busy = 'create';
  st.msg = '';
  render();
  const r = await Sync.create(S);
  Family.busy = null;
  if (!r.ok) { st.msg = familyError(r.error) + ' ' + t('setup.where.later'); return render(); }
  S.deviceMode = 'parents';
  ui.setup = null;
  ui.parentSession = { lastTouch: Date.now() };
  commit();
  go('family');
  toast(t('family.created'));
};
ACTIONS['setup-done'] = () => { const st = ui.setup; ui.setup = null; st.onboarding ? go(startScreen()) : openProfile(st.profileId); };
