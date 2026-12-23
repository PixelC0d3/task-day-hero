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

/* ---------- task templates (RF-TAR-02) ---------- */
const TEMPLATE = Object.fromEntries(TASK_TEMPLATES.map(x => [x.id, x]));
/** The task made from a template, if the family already has it (same title). */
Engine.templateTask = (S, id) => { const x = TEMPLATE[id]; return x ? S.tasks.find(tk => tk.title === t('tpl.' + id)) || null : null; };
/** True when every given profile already has the template. */
Engine.templateAdded = (S, id, profileIds) => { const tk = Engine.templateTask(S, id); return !!tk && profileIds.every(p => tk.profiles.includes(p)); };
/** Adds the ticked templates, each kid with their own: picks = { profile id: [template ids] }. A template the family already has
 * gets the missing kids instead of a copy. Throws { pid, day } when a kid would go over 20 tasks on a weekday (RN-21).
 * Returns how many tasks were added or got one more kid. */
Engine.addTemplates = (S, picks) => {
  const kids = S.profiles.map(P => P.id).filter(id => picks[id]);
  const plan = TASK_TEMPLATES.map(x => {
    const tk = Engine.templateTask(S, x.id);
    return { x, tk, pids: kids.filter(id => picks[id].includes(x.id) && !(tk && tk.profiles.includes(id))) };
  }).filter(p => p.pids.length);
  for (const pid of kids) for (let day = 0; day < 7; day++) {
    const now = S.tasks.filter(tk => tk.profiles.includes(pid) && tk.days.includes(day)).length;
    const extra = plan.filter(p => p.pids.includes(pid) && (p.tk ? p.tk.days : p.x.days).includes(day)).length;
    if (extra && now + extra > RULES.maxTasksPerDay) { const e = new Error('limit'); e.limit = { pid, day }; throw e; }
  }
  let order = S.tasks.reduce((m, tk) => Math.max(m, tk.order), -1);
  for (const p of plan) {
    if (p.tk) p.tk.profiles.push(...p.pids);
    else S.tasks.push({ id: makeId('t'), title: t('tpl.' + p.x.id), icon: p.x.icon, stars: p.x.stars, days: p.x.days.slice(), profiles: p.pids.slice(), required: true, trusted: false, order: ++order });
  }
  return plan.length;
};
/** Gives a task to one kid, or takes it away (RF-TAR-09). Returns { pid, day } when the kid would go over 20 tasks on a weekday
 * (RN-21) and then changes nothing; null when it is done. */
