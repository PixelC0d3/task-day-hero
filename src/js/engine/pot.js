'use strict';
/* Family pot (RF-V1-02): one shared goal for all the kids, no ranking. The stars of tasks and day bonuses
 * fill it (boxes and duplicates do not); when it is full everybody gets the prize the parents chose. */

/** The parents start a pot with a goal from RULES.potGoals and the prize text. */
Engine.startPot = (S, goal, prize) => {
  const text = String(prize || '').replace(/\s+/g, ' ').trim();
  if (!RULES.potGoals.includes(Number(goal)) || !text || text.length > RULES.rewardTextMax) return false;
  Object.assign(S.pot, { active: true, goal: Number(goal), prize: text, progress: 0, round: (S.pot.round || 0) + 1, done: false, doneAt: null, by: {} });
  return true;
};
/** Called at every credit. Returns the stars that went into the pot. */
Engine.feedPot = (S, P, value, source) => {
  const pot = S.pot;
  if (!pot || !pot.active || pot.done || value <= 0 || (source !== 'task' && source !== 'day')) return 0;
  const add = Math.min(value, pot.goal - pot.progress);
  pot.progress += add;
  pot.by[P.id] = (pot.by[P.id] || 0) + add;
  if (pot.progress >= pot.goal) {
    pot.done = true;
    pot.doneAt = Dates.stamp();
    // every kid sees the party when their house opens
    for (const Q of S.profiles) { Engine.celebrate(Q, { type: 'pot', prize: pot.prize, round: pot.round }); Q.potRound = pot.round; }
  }
  return add;
};
/** The parents gave the prize: the pot closes and a new one can start. */
Engine.deliverPot = S => {
  if (!S.pot.active || !S.pot.done) return false;
  S.pot.last = { prize: S.pot.prize, goal: S.pot.goal, doneAt: S.pot.doneAt, deliveredAt: Dates.stamp() };
  Object.assign(S.pot, { active: false, done: false, progress: 0, by: {} });
  return true;
};
/** Cancel: the kids keep all their stars, only the pot goes back to zero. */
Engine.cancelPot = S => {
  if (!S.pot.active) return false;
  Object.assign(S.pot, { active: false, done: false, progress: 0, by: {} });
  return true;
};
/** "Who helped": the stars each current kid put in the pot. */
Engine.potShares = S => S.profiles.map(P => ({ P, stars: S.pot.by[P.id] || 0 }));
