'use strict';
/* Game rules engine. Pure functions over the saved state S (no DOM), tested in tests/.
 * Each engine/*.js file adds methods to this namespace. */

const Engine = {};

/* ---------- profiles (RF-PER-02, RF-PER-03, RN-21) ---------- */
Engine.profile = (S, id) => S.profiles.find(p => p.id === id) || null;
/** Online family: only the device that hosts a kid runs the game for them (see Sync); without it, every profile is here. */
Engine.hosts = (S, P) => !S.cloud || !S.cloud.mirrors.includes(P.id);
Engine.canAddProfile = S => S.profiles.length < RULES.maxProfiles;
/** RF-PER-10: the name of the family, optional. Returns what was kept. */
Engine.setFamilyName = (S, name) => (S.familyName = String(name || '').replace(/\s+/g, ' ').trim().slice(0, RULES.familyNameMax).trim());

/** RF-PER-03: 1 to RULES.nameMax characters, letters (accents allowed) and spaces. A repeated name is allowed with a warning. */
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

/* ---------- managing profiles (RF-PER-06) ---------- */
Engine.renameProfile = (S, id, name) => {
  const P = Engine.profile(S, id);
  const v = Engine.validateName(S, name, id);
  if (P && v.ok) P.name = v.value;
  return v;
};
/** Removes the profile and all its progress (history, credits). Tasks stay for the other profiles. */
Engine.removeProfile = (S, id) => {
  const i = S.profiles.findIndex(p => p.id === id);
  if (i < 0) return false;
  S.profiles.splice(i, 1);
  for (const tk of S.tasks) tk.profiles = tk.profiles.filter(p => p !== id);
  S.log = S.log.filter(e => e.profile !== id);
  S.credits = S.credits.filter(c => c.profile !== id);
  return true;
};
/** Test mode: back to the start, keeping name, gender and look (RF-DEV-02). */
Engine.resetProfile = (S, id) => {
  const i = S.profiles.findIndex(p => p.id === id);
  if (i < 0) return null;
  const old = S.profiles[i];
  const starter = PET[old.activePet] && PET[old.activePet].starter ? old.activePet : 'capi';
  S.profiles[i] = normalizeProfile({ id, name: old.name, gender: old.gender, avatar: old.avatar, look: old.look, activePet: starter, createdAt: Dates.stamp() });
  S.log = S.log.filter(e => e.profile !== id);
  S.credits = S.credits.filter(c => c.profile !== id);
  return S.profiles[i];
};
/** RF-PER-07: gender and look can change later; progress, items and pets stay. */
Engine.setLook = (S, id, { gender, avatar, look }) => {
  const P = Engine.profile(S, id);
  if (!P || (gender !== 'F' && gender !== 'M')) return false;
  P.gender = gender;
  if (avatar && LOOK_PRESETS[avatar]) P.avatar = avatar;
  P.look = normalizeLook(look || P.look, P.avatar);
  return true;
};
