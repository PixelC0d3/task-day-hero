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
