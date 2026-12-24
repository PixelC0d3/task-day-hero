'use strict';
/* T3–T7 · Character creation in 4 steps + confirmation (RF-PER-02, RF-PER-03). */

function wizardTop(n, title, text, big) {
  return '<div class="topbar"><button class="ibtn" data-act="wizard-back" data-back aria-label="' + t('common.back') + '">' + icon('back') + '</button><div class="grow">' + stepsBar(n) + '</div></div>' +
    (title ? capiHead(title, text, big) : '');
}
/** Capi shows the way while there is no player yet. */
const capiHead = (title, text, big) => kidHead({ activePet: 'capi', equipped: {} }, 'backyard', title, text, null, big);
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
  if (!v.ok) return '<span class="err">' + t('wizard.name.' + v.code, { n: RULES.nameMax }) + '</span>';
  return v.duplicate ? '<span class="warnmsg">' + t('wizard.name.dup') + '</span>' : '<span class="okmsg">' + t('wizard.name.ok') + '</span>';
}
/** Draft profile used to preview the character while it is being created. */
function wizardDraft(w) { return { avatar: w.avatar, look: w.look || null, gender: w.gender, activePet: w.pet, equipped: {} }; }

const WIZARD_STEPS = {
  1(w) {
    const v = Engine.validateName(S, w.name);
    return wizardTop(1, t('wizard.name.title'), t('wizard.hi'), 1) +
      '<input id="wizard-name" class="bigin" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next" placeholder="' +
      t('wizard.name.placeholder') + '" value="' + esc(w.name) + '" aria-label="' + t('wizard.name.title') + '" aria-describedby="wizard-name-msg">' +
      '<div class="row between mt"><span id="wizard-name-msg" aria-live="polite">' + (w.name ? nameMessage(v) : '') + '</span><span class="sub b" id="wizard-name-n">' +
      v.value.length + '/' + RULES.nameMax + '</span></div>';
  },
  2(w) {
    const opt = g => choiceCard('<span class="plate ' + g + '">' + avatarFigure({ name: g, look: w.gender === g ? w.look : LOOK_PRESETS[AVATARS[g][0]] }, 'var(--ps)', { state: w.gender === g ? 'cheer' : 'idle' }) + '</span>',
      t('wizard.gender.' + g), '', 'data-act="wizard-gender" data-g="' + g + '"', w.gender === g);
    return wizardTop(2, t('wizard.gender.title'), t('wizard.gender.note'), 2) + '<div class="choices two">' + opt('F') + opt('M') + '</div>';
  },
  3(w) {
    if (!ui.lookEdit || ui.lookEdit.owner !== w) {
      ui.lookEdit = { owner: w, look: w.look, gender: w.gender, tab: 'ready', onChange: e => { w.look = e.look; if (e.avatar) w.avatar = e.avatar; } };
    }
    return wizardTop(3) + '<h1 class="pf t-l center mb">' + t('look.title') + '</h1>' + lookEditor(ui.lookEdit);
  },
  4(w) {
    const opt = ({ id }) => choiceCard(petPlate(id, petFigure(id, null, 'var(--ps)', '', w.pet === id ? 'happy' : 'idle')), t('pet.' + id), t('personality.' + id), 'data-act="wizard-pet" data-p="' + id + '"', w.pet === id);
    return wizardTop(4, t('wizard.pet.title'), t('wizard.pet.more')) + '<div class="choices three">' + PETS.filter(p => p.starter).map(opt).join('') + '</div>';
  },
};
SCREENS.wizard = {
  render() {
    const w = ui.wizard;
    if (!w) return '';
    const foot = (act, label, off, cls) => '<div class="grow"></div><div class="foot"><button class="btn ' + (cls || 'teal') + '" data-act="' + act + '"' + (off ? ' disabled' : '') + '>' + label + '</button></div>';
    if (WIZARD_STEPS[w.step]) return '<div class="page">' + WIZARD_STEPS[w.step](w) + foot('wizard-next', t(w.step === 4 ? 'wizard.pet.go' : 'common.next'), !wizardStepValid(w)) + '</div>';
    // T7 · confirmation: character and pet together, counters at zero
    return '<div class="page ctr">' + wizardTop(4) + '<div class="grow"></div><h1 class="pf t-l mb">' + t('wizard.done.title', { name: esc(Engine.validateName(S, w.name).value) }) + '</h1>' + houseScene(wizardDraft(w), { cls: 'framed' }) +
      '<div class="row ctr mt"><span class="pill">' + icon('star_s') + '0</span><span class="pill">' + icon('fire_s') + '0</span><span class="pill">' + icon('heart_s') + t('friendship.level', { n: 1 }) + '</span></div>' +
      '<p class="b mt">' + t('wizard.done.text', { pet: petWithArticle(w.pet) }) + '</p>' + foot('wizard-finish', t('wizard.done.go'), false, 'gold') + '</div>';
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
