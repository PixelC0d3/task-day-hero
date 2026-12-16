'use strict';
/* Tasks: packs, today's list, day goal, "Done!" and approval (RF-TAR-*, RF-APR-*, RN-02..RN-05). */

/* ---------- packs (RF-TAR-02) ---------- */
/** RN-21: returns the first {profileId, weekday} that would exceed 20 tasks per day, or null. */
Engine.dayOverflow = function (S, profileIds, days, ignoreTaskId, extraCount) {
  for (const pid of profileIds) for (const d of days) {
    const n = S.tasks.filter(tk => tk.id !== ignoreTaskId && tk.profiles.includes(pid) && tk.days.includes(d)).length + (extraCount || 1);
    if (n > RULES.maxTasksPerDay) return { pid, day: d };
  }
  return null;
};
Engine.importPack = function (S, packId, profileIds) {
  const pack = TASK_PACKS[packId];
  if (!pack || !profileIds.length) throw new Error('unknown pack');
  if (Engine.dayOverflow(S, profileIds, PACK_DAYS, null, pack.length)) throw new Error('limit');
  let order = S.tasks.reduce((m, tk) => Math.max(m, tk.order), -1);
  const made = pack.map(([icon, key, stars]) => ({
    id: makeId('t'), title: t(key), icon, stars, days: PACK_DAYS.slice(), profiles: profileIds.slice(), required: true, trusted: false, order: ++order,
  }));
  S.tasks.push(...made);
  return made;
};

/* ---------- today's tasks and the day goal (RF-TAR-03, RF-TAR-06, RN-04, RN-05) ---------- */
Engine.restDays = (S, P) => (P && Array.isArray(P.restDays) ? P.restDays : S.settings.restDays);
Engine.isRestDay = (S, P, date) => Engine.restDays(S, P).includes(Dates.weekday(date));
/** Tasks of the profile on that weekday, in the parents' order. */
Engine.tasksFor = (S, P, date) => {
  const wd = Dates.weekday(date);
  return S.tasks.filter(tk => tk.profiles.includes(P.id) && tk.days.includes(wd)).sort((a, b) => a.order - b.order);
};
Engine.entryFor = (S, profileId, taskId, date) => S.log.find(e => e.profile === profileId && e.task === taskId && e.date === date) || null;
/** RF-SEQ-01: a new goal setting is valid from the day after the change. */
Engine.goalSetting = (S, date) => (S.settings.dayGoalFrom && date < S.settings.dayGoalFrom ? S.settings.dayGoalPrev : S.settings.dayGoal);
/** Day summary: required tasks, goal (RN-04), on-time approvals, neutral day (RN-05). */
Engine.dayInfo = (S, P, date) => {
  const required = Engine.tasksFor(S, P, date).filter(tk => tk.required);
  const rest = Engine.isRestDay(S, P, date);
  const total = required.length;
  const setting = Engine.goalSetting(S, date);
  const goal = setting === 'all' ? total : Math.min(Number(setting) || total, total);
  const approved = S.log.filter(e => e.profile === P.id && e.date === date && e.status === 'approved' && e.required && e.onTime).length;
  const neutral = rest || total === 0;
  return { required, total, goal, approved, rest, neutral, complete: !neutral && approved >= goal };
};
/** Task state for the kid: todo, waiting, approved or retry. */
Engine.taskState = (S, P, tk, date) => {
  const e = Engine.entryFor(S, P.id, tk.id, date);
  if (!e) return { state: 'todo', entry: null };
  const map = { done: 'waiting', approved: 'approved', retry: 'retry' };
  return { state: map[e.status] || 'todo', entry: e };
};

/* ---------- stars (RF-PTS-01, RF-PTS-02, RN-03) ---------- */
/** Credits stars and records origin and value. Stars never go down. */
Engine.credit = (S, P, value, source, ref) => {
  value = Math.max(0, Math.round(value));
  if (!value) return 0;
  P.starsTotal += value;
  S.credits.push({ date: Dates.today(), at: Dates.stamp(), profile: P.id, source, value, ref: ref || null });
  Engine.checkPets(S, P); // RN-15: checked at every credit
  return value;
};
Engine.taskStars = (S, base) => Math.ceil(base * (S.settings.starMultiplier || 1));

/* ---------- marking and approving (RF-TAR-04, RF-TAR-05) ---------- */
/** Entries waiting for the parents (approval queue and the lock badge, RF-APR-05). */
Engine.pending = S => S.log.filter(e => e.status === 'done');

Engine.approve = (S, e) => {
  const P = Engine.profile(S, e.profile);
  if (!P || e.status !== 'done') return null;
  const now = Clock.now();
  e.status = 'approved';
  e.approvedAt = Dates.stamp(now);
  e.onTime = now < Dates.approvalDeadline(e.date);
  e.note = null;
  e.pet = P.activePet;
  P.stats.tasksApproved++;
  P.lastApprovedDate = Dates.today();
  // RF-APR-03, in this order: the task card, stars, friendship, then the day goal (bonus, box) and unlocks
  const card = Engine.celebrate(P, { type: 'task', date: e.date, task: e.task, title: e.title, icon: e.icon, stars: 0, pet: e.pet, praise: pick(PRAISES) });
  e.stars = card.stars = Engine.credit(S, P, Engine.taskStars(S, e.base), 'task', e.task);
  Engine.addFriendship(S, P, e.pet, FRIENDSHIP.perTask);
  if (e.onTime && e.required && Engine.dayInfo(S, P, e.date).complete) Engine.completeDay(S, P, e.date);
  return e;
};
/** "Done!": once per task per day per profile; a trusted task is approved right away. */
Engine.markDone = (S, P, taskId) => {
  const tk = S.tasks.find(x => x.id === taskId);
  const date = Dates.today();
  if (!tk || !Engine.tasksFor(S, P, date).includes(tk)) return null;
  let e = Engine.entryFor(S, P.id, tk.id, date);
  if (e && (e.status === 'done' || e.status === 'approved')) return null;
  if (!e) { e = { date, profile: P.id, task: tk.id }; S.log.push(e); }
  // the snapshot keeps the queue readable even if the task is edited or deleted later
  Object.assign(e, { status: 'done', markedAt: Dates.stamp(), approvedAt: null, stars: 0, title: tk.title, icon: tk.icon, base: tk.stars, required: !!tk.required, onTime: false, note: null });
  if (tk.trusted) Engine.approve(S, e);
  return e;
};
/** While waiting, the kid can undo "Done!". */
Engine.undoDone = (S, P, taskId) => {
  const e = Engine.entryFor(S, P.id, taskId, Dates.today());
  if (!e || e.status !== 'done') return false;
  S.log.splice(S.log.indexOf(e), 1);
  return true;
};
