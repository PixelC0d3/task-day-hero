'use strict';
/* Parents' secret: 4-digit PIN and security answer (RN-20, RF-PER-04). */

Engine.isValidPin = pin => /^\d{4}$/.test(pin);

Engine.setPin = async function (S, pin) {
  if (!Engine.isValidPin(pin)) throw new Error('invalid PIN');
  S.pinSalt = Crypto.salt();
  S.pinHash = await Crypto.hash(pin, S.pinSalt);
  S.pinFails = 0;
  S.pinLockUntil = 0;
};
Engine.pinMatches = async (S, pin) => !!S.pinHash && (await Crypto.hash(pin, S.pinSalt)) === S.pinHash;

Engine.setSecurityQuestion = async function (S, question, answer) {
  S.securityQuestion = question;
  S.securityAnswerHash = await Crypto.hash(Crypto.normalizeAnswer(answer), S.pinSalt || '');
};
Engine.answerMatches = async (S, answer) =>
  !!S.securityAnswerHash && (await Crypto.hash(Crypto.normalizeAnswer(answer), S.pinSalt || '')) === S.securityAnswerHash;

/* ---------- PIN entry with lockout (RF-PAI-01, RN-20) ---------- */
/** Seconds left in the lockout (real time, so changing the clock does not help). */
Engine.pinLockSeconds = S => Math.max(0, Math.ceil(((S.pinLockUntil || 0) - Date.now()) / 1000));
/** Checks a PIN; 3 wrong in a row lock the keypad for 60 s. Returns { ok, locked, left }. */
Engine.tryPin = async function (S, pin) {
  if (Engine.pinLockSeconds(S)) return { ok: false, locked: true, left: 0 };
  if (await Engine.pinMatches(S, pin)) { S.pinFails = 0; return { ok: true }; }
  S.pinFails = (S.pinFails || 0) + 1;
  if (S.pinFails >= RULES.pinFailLimit) {
    S.pinFails = 0;
    S.pinLockUntil = Date.now() + RULES.pinLockSeconds * 1000;
    return { ok: false, locked: true, left: 0 };
  }
  return { ok: false, locked: false, left: RULES.pinFailLimit - S.pinFails };
};
