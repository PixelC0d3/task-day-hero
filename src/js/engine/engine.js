'use strict';
/* Game rules engine. Pure functions over the saved state S (no DOM), tested in tests/.
 * Each engine/*.js file adds methods to this namespace. */

const Engine = {};

/* ---------- profiles (RF-PER-02, RF-PER-03, RN-21) ---------- */
Engine.profile = (S, id) => S.profiles.find(p => p.id === id) || null;
Engine.canAddProfile = S => S.profiles.length < RULES.maxProfiles;

/** RF-PER-03: 1 to 12 characters, letters (accents allowed) and spaces. A repeated name is allowed with a warning. */
Engine.validateName = function (S, raw, exceptId) {
  const value = String(raw || '').replace(/\s+/g, ' ').trim();
  let code = null;
  if (!value) code = 'empty';
  else if (value.length > RULES.nameMax) code = 'long';
  else if (!/^[\p{L} ]+$/u.test(value)) code = 'chars';
  const lower = value.toLocaleLowerCase('pt-BR');
  const duplicate = !!value && S.profiles.some(p => p.id !== exceptId && p.name.toLocaleLowerCase('pt-BR') === lower);
  return { ok: !code, code, duplicate, value };
};

Engine.createProfile = function (S, { name, gender, avatar, look, pet }) {
  if (!Engine.canAddProfile(S)) throw new Error('profile limit');
  const v = Engine.validateName(S, name);
  if (!v.ok) throw new Error('invalid name');
  if (!PET[pet] || !PET[pet].starter) throw new Error('invalid starter pet');
  const P = normalizeProfile({ id: makeId('p'), name: v.value, gender, avatar, look: look || null, activePet: pet, createdAt: Dates.stamp() });
  S.profiles.push(P);
  return P;
};
