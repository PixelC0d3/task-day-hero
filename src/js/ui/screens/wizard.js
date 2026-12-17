'use strict';
/* T3–T7 · Character creation in 4 steps + confirmation (RF-PER-02, RF-PER-03). */

function wizardTop(n) {
  return '<div class="topbar"><button class="ibtn" data-act="wizard-back" aria-label="' + t('common.back') + '">‹</button><div class="grow">' +
    stepsBar(n) + '</div><span style="width:48px"></span></div>';
}
ACTIONS['wizard-start'] = () => {
  if (!S) S = newState();
  ui.wizard = { step: 1, name: '', gender: null, avatar: null, pet: null };
  go('wizard');
};
ACTIONS['wizard-back'] = () => { const w = ui.wizard; if (w.step > 1) { w.step--; go('wizard'); } else if (ui.setup && ui.setup.onboarding) { ui.wizard = null; go('setup'); } else go(startScreen()); };
/* "Next" stays disabled until the step has a choice; going back keeps the choices. */
ACTIONS['wizard-next'] = () => { const w = ui.wizard; if (!wizardStepValid(w)) return; w.step++; go('wizard'); };
ACTIONS['wizard-gender'] = d => {
  const w = ui.wizard;
  if (w.gender !== d.g) { w.gender = d.g; w.avatar = AVATARS[d.g][0]; w.look = Object.assign({}, LOOK_PRESETS[w.avatar]); ui.lookEdit = null; }
  go('wizard');
};
ACTIONS['wizard-avatar'] = d => { ui.wizard.avatar = d.a; ui.wizard.look = Object.assign({}, LOOK_PRESETS[d.a]); go('wizard'); };
ACTIONS['wizard-pet'] = d => { ui.wizard.pet = d.p; go('wizard'); };
ACTIONS['wizard-finish'] = () => {
  const w = ui.wizard;
  const P = Engine.createProfile(S, { name: w.name, gender: w.gender, avatar: w.avatar, look: w.look, pet: w.pet });
  ui.wizard = null;
  save();
  afterProfileCreated(P);
};
function wizardStepValid(w) {
  if (w.step === 1) return Engine.validateName(S, w.name).ok;
  if (w.step === 2) return !!w.gender;
  if (w.step === 3) return !!w.avatar;
  if (w.step === 4) return !!w.pet;
  return true;
}
function nameMessage(v) {
  if (!v.ok) return '<span class="err">' + t('wizard.name.' + v.code) + '</span>';
  return v.duplicate ? '<span class="warnmsg">' + t('wizard.name.dup') + '</span>' : '<span class="okmsg">' + t('wizard.name.ok') + '</span>';
}
/** Draft profile used to preview the character while it is being created. */
function wizardDraft(w) { return { avatar: w.avatar, look: w.look || null, gender: w.gender, activePet: w.pet, equipped: {} }; }

