'use strict';
/* First-use parents' setup: PIN typed twice, security question, task pack, tips (RF-PER-04, RF-TAR-02).
 * A new family (ui.setup.onboarding, RF-PER-08) also adds the kids and asks where they play. */

/** The bar on top of the parents' first steps, with the title of the step. */
const adultHeader = title => '<header class="phead card">' + icon('lock') + '<h1 class="pf t-m grow">' + title + '</h1></header>';
/** A security question is either a dictionary key or free text written by the parent. */
function questionText(q) { return q && hasKey(q) ? t(q) : (q || ''); }

const SETUP_STEPS = {
  intro: st => capiHead(t(st.onboarding ? 'setup.family.title' : 'setup.intro.title'), '', 2) + '<p class="b">' + t(st.onboarding ? 'setup.family.text' : 'setup.intro.text') + '</p>' + (st.onboarding ? familyNameField() + '>' : '') + '<div class="grow"></div>' +
    '<button class="btn navy" data-act="setup-go">' + t(st.onboarding ? 'setup.family.go' : 'setup.intro.go') + '</button>' +
    (!st.onboarding && Cloud.available() && bringing() ? '<button class="btn ghost" data-act="family-enter">' + t('bring.open') + '</button>' : '') + '<button class="btn ghost" data-act="start-back" data-back>' + t('common.back') + '</button>',
  kids: st => adultHeader(t('setup.kids.title')) + '<p class="sub">' + t('setup.kids.text') + '</p>' +
    (S.profiles.length ? '<div class="card rows mt">' + S.profiles.map(P => '<div>' + faceBadge(P) + '<b class="grow">' + esc(P.name) + '</b>' + icon('check_s') + '</div>').join('') + '</div>' : '') +
    (Engine.canAddProfile(S) ? '<button class="btn mt" data-act="wizard-start">' + icon('plus') + t(S.profiles.length ? 'setup.kids.more' : 'setup.kids.add') + '</button>' : '') +
    (Cloud.available() && !S.profiles.length ? '<div class="choices mt">' + choiceCard('phone', t(Family.busy ? 'family.creating' : 'setup.kids.have'), t('setup.kids.have.text'), 'data-act="setup-kids-have"' + (Family.busy ? ' disabled' : '')) + '</div><p class="err" role="alert">' + (st.msg || '') + '</p>' : '') +
    '<div class="grow"></div><button class="btn navy" data-act="setup-kids-done"' + (S.profiles.length ? '' : ' disabled') + '>' + t('common.next') + '</button>',
  where: st => adultHeader(t('setup.where.title')) + '<p class="sub">' + t('setup.where.text') + '</p><div class="choices mt">' +
    choiceCard('phone', t('setup.where.together'), t('setup.where.together.text'), 'data-act="setup-where" data-w="together"') +
    choiceCard('cloud', t(Family.busy ? 'family.creating' : 'setup.where.own'), t('setup.where.own.text'), 'data-act="setup-where" data-w="own"' + (Family.busy ? ' disabled' : '')) + '</div>' +
    '<p class="err" role="alert">' + (st.msg || '') + '</p>',
  pin: st => '<div class="ctr pinpage">' + adultHeader(t(st.first ? 'setup.pin2' : 'setup.pin1')) +
    '<p class="err">' + (st.msg || '') + '</p>' + keypad(ui.pad.buffer, { shake: ui.pad.shake }) + '<p class="sub mt">' + t('setup.pin.note') + '</p></div>',
  question(st) {
    const options = SECURITY_QUESTIONS.map(k => '<option value="' + k + '"' + (st.q === k ? ' selected' : '') + '>' + t(k) + '</option>').join('') +
      '<option value="custom"' + (st.q === 'custom' ? ' selected' : '') + '>' + t('setup.question.custom') + '</option>';
    return adultHeader(t('setup.question.title')) + '<p class="sub mb">' + t('setup.question.text') + '</p>' +
      '<select class="field" id="sq-q">' + options + '</select>' +
      '<input class="field mt" id="sq-custom" placeholder="' + t('setup.question.customPlaceholder') + '" maxlength="80"' + (st.q === 'custom' ? '' : ' hidden') + '>' +
      '<label class="lbl" for="sq-a">' + t('setup.question.answer') + '</label><input class="field" id="sq-a" autocomplete="off" maxlength="60">' +
      '<p class="err" id="sq-err"></p><div class="grow"></div><button class="btn navy" data-act="setup-question">' + t('common.next') + '</button>';
  },
  pack: st => adultHeader(t('setup.pack.title')) + templatePicker({ only: st.onboarding ? '' : st.profileId, skip: 'setup-pack-skip', ctx: 'setup' }),
  tips: st => adultHeader(t('setup.tips.title')) + '<ul class="card tips">' +
    [1, 2, 3, 4].map(i => '<li>' + t('setup.tips.' + i) + '</li>').join('') + '</ul>' + (st.onboarding ? '<p class="sub mt">' + t('setup.tips.switch') + '</p>' : '') + '<div class="grow"></div>' +
    '<button class="btn teal" data-act="setup-done">' + t(st.onboarding ? 'setup.tips.kids' : 'setup.tips.go') + '</button>',
};
SCREENS.setup = {
  adults: true,
  render: () => (ui.setup ? '<div class="page">' + SETUP_STEPS[ui.setup.step](ui.setup) + '</div>' : ''),
  after() {
    const q = $('#sq-q');
    if (q) q.addEventListener('change', () => { ui.setup.q = q.value; $('#sq-custom').hidden = q.value !== 'custom'; });
  },
};
ACTIONS['setup-go'] = () => {
  const st = ui.setup;
  if (st.onboarding) Engine.setFamilyName(S, $('#fam-name').value);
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
ACTIONS['setup-where'] = d => {
  if (d.w !== 'together') return setupOnline();
  S.deviceMode = null;
  ui.setup.step = 'tips';
  commit();
};
/* The kids already have an account on their own devices: straight to the code; they come in with it, tasks and all (RF-PER-09). */
ACTIONS['setup-kids-have'] = () => setupOnline();
async function setupOnline() {
  const st = ui.setup;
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
}
ACTIONS['setup-done'] = () => { const st = ui.setup; ui.setup = null; st.onboarding ? go(startScreen()) : openProfile(st.profileId); };
