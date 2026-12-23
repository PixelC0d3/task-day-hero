'use strict';
/* Progress after an approval: day goal → streak, shields, record, day bonus and a box; pet unlocks; friendship;
 * the kid's celebration queue; and the processing of past days (RF-APR-03, RF-SEQ-*, RF-CX-01, RF-PET-01, RN-06..RN-09, RN-15, RN-19).
 *
 * The streak is a fold over the days. P.base = { date, streak, shields } is the last finalized day and never changes again.
 * P.days[date] is 'done' (goal met, may still be after base), or for finalized days 'rest', 'shield' or 'missed'.
 * Days after base only count when 'done', so a late approval (until 12:00 of D+1) can still complete day D. */

/* ---------- boxes (RN-09) ---------- */
Engine.tierFor = streak => TIERS.reduce((best, x) => (streak >= x.minStreak ? x : best), TIERS[0]);
Engine.nextTier = streak => TIERS.find(x => x.minStreak > streak) || null;
/** RN-14: the box of these streaks also brings a voucher (7, 14, 21, 30, then every 30). */
Engine.isVoucherMilestone = n => VOUCHER_MILESTONES.includes(n) || (n > VOUCHER_MILESTONES[VOUCHER_MILESTONES.length - 1] && n % VOUCHER_EVERY === 0);

/* ---------- streak (RN-06 to RN-08) ---------- */
function addStreakDay(acc) {
  acc.streak++;
  if (acc.streak % RULES.shieldEvery === 0 && acc.shields < RULES.maxShields) acc.shields++;
}
/** Streak and shields after the fold, up to `upTo` (inclusive) or all days. */
Engine.fold = (P, upTo) => {
  const acc = { streak: P.base.streak, shields: P.base.shields, best: P.base.streak };
  for (const d of Object.keys(P.days).sort()) {
    if (d <= P.base.date || (upTo && d > upTo) || P.days[d] !== 'done') continue;
    addStreakDay(acc);
    acc.best = Math.max(acc.best, acc.streak);
  }
  return acc;
};
Engine.recompute = P => {
  const f = Engine.fold(P);
  P.streak = f.streak;
  P.shields = f.shields;
  P.bestStreak = Math.max(P.bestStreak, f.best); // RN-08: the record never goes down
};

/* ---------- celebrations (RF-APR-03) ---------- */
/* Modal celebrations show in this order when the profile opens; notices (reset, shield, shop) are banners on the house. */
const CELEBRATION_ORDER = { task: 0, tasks: 0, day: 1, pet: 2, level: 3, exclusive: 3, party: 4, pot: 5, trophy: 6 };
const NOTICE_TYPES = ['reset', 'shield', 'shop'];
Engine.celebrate = (P, c) => {
  c.id = makeId('c');
  c.at = Dates.stamp();
  P.celebrations.push(c);
  return c;
};
/** Takes the modal celebrations out of the profile, sorted and grouped (more than N tasks → one card). */
Engine.takeCelebrations = P => {
  const list = P.celebrations.filter(c => !NOTICE_TYPES.includes(c.type));
  if (!list.length) return [];
  P.celebrations = P.celebrations.filter(c => NOTICE_TYPES.includes(c.type));
  const tasks = list.filter(c => c.type === 'task');
  const trophies = list.filter(c => c.type === 'trophy');
  let out = list.filter(c => c.type !== 'task' && c.type !== 'trophy');
  // all the achievements earned meanwhile in one card (RF-V1-03)
  if (trophies.length) out.push(Object.assign(trophies[0], { ids: [].concat(...trophies.map(c => c.ids)) }));
  if (tasks.length > RULES.groupCelebrationsAbove) {
    out.push({ id: makeId('c'), type: 'tasks', count: tasks.length, stars: tasks.reduce((s, c) => s + c.stars, 0), pet: tasks[tasks.length - 1].pet });
  } else out = tasks.concat(out);
  return out.sort((a, b) => CELEBRATION_ORDER[a.type] - CELEBRATION_ORDER[b.type]);
};
Engine.notices = P => P.celebrations.filter(c => NOTICE_TYPES.includes(c.type));
Engine.dismissNotice = (P, id) => { P.celebrations = P.celebrations.filter(c => c.id !== id); };

