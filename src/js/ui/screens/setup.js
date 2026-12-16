'use strict';
/* First-use parents' setup: PIN typed twice, security question, task pack, tips (RF-PER-04, RF-TAR-02). */

function adultHeader() { return '<div class="adult row"><span style="font-size:28px" aria-hidden="true">🔒</span><b>' + esc(APP.name) + '</b></div>'; }
/** A security question is either a dictionary key or free text written by the parent. */
function questionText(q) { return q && hasKey(q) ? t(q) : (q || ''); }

const SETUP_STEPS = {
  intro: () => adultHeader() + '<div class="grow"></div><div class="col ctr" style="align-items:center">' + sprite('capi', 6, 'hop') +
    '<h1 class="pf t-l">' + t('setup.intro.title') + '</h1><p class="b">' + t('setup.intro.text') + '</p></div><div class="grow"></div>' +
    '<button class="btn navy" data-act="setup-go">' + t('setup.intro.go') + '</button>',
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
  pack(st) {
    const card = id => '<div class="card mt"><b class="t-m">' + t('setup.pack.' + id) + '</b><ul class="packlist">' +
      TASK_PACKS[id].map(([icon, key, n]) => '<li><span aria-hidden="true">' + icon + '</span><span class="grow">' + t(key) + '</span><span class="pill">' + sprite('star') + n + '</span></li>').join('') +
      '</ul><button class="btn sm navy" style="width:100%" data-act="setup-pack" data-p="' + id + '">' + t('setup.pack.use') + '</button></div>';
    return adultHeader() + '<h1 class="pf t-l mt2">' + t('setup.pack.title') + '</h1><p class="sub">' + t('setup.pack.text') + '</p><p class="sub b">' +
      t('setup.pack.days') + '</p><p class="err">' + (st.msg || '') + '</p>' + card('kids') + card('tweens') +
      '<button class="btn" data-act="setup-pack" data-p="">' + t('setup.pack.skip') + '</button>';
  },
  tips: () => adultHeader() + '<h1 class="pf t-l mt2">' + t('setup.tips.title') + '</h1><ul class="tips">' +
    [1, 2, 3, 4].map(i => '<li>' + t('setup.tips.' + i) + '</li>').join('') + '</ul><div class="grow"></div>' +
    '<button class="btn teal" data-act="setup-done">' + t('setup.tips.go') + '</button>',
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
  ui.setup.step = 'pack';
  commit();
};
ACTIONS['setup-pack'] = d => {
  const st = ui.setup;
  if (d.p) {
    try { Engine.importPack(S, d.p, [st.profileId]); } catch (e) { st.msg = t('setup.pack.limit'); render(); return; }
  }
  st.step = 'tips';
  commit();
};
ACTIONS['setup-done'] = () => { const id = ui.setup.profileId; ui.setup = null; openProfile(id); };
