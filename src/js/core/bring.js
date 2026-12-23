'use strict';
/* A device that already has kids enters a family with the code (RF-PER-09): the kids go along with everything they have,
 * tasks included. The PIN, the rules and the pot become the family's.
 *   as = { [kid's id]: 'new', or the id of a kid already in the family: then the two become one }
 * This device only changes when the server has everything (Sync.enter gives back the new state), so a failure in the
 * middle loses nothing, and trying again does not add anything twice. */

const sameText = (a, b) => { const plain = s => String(s || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('pt-BR'); return plain(a) === plain(b); };
/** Closes the days before today without counting against the kid: from now on the tasks are other. */
function closePastDays(P) {
  for (let d = Dates.add(P.base.date, 1); d < Dates.today(); d = Dates.add(d, 1)) {
    if (P.days[d] === 'done') addStreakDay(P.base); else P.days[d] = 'rest';
    P.base.date = d;
  }
}
/** Two kids become one: Q stays, with the best of both. Stars, coins, food and counters add up, each only once:
 * Q.merged keeps how much of P already came. The same kid coming back (same id) adds nothing: the bigger number stays. */
function mergeKid(Q, P) {
  const back = Q.id === P.id, seen = (Q.merged || {})[P.id] || {}, now = {};
  const plus = (key, q, p) => { now[key] = Math.max(p || 0, seen[key] || 0); return back ? Math.max(q || 0, p || 0) : (q || 0) + now[key] - (seen[key] || 0); };
  const latest = (a, b) => (a && (!b || a > b) ? a : b || null);
  Q.starsTotal = plus('stars', Q.starsTotal, P.starsTotal);
  Q.coins = plus('coins', Q.coins, P.coins);
  for (const k of Object.keys(P.stats)) Q.stats[k] = plus(k, Q.stats[k], P.stats[k]);
  for (const [id, n] of Object.entries(P.inventory)) Q.inventory[id] = ITEM[id].type === 'treat' ? plus(id, Q.inventory[id], n) : 1;
  Object.assign(Q.collected, P.collected);
  for (const [id, p] of Object.entries(P.pets)) {
    const q = Q.pets[id] || p;
    Q.pets[id] = { friendship: Math.max(q.friendship, p.friendship), xp: Math.max(q.xp, p.xp), unlockedAt: q.unlockedAt < p.unlockedAt ? q.unlockedAt : p.unlockedAt,
      exclusiveGiven: q.exclusiveGiven || p.exclusiveGiven, home: p.home.items.length || !q.home.items.length ? p.home : q.home };
  }
  // the better streak goes on, and a day done on either side is done
  const [best, other] = P.streak > Q.streak ? [P, Q] : [Q, P], days = Object.assign({}, other.days, best.days);
  for (const d of Object.keys(other.days)) if (other.days[d] === 'done') days[d] = 'done';
  Object.assign(Q, { base: Object.assign({}, best.base), days, bestStreak: Math.max(P.bestStreak, Q.bestStreak) });
  Engine.recompute(Q);
  for (const k of ['pendingBoxes', 'celebrations', 'vouchers']) Q[k] = P[k].concat(back && k !== 'vouchers' ? [] : Q[k].filter(x => !P[k].some(y => y.id === x.id)));
  for (const [id, day] of Object.entries(P.achievements)) if (!Q.achievements[id] || day < Q.achievements[id]) Q.achievements[id] = day;
  for (const [id, day] of Object.entries(P.petCare)) Q.petCare[id] = latest(day, Q.petCare[id]);
  Q.games = Object.assign({}, Q.games);
  for (const [id, v] of Object.entries(P.games || {})) {
    const q = Q.games[id];
    Q.games[id] = q == null ? v : typeof v === 'object' ? (v.w > q.w ? v : q) : id.startsWith('memory') ? Math.min(q, v) : Math.max(q, v);
  }
  // how the kid looks and plays is what is on the kid's device; the name and the rest days are the family's
  for (const k of ['gender', 'avatar', 'look', 'activePet', 'equipped', 'coinDay', 'parkDay', 'lastBox']) Q[k] = P[k];
  for (const k of ['lastPetCareDate', 'lastApprovedDate']) Q[k] = latest(P[k], Q[k]);
  Q.tutorialDone = Q.tutorialDone || P.tutorialDone;
  if (P.createdAt < Q.createdAt) Q.createdAt = P.createdAt;
  Q.merged = Object.assign({}, Q.merged, { [P.id]: now });
}

Object.assign(Sync, {
  /** Who each kid of this device probably is in the family: the same kid coming back, one with the same name, or a new one. */
  guess(S, F) {
    const as = {}, free = () => F.profiles.filter(Q => !Object.values(as).includes(Q.id));
    for (const P of S.profiles) if (Engine.profile(F, P.id)) as[P.id] = P.id;
    for (const P of S.profiles) if (!as[P.id]) as[P.id] = (free().find(Q => sameText(Q.name, P.name)) || { id: 'new' }).id;
    return as;
  },
  /** Why they cannot enter this way: 'full' (RN-21), 'twice' (two kids of this device as the same one), or null. */
  bringError(S, F, as) {
    const old = S.profiles.map(P => as[P.id]).filter(id => Engine.profile(F, id));
    if (new Set(old).size < old.length) return 'twice';
    return F.profiles.length + S.profiles.length - old.length > RULES.maxProfiles ? 'full' : null;
  },
  /** What belongs to the device, not to the family. */
  keepDevice(S, F) {
    for (const k of ['sound', 'music', 'lang']) F.settings[k] = S.settings[k];
  },
  /** Puts the kids of S in the family F (the state that Sync.join gives, with every kid hosted elsewhere). */
  bring(S, F, as) {
    const rank = { approved: 3, done: 2, retry: 1 };
    Sync.keepDevice(S, F);
    Object.assign(F, { deviceMode: S.deviceMode || null, lastBackupAt: S.lastBackupAt, lastSeenDate: S.lastSeenDate });
    for (const r of S.rewards) if (!F.rewards.some(x => sameText(x.text, r.text))) F.rewards.push(clone(r));
    for (const P of clone(S.profiles)) {
      const from = P.id, id = Engine.profile(F, as[from]) ? as[from] : from, Q = Engine.profile(F, id), to = {};
      closePastDays(P);
      if (Q) { Sync.claim(F, id); closePastDays(Q); mergeKid(Q, P); }
      else { P.potRound = F.pot.done ? F.pot.round : null; F.profiles.push(P); }
      // the kid's tasks come too: one the family already has (same name) gets the kid, the others are added
      for (const tk of S.tasks.filter(x => x.profiles.includes(from)).sort((a, b) => a.order - b.order)) {
        const fits = x => !Engine.dayOverflow(F, [id], x.days, x.id, 1); // RN-21
        let at = F.tasks.find(x => x.id === tk.id) || F.tasks.find(x => sameText(x.title, tk.title));
        if (!at && fits(tk)) F.tasks.push(at = Object.assign(clone(tk), { profiles: [], order: F.tasks.reduce((m, x) => Math.max(m, x.order), -1) + 1 }));
        if (!at) continue;
        if (!at.profiles.includes(id) && fits(at)) at.profiles.push(id);
        to[tk.id] = at.id;
      }
      for (const x of S.log) {
        if (x.profile !== from) continue;
        const e = Object.assign(clone(x), { profile: id, task: to[x.task] || x.task });
        const i = F.log.findIndex(y => y.profile === id && y.task === e.task && y.date === e.date);
        if (i < 0) F.log.push(e); else if (rank[e.status] > rank[F.log[i].status]) F.log[i] = e;
      }
      const mark = c => [c.at, c.source, c.value, c.ref].join(), had = new Set(F.credits.filter(c => c.profile === id).map(mark));
      for (const c of S.credits) if (c.profile === from && !had.has(mark(c))) F.credits.push(Object.assign(clone(c), { profile: id }));
    }
  },
  /** Enters the family with this device's kids. Returns { ok, S: the new state } or { error }; S itself does not change. */
  async enter(S, code, role, as) {
    for (let i = 0; i < Sync.ATTEMPTS; i++) {
      const joined = await Sync.join(code, role);
      if (!joined.ok) return joined;
      const F = joined.S, error = Sync.bringError(S, F, as);
      if (error) return { error };
      Sync.bring(S, F, as);
      F.cloud.bringing = true;
      const r = await Sync.run(F);
      if (r.offline) return { error: 'offline' };
      // a newer copy of a kid came in while writing (Sync.receive turns it off): that copy has nothing of ours, start again
      const done = F.cloud.bringing && !F.cloud.error && !Sync.outgoing(F).length;
      delete F.cloud.bringing;
      if (done) return { ok: true, S: F };
    }
    return { error: 'server' };
  },
});
