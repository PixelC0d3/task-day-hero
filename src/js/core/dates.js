'use strict';
/* Dates (RN-01): a "day" is the device's local date as YYYY-MM-DD; it turns at 00:00.
 * Clock.offsetMinutes is only used by test mode to simulate other dates (RF-DEV-02). */

const Clock = {
  offsetMinutes: 0,
  now() { return new Date(Date.now() + this.offsetMinutes * 60000); },
};

const Dates = {
  ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); },
  parse(s) { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); },
  add(s, days) { const d = Dates.parse(s); d.setDate(d.getDate() + days); return Dates.ymd(d); },
  weekday(s) { return Dates.parse(s).getDay(); },
  /** Whole days from a to b (b - a). */
  diff(a, b) { return Math.round((Dates.parse(b) - Dates.parse(a)) / 86400000); },
  today() { return Dates.ymd(Clock.now()); },
  /** Local timestamp 'YYYY-MM-DDTHH:MM:SS' (no time zone, like the data model example). */
  stamp(d) { d = d || Clock.now(); return Dates.ymd(d) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); },
  fromStamp(s) {
    const [day, time = '00:00:00'] = s.split('T');
    const [h, mi, se] = time.split(':').map(Number);
    const d = Dates.parse(day);
    d.setHours(h || 0, mi || 0, se || 0, 0);
    return d;
  },
  hhmm(stamp) { return stamp ? stamp.slice(11, 16) : ''; },
  /** Monday of the week that contains s. */
  weekStart(s) { const w = Dates.weekday(s); return Dates.add(s, w === 0 ? -6 : 1 - w); },
  /** RN-02: approval deadline for a task marked on day s = 12:00 of s + 1. */
  approvalDeadline(s) { const d = Dates.parse(Dates.add(s, 1)); d.setHours(RULES.lateApprovalHour, 0, 0, 0); return d; },
};