/* ---------- achievements (RF-V1-03) ---------- */
/** Gives the achievements reached (once each) and makes one 'trophy' card for them. Cheap: called after every change. */
Engine.checkAchievements = P => {
  const got = ACHIEVEMENTS.filter(a => !P.achievements[a.id] && a.value(P) >= a.goal).map(a => a.id);
  if (!got.length) return got;
  for (const id of got) P.achievements[id] = Dates.today();
  Engine.celebrate(P, { type: 'trophy', ids: got });
  return got;
};

/* ---------- pets (RF-PET-01, RN-15) and friendship (RN-16) ---------- */
Engine.petReady = (P, sp) => P.starsTotal >= sp.cost && (!sp.legendary || P.bestStreak >= RULES.legendaryStreak);
/** Checked after every credit: unlocks the pets whose threshold was reached, one scene each, in order. */
Engine.checkPets = (S, P) => {
  const got = [];
  for (const sp of PETS) {
    if (P.pets[sp.id] || !Engine.petReady(P, sp)) continue;
    P.pets[sp.id] = { friendship: 0, unlockedAt: Dates.today(), exclusiveGiven: false };
    Engine.celebrate(P, { type: 'pet', pet: sp.id });
    got.push(sp.id);
  }
  return got;
};
Engine.friendLevel = f => FRIENDSHIP.levels.filter(x => f >= x).length;
/** Adds friendship (it never goes down, max 100). Returns the points really added. */
Engine.addFriendship = (S, P, petId, n) => {
  const ps = P.pets[petId];
  if (!ps || n <= 0) return 0;
  const before = ps.friendship;
  ps.friendship = Math.min(FRIENDSHIP.max, before + n);
  const lvBefore = Engine.friendLevel(before);
  const lv = Engine.friendLevel(ps.friendship);
  if (lv > lvBefore) Engine.celebrate(P, { type: 'level', pet: petId, level: lv });
  // RF-PET-07: the pet's exclusive accessory when friendship reaches level 5
  if (lv >= FRIENDSHIP.levels.length && !ps.exclusiveGiven && PET[petId].exclusive) {
    const item = PET[petId].exclusive;
    ps.exclusiveGiven = true;
    Engine.give(P, item);
    Engine.celebrate(P, { type: 'exclusive', pet: petId, item });
  }
  Engine.checkAchievements(P);
  return ps.friendship - before;
};
/* RF-PET-06: one cuddle a day per pet (+1, and coins: RF-MOE-02). RF-ITM-05: treats are consumables. */
Engine.canCuddle = (P, petId) => !!P.pets[petId] && P.petCare[petId] !== Dates.today();
Engine.cuddle = (S, P, petId) => {
  if (!Engine.canCuddle(P, petId)) return 0;
  P.petCare[petId] = Dates.today();
  P.lastPetCareDate = Dates.today();
  Engine.earnCoins(P, COINS.cuddle);
  return Engine.addFriendship(S, P, petId, FRIENDSHIP.perPet) || -1; // -1: cuddled, friendship already at max
};
Engine.giveTreat = (S, P, petId, itemId) => {
  const it = ITEM[itemId];
  if (!it || it.type !== 'treat' || !P.pets[petId] || !Engine.owns(P, itemId)) return null;
  P.inventory[itemId]--;
  if (!P.inventory[itemId]) delete P.inventory[itemId];
  return Engine.addFriendship(S, P, petId, it.friendship);
};
/** RF-PET-08: the companion misses the kid after 3 days in a row without an approved task (visual only). */
Engine.isMissing = (S, P) => !!P.lastApprovedDate && Dates.diff(P.lastApprovedDate, Dates.today()) >= RULES.missingDays;

