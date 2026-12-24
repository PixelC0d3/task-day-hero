'use strict';
/* Online family, game side. The app still works offline on each device; when the family is online, the devices
 * meet through the sync server (Cloud), which keeps encrypted documents with a version each:
 *   'plan'          the family's name, tasks, rewards, rules, pot, PIN: the parents can change it on any device;
 *   'p_<profile>'   one kid's progress (profile, history, credits, share of the pot): written only by the device
 *                   that hosts that kid, the only one that runs the game for them, so nothing is counted twice.
 * The server refuses a write made over an old version; the app then pulls, merges and writes again.
 * What the parents do to a kid hosted on another device (approve, try again, use a voucher, rename…) travels as
 * a command inside the plan; the kid's device applies it and the others show it as done meanwhile. */

const Sync = {
  SHARED_SETTINGS: ['dayGoal', 'dayGoalPrev', 'dayGoalFrom', 'restDays', 'starMultiplier', 'games'],
  KEEP_DAYS: 30, // commands nobody applied and old removals are forgotten after this
  ATTEMPTS: 4,

  on: S => !!(S && S.cloud),
  docName: id => 'p_' + String(id).toLowerCase().replace(/[^a-z0-9]/g, ''),
  same: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  /** Change detection (two 32-bit hashes of the JSON). */
  hash(obj) {
    const s = JSON.stringify(obj);
    let a = 0x811c9dc5, b = 5381;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      a = Math.imul(a ^ ch, 0x01000193);
      b = (Math.imul(b, 33) + ch) | 0;
    }
    return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
  },
  /** The link of this device to a family (kept in S.cloud). */
  state(family, secret, role) {
    return {
      family, secret, role, device: makeId('d'),
      versions: {}, sent: {}, planBase: null, // what the server has, as far as this device knows
      mirrors: [], mine: [], claiming: [],      // kids played elsewhere; documents this device writes; kids it is taking
      commands: [], removed: [],                 // part of the plan
      applied: {}, acked: {}, shares: {},        // commands done here / seen done by the other hosts; their pot shares
      potRound: null, lastSync: null, error: null, build: APP.build, builds: {}, // the app's version here, and on the device of each kid of the mirrors
    };
  },
  /** The app was updated: the kids of other devices are read again. The older version left out what it did not know (new
   *  items), and that copy must not become the real one if a kid comes to play here. */
  updated(c) {
    if (c.build === APP.build) return;
    for (const id of c.mirrors) delete c.versions[Sync.docName(id)];
    c.build = APP.build;
  },

  /* ---------- what each document holds ---------- */
  plan(S) {
    const settings = {};
    for (const k of Sync.SHARED_SETTINGS) settings[k] = S.settings[k];
    const { active, goal, prize, round, last } = S.pot;
    return clone({
      v: 1, pinHash: S.pinHash, pinSalt: S.pinSalt, securityQuestion: S.securityQuestion, securityAnswerHash: S.securityAnswerHash,
      settings, tasks: S.tasks, rewards: S.rewards, pot: { active, goal, prize, round, last }, commands: S.cloud.commands, removed: S.cloud.removed,
      familyName: S.familyName, // the last one, as in `receive`
    });
  },
  applyPlan(S, p) {
    Object.assign(S, { pinHash: p.pinHash, pinSalt: p.pinSalt, securityQuestion: p.securityQuestion, securityAnswerHash: p.securityAnswerHash });
    for (const k of Sync.SHARED_SETTINGS) if (p.settings && k in p.settings) S.settings[k] = clone(p.settings[k]);
    if ('familyName' in p) Engine.setFamilyName(S, p.familyName);
    S.tasks = clone(p.tasks || []);
    S.rewards = clone(p.rewards || []);
    Object.assign(S.pot, clone(p.pot || {}));
    S.cloud.commands = clone(p.commands || []);
    S.cloud.removed = clone(p.removed || []);
  },
  profileDoc(S, P) {
    return clone({
      v: 1, host: S.cloud.device, build: APP.build, profile: P, log: S.log.filter(e => e.profile === P.id), credits: S.credits.filter(c => c.profile === P.id),
      pot: { round: S.pot.round, stars: S.pot.by[P.id] || 0, doneAt: S.pot.done ? S.pot.doneAt : null }, applied: S.cloud.applied[P.id] || [],
    });
  },
  /** Puts a kid's document into the state (replacing what was there). */
  load(S, doc) {
    const P = normalizeProfile(doc.profile);
    const i = S.profiles.findIndex(x => x.id === P.id);
    if (i < 0) S.profiles.push(P); else S.profiles[i] = P;
    S.log = S.log.filter(e => e.profile !== P.id).concat(doc.log || []);
    S.credits = S.credits.filter(c => c.profile !== P.id).concat(doc.credits || []);
    S.cloud.shares[P.id] = doc.pot || null;
    S.cloud.acked[P.id] = doc.applied || [];
    S.cloud.builds = Object.assign({}, S.cloud.builds, { [P.id]: doc.build || null }); // until 1.9.0 the document does not say it
    if (Engine.hosts(S, P) && doc.pot && doc.pot.round === S.pot.round) S.pot.by[P.id] = doc.pot.stars;
    return P;
  },
  mirror(S, doc) {
    if (!S.cloud.mirrors.includes(doc.profile.id)) S.cloud.mirrors.push(doc.profile.id);
    return Sync.load(S, doc);
  },
  /** Forgets a kid on this device only (their own device keeps them). */
  dropLocal(S, id) {
    const c = S.cloud;
    S.profiles = S.profiles.filter(p => p.id !== id);
    S.log = S.log.filter(e => e.profile !== id);
    S.credits = S.credits.filter(x => x.profile !== id);
    delete c.shares[id]; delete c.acked[id]; delete c.applied[id];
    c.mirrors = c.mirrors.filter(x => x !== id);
  },

  /* ---------- the pot: its settings live in the plan, each kid's share in their own document ---------- */
  derivePot(S) {
    const pot = S.pot, c = S.cloud;
    if (c.potRound !== pot.round) { // a new pot started (on any device): the shares counted here start over
      for (const P of S.profiles) if (Engine.hosts(S, P)) delete pot.by[P.id];
      Object.assign(pot, { done: false, doneAt: null });
      c.potRound = pot.round;
    }
    if (!pot.active) { Object.assign(pot, { progress: 0, by: {}, done: false, doneAt: null }); return; }
    const by = {};
    let doneAt = null;
    for (const P of S.profiles) {
      if (Engine.hosts(S, P)) { if (pot.by[P.id]) by[P.id] = pot.by[P.id]; continue; }
      const share = c.shares[P.id];
      if (!share || share.round !== pot.round || !share.stars) continue;
      by[P.id] = share.stars;
      if (share.doneAt && (!doneAt || share.doneAt < doneAt)) doneAt = share.doneAt;
    }
    pot.by = by;
    pot.progress = Math.min(pot.goal, Object.values(by).reduce((a, b) => a + b, 0));
    if (pot.progress >= pot.goal && !pot.done) Object.assign(pot, { done: true, doneAt: doneAt || Dates.stamp() });
    // the pot filled up on another device: the kids here get their party too
    if (pot.done) for (const P of S.profiles) if (Engine.hosts(S, P) && P.potRound !== pot.round) { Engine.celebrate(P, { type: 'pot', prize: pot.prize, round: pot.round }); P.potRound = pot.round; }
  },

  /* ---------- two parents changing the plan at the same time ---------- */
  /** Three-way merge: what changed on only one side wins; lists of objects with an id are merged item by item;
   * when the same value changed on both sides, this device's change wins. */
  merge3(base, local, remote) {
    if (Sync.same(local, remote) || Sync.same(remote, base)) return local;
    if (Sync.same(local, base)) return remote;
    const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    const withIds = v => Array.isArray(v) && v.every(x => isObj(x) && typeof x.id === 'string');
    if (isObj(local) && isObj(remote)) {
      const b = isObj(base) ? base : {};
      const out = {};
      for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
        if (k in local && k in remote) out[k] = Sync.merge3(b[k], local[k], remote[k]);
        else if (k in local) { if (!(k in b) || !Sync.same(b[k], local[k])) out[k] = local[k]; } // removed there, kept if changed here
        else if (!(k in b) || !Sync.same(b[k], remote[k])) out[k] = remote[k];
      }
      return out;
    }
    if (withIds(local) && withIds(remote) && (base == null || withIds(base))) {
      const map = list => new Map((list || []).map(x => [x.id, x]));
      const B = map(base), L = map(local), R = map(remote), out = [], seen = new Set();
      for (const id of [...R.keys(), ...L.keys()]) {
        if (seen.has(id)) continue;
        seen.add(id);
        if (L.has(id) && R.has(id)) out.push(Sync.merge3(B.get(id), L.get(id), R.get(id)));
        else if (L.has(id)) { if (!B.has(id) || !Sync.same(B.get(id), L.get(id))) out.push(L.get(id)); }
        else if (!B.has(id) || !Sync.same(B.get(id), R.get(id))) out.push(R.get(id));
      }
      return out;
    }
    return local;
  },

  /* ---------- what the parents do to a kid hosted on another device ---------- */
  command(S, P, type, args) {
    const cmd = Object.assign({ id: makeId('c'), to: P.id, type, at: Dates.stamp() }, args);
    S.cloud.commands.push(cmd);
    Sync.view(S, cmd);
    return cmd;
  },
  /** A task of today or yesterday waits for an answer: for the parents' OK, or for the kid's device to give the stars (it looks for news more often). */
  waiting: S => S.log.some(e => (e.status === 'done' || e.waiting) && e.date >= Dates.add(Dates.today(), -1)),
  entryOf: (S, cmd) => S.log.find(e => e.profile === cmd.to && e.task === cmd.task && e.date === cmd.date) || null,
  /** On the kid's device: really does it. */
  exec(S, cmd) {
    const P = Engine.profile(S, cmd.to);
    if (!P) return;
    if (cmd.type === 'approve') { const e = Sync.entryOf(S, cmd); if (e) Engine.approve(S, e, cmd.at); }
    else if (cmd.type === 'retry') { const e = Sync.entryOf(S, cmd); if (e) Engine.retry(S, e, cmd.note); }
    else if (cmd.type === 'voucher') Engine.useVoucher(S, P.id, cmd.voucher);
    else if (cmd.type === 'rename') Engine.renameProfile(S, P.id, cmd.name);
    else if (cmd.type === 'look') Engine.setLook(S, P.id, cmd.look);
    else if (cmd.type === 'restDays') Engine.setProfileRestDays(S, P, cmd.days);
  },
  /** On the other devices, until the kid's device answers: shows the action as done. */
  view(S, cmd) {
    if (cmd.type !== 'approve' && cmd.type !== 'retry') return Sync.exec(S, cmd); // only the kid's own fields change
    const e = Sync.entryOf(S, cmd);
    if (!e || e.status !== 'done') return;
    e.status = cmd.type === 'approve' ? 'approved' : 'retry';
    e.note = cmd.note || null;
    e.waiting = true; // "on the way to the kid's device"
  },

  /* What the parents' screens call: on a kid hosted here it is the engine itself, otherwise a command. */
  approve(S, e) {
    const P = Engine.profile(S, e.profile);
    if (!P || e.status !== 'done') return null;
    if (Engine.hosts(S, P)) return Engine.approve(S, e);
    Sync.command(S, P, 'approve', { task: e.task, date: e.date });
    return { remote: true, stars: 0 };
  },
  approveAll(S, profileId) {
    let stars = 0, count = 0, remote = 0;
    for (const g of Engine.queue(S)) {
      if (profileId && g.profile.id !== profileId) continue;
      for (const e of g.entries) {
        const r = Sync.approve(S, e);
        if (!r) continue;
        count++;
        if (r.remote) remote++; else stars += r.stars;
      }
    }
    return { stars, count, remote };
  },
  retry(S, e, note) {
    const P = Engine.profile(S, e && e.profile);
    if (!P || e.status !== 'done') return false;
    if (Engine.hosts(S, P)) return Engine.retry(S, e, note);
    Sync.command(S, P, 'retry', { task: e.task, date: e.date, note: note ? String(note).replace(/\s+/g, ' ').trim().slice(0, RULES.retryNoteMax) || null : null });
    return true;
  },
  useVoucher(S, profileId, voucherId) {
    const P = Engine.profile(S, profileId);
    if (!P || Engine.hosts(S, P)) return Engine.useVoucher(S, profileId, voucherId);
    const v = P.vouchers.find(x => x.id === voucherId);
    if (!v || v.used) return false;
    Sync.command(S, P, 'voucher', { voucher: voucherId });
    return true;
  },
  rename(S, id, name) {
    const P = Engine.profile(S, id);
    if (!P || Engine.hosts(S, P)) return Engine.renameProfile(S, id, name);
    const v = Engine.validateName(S, name, id);
    // a device still on 1.9.0 refuses more than 12 letters without a word, and the new name would be lost
    if (v.ok && v.value !== P.name && v.value.length > 12 && !(S.cloud.builds || {})[id]) return Object.assign(v, { ok: false, code: 'old' });
    if (v.ok) Sync.command(S, P, 'rename', { name: v.value });
    return v;
  },
  setLook(S, id, look) {
    const P = Engine.profile(S, id);
    if (!P || Engine.hosts(S, P)) return Engine.setLook(S, id, look);
    Sync.command(S, P, 'look', { look: clone(look) });
    return true;
  },
  setRestDays(S, P, days) {
    if (Engine.hosts(S, P)) return Engine.setProfileRestDays(S, P, days);
    Sync.command(S, P, 'restDays', { days: Array.isArray(days) ? days.slice() : null });
  },
  removeProfile(S, id) {
    const P = Engine.profile(S, id);
    if (!P) return false;
    const remote = !Engine.hosts(S, P);
    Engine.removeProfile(S, id); // also takes the kid out of the tasks (plan)
    if (remote) { S.cloud.removed.push({ id, at: Dates.stamp() }); Sync.dropLocal(S, id); } // their device erases them
    return true;
  },
  /** This device starts playing a kid who played on another one. */
  claim(S, id) {
    const c = S.cloud;
    if (!c.mirrors.includes(id)) return false;
    c.mirrors = c.mirrors.filter(x => x !== id);
    if (!c.claiming.includes(id)) c.claiming.push(id);
    const share = c.shares[id];
    if (share && share.round === S.pot.round) S.pot.by[id] = share.stars;
    return true;
  },

  /* ---------- one sync: pull, merge, apply, push ---------- */
  /** Applies what came from the server. Returns true when something visible may have changed. */
  receive(S, incoming, deleted) {
    const c = S.cloud;
    let changed = false;
    const plan = incoming.get('plan');
    if (plan) {
      // the family's name is never erased by a device that does not have it: one still on 1.6.0 writes the plan without
      // the name (ours goes with our next change: writing it back at once would never end), and one that has just updated writes ''
      const named = p => (p.familyName ? p : Object.assign({}, p, { familyName: S.familyName }));
      const local = Sync.plan(S), base = c.planBase && named(c.planBase), doc = named(plan.doc);
      Sync.applyPlan(S, !base || Sync.same(local, base) ? doc : Sync.merge3(base, local, doc));
      c.planBase = doc;
      c.versions.plan = plan.version;
      c.sent.plan = Sync.hash('familyName' in plan.doc ? plan.doc : doc);
      changed = true;
    }
    for (const [name, got] of incoming) {
      if (name === 'plan' || !got.doc || !got.doc.profile) continue;
      const doc = got.doc, id = doc.profile.id;
      c.versions[name] = got.version;
      c.sent[name] = Sync.hash(doc);
      if (c.removed.some(r => r.id === id)) continue; // the parents removed this kid
      if (c.claiming.includes(id)) { Sync.load(S, doc); if (c.bringing) c.bringing = false; changed = true; continue; } // the newest copy, still taking it
      const P = Engine.profile(S, id);
      if (P && Engine.hosts(S, P)) {
        if (doc.host === c.device) continue; // our own document
        c.mine = c.mine.filter(n => n !== name); // another device took this kid: it plays there now
      }
      Sync.mirror(S, doc);
      changed = true;
    }
    for (const name of deleted) {
      delete c.versions[name];
      delete c.sent[name];
      const P = S.profiles.find(p => Sync.docName(p.id) === name);
      if (P && !Engine.hosts(S, P)) { Sync.dropLocal(S, P.id); changed = true; }
      else c.mine = c.mine.filter(n => n !== name); // ours: written again as new
    }
    for (const r of c.removed) {
      const P = Engine.profile(S, r.id);
      if (!P) continue;
      if (Engine.hosts(S, P)) Engine.removeProfile(S, r.id); // its document is erased on the push (it is in `mine`)
      else Sync.dropLocal(S, r.id);
      changed = true;
    }
    for (const cmd of c.commands) {
      const P = Engine.profile(S, cmd.to);
      if (!P || !Engine.hosts(S, P)) continue;
      const done = c.applied[P.id] || (c.applied[P.id] = []);
      if (done.includes(cmd.id)) continue;
      Sync.exec(S, cmd);
      done.push(cmd.id);
      changed = true;
    }
    // forget commands already applied (or too old) and old removals; keep the "applied" lists short
    const cutoff = Dates.stamp(new Date(Clock.now().getTime() - Sync.KEEP_DAYS * 86400000));
    c.commands = c.commands.filter(cmd => {
      const P = Engine.profile(S, cmd.to);
      if (!P || cmd.at < cutoff) return false;
      return !((Engine.hosts(S, P) ? c.applied : c.acked)[P.id] || []).includes(cmd.id);
    });
    c.removed = c.removed.filter(r => r.at >= cutoff);
    for (const id of Object.keys(c.applied)) c.applied[id] = c.applied[id].slice(-200);
    for (const cmd of c.commands) { const P = Engine.profile(S, cmd.to); if (P && !Engine.hosts(S, P)) Sync.view(S, cmd); }
    Sync.derivePot(S);
    return changed;
  },
  /** The documents to write: the plan and this device's kids that changed, and the erased kids. */
  outgoing(S) {
    const c = S.cloud, out = [], names = new Set();
    const plan = Sync.plan(S);
    if (Sync.hash(plan) !== c.sent.plan) out.push({ name: 'plan', base: c.versions.plan || 0, doc: plan });
    for (const P of S.profiles) {
      if (!Engine.hosts(S, P)) continue;
      const name = Sync.docName(P.id), doc = Sync.profileDoc(S, P);
      names.add(name);
      if (Sync.hash(doc) !== c.sent[name]) out.push({ name, base: c.versions[name] || 0, doc });
    }
    for (const name of c.mine) if (!names.has(name)) out.push({ name, base: c.versions[name] || 0, doc: null });
    return out;
  },
  /** Pull → apply → push, again while someone else wrote in between. Returns { changed, offline?, gone? }. */
  async run(S) {
    const c = S.cloud;
    if (!c || !Cloud.available()) return { changed: false, offline: true };
    const keys = await Cloud.keys(c.secret);
    let changed = false;
    for (let attempt = 0; attempt < Sync.ATTEMPTS; attempt++) {
      const res = await Cloud.pull(c.family, keys.auth, c.versions);
      if (res.status === 0) { c.error = 'offline'; return { changed, offline: true }; }
      if (res.status === 401 || res.status === 404) { c.error = 'gone'; return { changed, gone: true }; }
      if (res.status !== 200 || !res.body) { c.error = 'server'; return { changed }; }
      c.error = null;
      const incoming = new Map();
      for (const d of res.body.docs || []) {
        try { incoming.set(d.name, { version: d.version, doc: await Cloud.open(keys, c.family, d.name, d.data) }); }
        catch (e) { c.versions[d.name] = d.version; c.error = 'unreadable'; } // not ours or damaged: skip it, do not fetch it again
      }
      const deleted = Object.keys(c.versions).filter(n => !(n in res.body.names));
      if (Sync.receive(S, incoming, deleted)) changed = true;
      Engine.tick(S);
      const out = Sync.outgoing(S);
      if (!out.length) break;
      const docs = [];
      for (const o of out) docs.push({ name: o.name, base: o.base, data: o.doc === null ? null : await Cloud.seal(keys, c.family, o.name, o.doc) });
      const r = await Cloud.push(c.family, keys.auth, docs);
      if (r.status === 0) { c.error = 'offline'; return { changed, offline: true }; }
      if (r.status !== 200 || !r.body) { c.error = r.status === 401 || r.status === 404 ? 'gone' : 'server'; return { changed, gone: c.error === 'gone' }; }
      let conflict = false;
      for (const x of r.body.results) {
        const o = out.find(y => y.name === x.name);
        if (!o) continue;
        if (!x.ok) { if (x.error) c.error = x.error; else conflict = true; continue; }
        if (o.doc === null) {
          delete c.versions[x.name];
          delete c.sent[x.name];
          c.mine = c.mine.filter(n => n !== x.name);
          continue;
        }
        c.versions[x.name] = x.version;
        c.sent[x.name] = Sync.hash(o.doc);
        if (x.name === 'plan') c.planBase = o.doc;
        else {
          if (!c.mine.includes(x.name)) c.mine.push(x.name);
          c.claiming = c.claiming.filter(id => Sync.docName(id) !== x.name);
        }
      }
      if (!conflict) break;
    }
    c.lastSync = Dates.stamp();
    return { changed };
  },

  /* ---------- connecting ---------- */
  /** The parents put this device's family online; it hosts the kids it already has. */
  async create(S) {
    if (!Cloud.available()) return { error: 'offline' };
    const secret = Cloud.newSecret();
    const keys = await Cloud.keys(secret);
    const r = await Cloud.create(keys.auth);
    if (r.status !== 201 || !r.body) return { error: r.status === 0 ? 'offline' : r.status === 429 ? 'busy' : 'server' };
    S.cloud = Sync.state(r.body.id, secret, 'parent');
    S.cloud.potRound = S.pot.round;
    const run = await Sync.run(S);
    return run.offline ? { ok: true, pending: true } : { ok: true };
  },
  /** Another device enters with the code: a new state with the family's plan and every kid (all hosted elsewhere). */
  async join(code, role) {
    const parsed = Cloud.parseCode(code);
    if (!parsed) return { error: 'code' };
    if (!Cloud.available()) return { error: 'offline' };
    const S2 = newState();
    S2.cloud = Sync.state(parsed.family, parsed.secret, role);
    const r = await Sync.run(S2);
    if (r.offline) return { error: 'offline' };
    if (r.gone) return { error: 'code' };
    if (!S2.cloud.versions.plan) return { error: 'empty' };
    return { ok: true, S: S2 };
  },
  /** This device leaves the family: it keeps its own kids, forgets the others. Nothing changes on the server. */
  leave(S) {
    if (!S.cloud) return;
    for (const id of S.cloud.mirrors.slice()) Sync.dropLocal(S, id);
    S.cloud = null;
  },
  /** The parents erase the family from the server (LGPD); every device keeps working offline with what it has. */
  async erase(S) {
    const keys = await Cloud.keys(S.cloud.secret);
    const r = await Cloud.erase(S.cloud.family, keys.auth);
    if (r.status !== 200 && r.status !== 404) return { error: r.status === 0 ? 'offline' : 'server' };
    Sync.leave(S);
    return { ok: true };
  },
};
