'use strict';
/* Backup (RF-DAD-02, RF-DAD-03): a .json file or a text code to copy. Both carry the whole state.
 * The code is "TDH1:" + base64 of the UTF-8 JSON, so it survives chats and notes apps. */

const Backup = {
  prefix: 'TDH1:',
  /** The file/code content. Device-only flags are left out. */
  pack(S) {
    const data = clone(S);
    delete data.storageError;
    delete data.pinFails;
    delete data.pinLockUntil;
    delete data.cloud; // the family code stays on the device: a backup restored elsewhere starts disconnected
    return JSON.stringify({ app: 'task-day-hero', format: 1, build: APP.build, exportedAt: Dates.stamp(), data });
  },
  toCode(S) {
    const bytes = new TextEncoder().encode(Backup.pack(S));
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return Backup.prefix + btoa(bin);
  },
  fileName: () => 'task-day-hero-backup-' + Dates.today() + '.json',
  /** Reads a file text or a code and validates it before anything is replaced. Returns { ok, state } or { ok: false, error }. */
  parse(text) {
    let json = String(text || '').trim();
    try {
      if (json.startsWith(Backup.prefix)) {
        const bin = atob(json.slice(Backup.prefix.length).replace(/\s+/g, ''));
        json = new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
      }
      const obj = JSON.parse(json);
      const data = obj && obj.app === 'task-day-hero' ? obj.data : obj; // a raw saved state also works
      Backup.check(data);
      return { ok: true, state: migrate(data) };
    } catch (e) {
      return { ok: false, error: /newer/.test(e.message) ? 'newer' : 'invalid' };
    }
  },
  /** Minimal structure: arrays of profiles, tasks and log, and profiles with id and name. */
  check(d) {
    const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
    if (!isObj(d) || !Array.isArray(d.profiles) || !Array.isArray(d.tasks) || (d.log && !Array.isArray(d.log))) throw new Error('invalid structure');
    if (d.settings && !isObj(d.settings)) throw new Error('invalid settings');
    for (const p of d.profiles) if (!isObj(p) || !p.id || typeof p.name !== 'string') throw new Error('invalid profile');
    for (const tk of d.tasks) if (!isObj(tk) || !tk.id || !Array.isArray(tk.days) || !Array.isArray(tk.profiles)) throw new Error('invalid task');
  },
};