/* ---------- the day goal (RF-SEQ-02, RF-CX-01, RN-19) ---------- */
Engine.clockBehind = S => !!S.lastSeenDate && Dates.today() < S.lastSeenDate;
/** The approval that closes the goal: streak +1, day bonus, and a box with the tier of that day's streak. */
Engine.completeDay = (S, P, date) => {
  if (P.days[date] === 'done' || date <= P.base.date || Engine.clockBehind(S)) return null;
  const shieldsBefore = P.shields;
  P.days[date] = 'done';
  Engine.recompute(P);
  const shield = P.shields > shieldsBefore; // RN-07: a new shield at 7, 14, 21…
  const streakAt = Engine.fold(P, date).streak;
  const tier = Engine.tierFor(streakAt);
  const box = { id: makeId('b'), earnedOn: date, tier: tier.id, streakAt, voucher: Engine.isVoucherMilestone(streakAt) };
  P.pendingBoxes.push(box);
  P.stats.daysCompleted++;
  const bonus = Engine.credit(S, P, Math.ceil(RULES.dayBonus * (S.settings.starMultiplier || 1)), 'day', date);
  Engine.celebrate(P, { type: 'day', date, streak: streakAt, bonus, tier: tier.id, box: box.id, shield });
  return box;
};
/** Closes one past day, in order: done → +1; neutral → nothing; missed → a shield or back to 0 (record kept). */
Engine.finalizeDay = (S, P, date) => {
  const b = P.base;
  if (P.days[date] === 'done') addStreakDay(b);
  else if (Engine.dayInfo(S, P, date).neutral) P.days[date] = 'rest';
  else if (b.shields > 0) {
    b.shields--;
    P.days[date] = 'shield';
    Engine.celebrate(P, { type: 'shield', date });
  } else {
    P.days[date] = 'missed';
    if (b.streak > 0) Engine.celebrate(P, { type: 'reset', date, was: b.streak });
    b.streak = 0;
  }
  b.date = date;
};
/** RF-SEQ-06: runs when the app opens and every minute. Processes every day since the last one, in order.
 * RN-19: while the device date is before the last date seen, nothing is processed and the parents are warned. */
Engine.tick = S => {
  const today = Dates.today();
  if (Engine.clockBehind(S)) {
    if (!S.clockWarning || S.clockWarning.over) S.clockWarning = { seen: S.lastSeenDate, found: today, over: false };
    return false;
  }
  if (S.clockWarning && !S.clockWarning.over) S.clockWarning.over = true;
  S.lastSeenDate = today;
  const now = Clock.now();
  for (const P of S.profiles) {
    if (!Engine.hosts(S, P)) continue; // a kid played on another device: that device closes their days
    // a day completed while the clock was behind gets its streak and box now
    for (let d = Dates.add(P.base.date, 1); d <= today; d = Dates.add(d, 1)) {
      if (P.days[d] !== 'done' && Engine.dayInfo(S, P, d).complete) Engine.completeDay(S, P, d);
    }
    for (let d = Dates.add(P.base.date, 1); d < today; d = Dates.add(d, 1)) {
      // still inside the late-approval window (RN-02): wait
      if (P.days[d] !== 'done' && now < Dates.approvalDeadline(d) && !Engine.dayInfo(S, P, d).neutral) break;
      Engine.finalizeDay(S, P, d);
    }
    Engine.recompute(P);
    Engine.checkPets(S, P); // e.g. after importing a backup or a migration
    Engine.checkAchievements(P);
  }
  Engine.pruneHistory(S);
  return true;
};

/* ---------- approval queue (RF-APR-01, RF-APR-02) ---------- */
/** Pending entries of each profile, oldest first. */
Engine.queue = S => S.profiles.map(P => ({ profile: P, entries: S.log.filter(e => e.profile === P.id && e.status === 'done').sort((a, b) => (a.markedAt < b.markedAt ? -1 : 1)) }))
  .filter(g => g.entries.length);