const WIZARD_STEPS = {
  1(w, next) {
    const v = Engine.validateName(S, w.name);
    return wizardTop(1) + '<h1 class="pf t-xl center mb">' + t('wizard.name.title') + '</h1>' +
      '<input id="wizard-name" class="bigin" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next" placeholder="' +
      t('wizard.name.placeholder') + '" value="' + esc(w.name) + '" aria-describedby="wizard-name-msg">' +
      '<div class="row between mt"><span id="wizard-name-msg" aria-live="polite">' + (w.name ? nameMessage(v) : '') + '</span><span class="sub b" id="wizard-name-n">' +
      v.value.length + '/' + RULES.nameMax + '</span></div>' + next();
  },
  2(w, next) {
    const opt = g => '<button class="pick" data-act="wizard-gender" data-g="' + g + '" aria-pressed="' + (w.gender === g) + '"><span class="ck">✓</span>' +
      sprite(AVATARS[g][0], 5) + '<span class="nm">' + t('wizard.gender.' + g) + '</span></button>';
    return wizardTop(2) + '<h1 class="pf t-xl center mb">' + t('wizard.gender.title') + '</h1><div class="picks c2">' + opt('F') + opt('M') + '</div>' +
      '<p class="sub center mt">' + t('wizard.gender.note') + '</p>' + next();
  },
  3(w, next) {
    // T5 · full customization when the composer works; the 3 ready-made looks otherwise
    if (Looks.ready) {
      if (!ui.lookEdit || ui.lookEdit.owner !== w) {
        ui.lookEdit = { owner: w, look: w.look, gender: w.gender, tab: 'hair', onChange: e => { w.look = e.look; if (e.avatar) w.avatar = e.avatar; } };
      }
      return wizardTop(3) + '<h1 class="pf t-xl center mb">' + t('look.title') + '</h1>' + lookEditor(ui.lookEdit) + next();
    }
    const opt = (a, i) => '<button class="pick" data-act="wizard-avatar" data-a="' + a + '" aria-pressed="' + (w.avatar === a) + '" aria-label="' +
      t('wizard.look.option', { n: i + 1 }) + '"><span class="ck">✓</span>' + sprite(a, 3) + '</button>';
    return wizardTop(3) + '<h1 class="pf t-xl center">' + t('wizard.look.title') + '</h1>' +
      '<div class="lookbig">' + avatarFigure(wizardDraft(w), 8) + '</div><div class="picks c3">' + AVATARS[w.gender].map(opt).join('') + '</div>' + next();
  },
  4(w, next) {
    const opt = id => '<button class="pick petpick" data-act="wizard-pet" data-p="' + id + '" aria-pressed="' + (w.pet === id) + '"><span class="ck">✓</span>' +
      sprite(id, 4) + '<span class="tx"><span class="nm">' + t('pet.' + id) + '</span><br><span class="ds">' + t('personality.' + id) + '</span></span></button>';
    return wizardTop(4) + '<h1 class="pf t-xl center mb">' + t('wizard.pet.title') + '</h1>' +
      '<div class="picks c3p">' + PETS.filter(p => p.starter).map(p => opt(p.id)).join('') + '</div>' +
      '<p class="sub center mt">' + t('wizard.pet.more') + '</p>' + next(t('wizard.pet.go'));
  },
};
SCREENS.wizard = {
  render() {
    const w = ui.wizard;
    if (!w) return '';
    const next = label => '<div class="grow"></div><button class="btn teal" data-act="wizard-next"' + (wizardStepValid(w) ? '' : ' disabled') + '>' +
      (label || t('common.next')) + '</button>';
    if (WIZARD_STEPS[w.step]) return '<div class="page">' + WIZARD_STEPS[w.step](w, next) + '</div>';
    // T7 · confirmation: character and pet together, counters at zero
    return '<div class="page ctr"><div class="topbar" style="width:100%"><button class="ibtn" data-act="wizard-back" aria-label="' + t('common.back') + '">‹</button></div>' +
      '<h1 class="pf t-xl mb">' + t('wizard.done.title', { name: esc(Engine.validateName(S, w.name).value) }) + '</h1>' + houseScene(wizardDraft(w)) +
      '<div class="counters"><span class="pill">' + sprite('star') + ' 0</span><span class="pill">' + sprite('fire') + ' 0</span><span class="pill">' +
      sprite('heart') + ' ' + t('friendship.level', { n: 1 }) + '</span></div>' +
      '<p class="b">' + t('wizard.done.text', { pet: petWithArticle(w.pet) }) + '</p><div class="grow"></div>' +
      '<button class="btn gold" data-act="wizard-finish">' + t('wizard.done.go') + '</button></div>';
  },
  after() {
    const input = $('#wizard-name');
    if (!input) return;
    input.focus();
    input.addEventListener('input', () => {
      ui.wizard.name = input.value;
      const v = Engine.validateName(S, input.value);
      $('#wizard-name-msg').innerHTML = input.value ? nameMessage(v) : '';
      $('#wizard-name-n').textContent = v.value.length + '/' + RULES.nameMax;
      $('[data-act="wizard-next"]').disabled = !v.ok;
    });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') ACTIONS['wizard-next'](); });
  },
};
/** After creating: without a PIN go to the parents' setup (RF-PER-04); otherwise open the house. */
function afterProfileCreated(P) {
  if (ui.setup && ui.setup.onboarding) return go('setup'); // a new family: back to the kids list
  if (!S.pinHash) { ui.setup = { profileId: P.id, step: 'intro' }; go('setup'); }
  else openProfile(P.id);
}