Engine.giveTask = (S, id, pid, on) => {
  const tk = S.tasks.find(x => x.id === id);
  if (!tk || !Engine.profile(S, pid) || tk.profiles.includes(pid) === !!on) return null;
  const over = on ? Engine.dayOverflow(S, [pid], tk.days, tk.id) : null;
  if (!over) tk.profiles = S.profiles.map(P => P.id).filter(x => (x === pid ? on : tk.profiles.includes(x)));
  return over;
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
/** Credits stars and records origin ('task' or 'day'; 'box' and 'duplicate' until 1.6.0) and value. Stars never go down. */
Engine.credit = (S, P, value, source, ref) => {
  value = Math.max(0, Math.round(value));
  if (!value) return 0;
  P.starsTotal += value;
  S.credits.push({ date: Dates.today(), at: Dates.stamp(), profile: P.id, source, value, ref: ref || null });
  Engine.feedPot(S, P, value, source); // RF-V1-02
  Engine.checkPets(S, P); // RN-15: checked at every credit
  Engine.checkAchievements(P);
  return value;
};
Engine.taskStars = (S, base) => Math.ceil(base * (S.settings.starMultiplier || 1));

/* ---------- marking and approving (RF-TAR-04, RF-TAR-05) ---------- */
/** Entries waiting for the parents (approval queue and the lock badge, RF-APR-05). */
Engine.pending = S => S.log.filter(e => e.status === 'done');

/** `at` (a stamp): when the parents approved, if it was on another device (online family) and arrives later. */
Engine.approve = (S, e, at) => {
  const P = Engine.profile(S, e.profile);
  if (!P || e.status !== 'done') return null;
  const now = at ? Dates.fromStamp(at) : Clock.now();
  e.status = 'approved';
  e.approvedAt = Dates.stamp(now);
  e.onTime = now < Dates.approvalDeadline(e.date);
  e.note = null;
  e.pet = P.activePet;
  P.stats.tasksApproved++;
  const missed = Engine.isMissing(S, P);
  P.lastApprovedDate = Dates.today();
  // RF-APR-03, in this order: the task card, stars, friendship, then the day goal (bonus, box) and unlocks
  const card = Engine.celebrate(P, { type: 'task', date: e.date, task: e.task, title: e.title, icon: e.icon, stars: 0, pet: e.pet, praise: pick(PRAISES) });
  e.stars = card.stars = Engine.credit(S, P, Engine.taskStars(S, e.base), 'task', e.task);
  Engine.addFriendship(S, P, e.pet, FRIENDSHIP.perTask);
  // RF-NIV-02. The card goes as the one of the friendship: an older version that opens this kid shows that one, and does not stop
  const got = Engine.addXp(P, e.pet, XP.perTask);
  if (got.up) Engine.celebrate(P, { type: 'level', pet: e.pet, level: Math.min(FRIENDSHIP.levels.length, got.up), xp: got.up, coins: got.coins, toys: got.toys });
  if (e.onTime && e.required && Engine.dayInfo(S, P, e.date).complete) Engine.completeDay(S, P, e.date);
  if (missed) Engine.celebrate(P, { type: 'party', pet: e.pet }); // RF-PET-08: the missing goes away with a party
  Engine.checkAchievements(P);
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

/* ---------- editing tasks (RF-TAR-01, RN-21) ---------- */
/** A new task: for one kid when the list of that kid is open, or for everyone. */
Engine.blankTask = (S, pid) => ({ id: null, title: '', icon: TASK_ICONS[0], stars: DIFFICULTY.medium, days: PACK_DAYS.slice(), profiles: Engine.profile(S, pid) ? [pid] : S.profiles.map(P => P.id), required: true, trusted: false });
/** Name 1–60, stars 1–50, at least 1 day and 1 profile, and at most 20 tasks per day per profile. */
Engine.validateTask = (S, d) => {
  const errors = {};
  const title = String(d.title || '').replace(/\s+/g, ' ').trim();
  if (!title) errors.title = 'empty';
  else if (title.length > RULES.taskTitleMax) errors.title = 'long';
  const stars = Math.round(Number(d.stars));
  if (!(stars >= RULES.taskStarsMin && stars <= RULES.taskStarsMax)) errors.stars = 'range';
  const days = [...new Set((d.days || []).map(Number))].filter(x => x >= 0 && x <= 6).sort();
  if (!days.length) errors.days = 'none';
  const profiles = (d.profiles || []).filter(id => Engine.profile(S, id));
  if (!profiles.length) errors.profiles = 'none';
  if (!errors.days && !errors.profiles) {
    const over = Engine.dayOverflow(S, profiles, days, d.id, 1);
    if (over) errors.limit = over;
  }
  return { ok: !Object.keys(errors).length, errors, value: { title, icon: d.icon || '⭐', stars, days, profiles, required: !!d.required, trusted: !!d.trusted } };
};
Engine.saveTask = (S, d) => {
  const v = Engine.validateTask(S, d);
  if (!v.ok) return v;
  let tk = d.id && S.tasks.find(x => x.id === d.id);
  if (tk) Object.assign(tk, v.value);
  else {
    tk = Object.assign({ id: makeId('t'), order: S.tasks.reduce((m, x) => Math.max(m, x.order), -1) + 1 }, v.value);
    S.tasks.push(tk);
  }
  v.task = tk;
  return v;
};
/** Deleting a task keeps the history and the stars already earned (log entries keep a snapshot). */
Engine.deleteTask = (S, id) => {
  const i = S.tasks.findIndex(x => x.id === id);
  if (i < 0) return false;
  S.tasks.splice(i, 1);
  return true;
};
/** Moves a task up (-1) or down (+1) in the parents' order. */
Engine.moveTask = (S, id, dir) => {
  const list = S.tasks.slice().sort((a, b) => a.order - b.order);
  list.forEach((x, i) => { x.order = i; });
  const i = list.findIndex(x => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return false;
  list[i].order = j;
  list[j].order = i;
  return true;
};

/* ---------- day goal and rest days (RF-SEQ-01, RF-PAI-02) ---------- */
/** A new goal is valid from tomorrow; today keeps the rule it started with. */
Engine.setDayGoal = (S, value) => {
  value = value === 'all' ? 'all' : Math.max(1, Math.min(RULES.maxTasksPerDay, Math.round(Number(value)) || 1));
  const today = Dates.today();
  if (Engine.goalSetting(S, Dates.add(today, 1)) === value) return false;
  S.settings.dayGoalPrev = Engine.goalSetting(S, today);
  S.settings.dayGoalFrom = Dates.add(today, 1);
  S.settings.dayGoal = value;
  return true;
};
Engine.setRestDays = (S, days) => { S.settings.restDays = [...new Set(days.map(Number))].filter(x => x >= 0 && x <= 6).sort(); };
/** RF-V1-05: a profile can have its own rest days (null = the family's). */
Engine.setProfileRestDays = (S, P, days) => {
  P.restDays = Array.isArray(days) ? [...new Set(days.map(Number))].filter(x => x >= 0 && x <= 6).sort() : null;
};