/** "Try again": the task goes back to "to do" for the kid, nothing is lost. */
Engine.retry = (S, e, note) => {
  if (!e || e.status !== 'done') return false;
  e.status = 'retry';
  e.note = note ? String(note).replace(/\s+/g, ' ').trim().slice(0, RULES.retryNoteMax) || null : null;
  e.retryAt = Dates.stamp();
  return true;
};
/** Approves all the pending entries of one profile (or everyone), oldest first. Returns the stars credited. */
Engine.approveAll = (S, profileId) => {
  let stars = 0, count = 0;
  for (const g of Engine.queue(S)) {
    if (profileId && g.profile.id !== profileId) continue;
    for (const e of g.entries) { const r = Engine.approve(S, e); if (r) { stars += r.stars; count++; } }
  }
  return { stars, count };
};

/* RF-PET-02: any unlocked pet can be the companion. */
Engine.setActivePet = (P, petId) => {
  if (!P.pets[petId]) return false;
  P.activePet = petId;
  return true;
};

/* ---------- T14 data (RF-SEQ-07) ---------- */
/** Status of a day for the week strip: done, shield, rest, missed, waiting (inside the late window), today or future. */
Engine.dayStatus = (S, P, date) => {
  const today = Dates.today();
  if (P.days[date]) return P.days[date];
  if (date > today) return 'future';
  const info = Engine.dayInfo(S, P, date);
  if (date === today) return info.neutral ? 'rest' : 'today';
  if (date <= P.base.date || date < (P.createdAt || '').slice(0, 10)) return info.neutral ? 'rest' : 'none';
  return info.neutral ? 'rest' : 'waiting';
};
/** The next boxes if the streak keeps going: tier, and whether it brings a voucher or a shield. */
Engine.nextBoxes = (P, n) => {
  const out = [];
  for (let k = 1; k <= n; k++) {
    const s = P.streak + k;
    out.push({ streak: s, tier: Engine.tierFor(s).id, voucher: Engine.isVoucherMilestone(s), shield: s % RULES.shieldEvery === 0 });
  }
  return out;
};

/* ---------- weekly summary (RF-PAI-04) and history limit (RF-DAD-07) ---------- */
/** Monday-to-Sunday numbers of one profile: days done, shields used, rest days, missed, tasks approved and stars earned. */
Engine.weekSummary = (S, P, weekStart) => {
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => Dates.add(weekStart, i));
  const end = days[6];
  const out = { start: weekStart, end, done: 0, shield: 0, rest: 0, missed: 0, tasks: 0, stars: 0 };
  for (const d of days) { const st = Engine.dayStatus(S, P, d); if (st in out) out[st]++; }
  out.tasks = S.log.filter(e => e.profile === P.id && e.status === 'approved' && e.date >= weekStart && e.date <= end).length;
  out.stars = S.credits.filter(c => c.profile === P.id && c.date >= weekStart && c.date <= end).reduce((n, c) => n + c.value, 0);
  return out;
};
/** Keeps 120 days of detailed history. Totals, record and stars are kept in the profile and do not change. */
Engine.pruneHistory = S => {
  const cutoff = Dates.add(Dates.today(), -RULES.historyDays);
  const before = S.log.length + S.credits.length;
  S.log = S.log.filter(e => e.date >= cutoff);
  S.credits = S.credits.filter(c => c.date >= cutoff);
  for (const P of S.profiles) for (const d of Object.keys(P.days)) if (d < cutoff && d <= P.base.date) delete P.days[d];
  return before - S.log.length - S.credits.length;
};
/** RF-DAD-04: days since the last backup (null = never, with at least one profile). */
Engine.backupAge = S => (S.lastBackupAt ? Dates.diff(S.lastBackupAt.slice(0, 10), Dates.today()) : null);
