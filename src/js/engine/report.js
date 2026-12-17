'use strict';
/* Parents' report (RF-PAI-06): tasks per day, days of the streak, weekdays, tasks and kids over a period.
 * "Planned" tasks of a past day come from today's schedule, plus any task with an entry that day,
 * so a task deleted later still counts. Rates only use finished days (today is still going on). */

/** Numbers of the profiles `ids` from `from` to `to` (YYYY-MM-DD, `to` at most today). */
Engine.report = (S, ids, from, to) => {
  const today = Dates.today();
  if (to > today) to = today;
  const kids = S.profiles.filter(P => ids.includes(P.id));
  const entries = new Map(); // "profile|date" → log entries
  for (const e of S.log) {
    if (e.date < from || e.date > to || !ids.includes(e.profile)) continue;
    const k = e.profile + '|' + e.date;
    if (!entries.has(k)) entries.set(k, []);
    entries.get(k).push(e);
  }
  const days = [];
  for (let d = from; d <= to; d = Dates.add(d, 1)) days.push({ date: d, done: 0, planned: 0 });
  const weekdays = [0, 1, 2, 3, 4, 5, 6].map(wd => ({ wd, done: 0, planned: 0, rate: null }));
  const tasks = new Map();
  const totals = { done: 0, waiting: 0, retry: 0, stars: 0, closedDone: 0, closedPlanned: 0, rate: null, daysDone: 0, daysMissed: 0, daysShield: 0, daysRest: 0 };
  const rate = (a, b) => (b ? Math.min(1, a / b) : null);

  const out = kids.map(P => {
    const kid = { profile: P, done: 0, closedDone: 0, closedPlanned: 0, rate: null, stars: 0, status: {} };
    const start = String(P.createdAt || from).slice(0, 10);
    for (const day of days) {
      const d = day.date;
      if (d < start) continue;
      const list = entries.get(P.id + '|' + d) || [];
      const plan = new Map();
      if (!Engine.isRestDay(S, P, d)) for (const tk of Engine.tasksFor(S, P, d)) plan.set(tk.id, tk);
      for (const e of list) if (!plan.has(e.task)) plan.set(e.task, S.tasks.find(tk => tk.id === e.task) || { id: e.task, title: e.title, icon: e.icon });
      const done = new Set(list.filter(e => e.status === 'approved').map(e => e.task));
      day.done += done.size;
      day.planned += plan.size;
      kid.done += done.size;
      totals.waiting += list.filter(e => e.status === 'done').length;
      totals.retry += list.filter(e => e.retryAt).length;
      const st = Engine.dayStatus(S, P, d);
      kid.status[d] = st;
      if (d === today) continue;
      if (st === 'done') totals.daysDone++;
      else if (st === 'missed') totals.daysMissed++;
      else if (st === 'shield') totals.daysShield++;
      else if (st === 'rest') totals.daysRest++;
      kid.closedDone += done.size;
      kid.closedPlanned += plan.size;
      const w = weekdays[Dates.weekday(d)];
      w.done += done.size;
      w.planned += plan.size;
      for (const tk of plan.values()) {
        if (!tasks.has(tk.id)) tasks.set(tk.id, { id: tk.id, title: tk.title, icon: tk.icon, done: 0, planned: 0, rate: null });
        const r = tasks.get(tk.id);
        r.planned++;
        if (done.has(tk.id)) r.done++;
      }
    }
    kid.stars = S.credits.filter(c => c.profile === P.id && c.date >= from && c.date <= to).reduce((n, c) => n + c.value, 0);
    kid.rate = rate(kid.closedDone, kid.closedPlanned);
    totals.done += kid.done;
    totals.stars += kid.stars;
    totals.closedDone += kid.closedDone;
    totals.closedPlanned += kid.closedPlanned;
    return kid;
  });
  totals.rate = rate(totals.closedDone, totals.closedPlanned);
  for (const w of weekdays) w.rate = rate(w.done, w.planned);
  const taskList = [...tasks.values()];
  for (const r of taskList) r.rate = rate(r.done, r.planned);
  taskList.sort((a, b) => b.rate - a.rate || b.planned - a.planned || a.title.localeCompare(b.title));
  return { from, to, days, kids: out, weekdays, tasks: taskList, totals };
};
