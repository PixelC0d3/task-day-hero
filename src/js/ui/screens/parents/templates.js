'use strict';
/* Task templates (RF-TAR-02): tick tasks by age (simplest first) and group. Each kid has their own ticks and age, and "Everyone"
 * ticks for all of them at once. Used by the parents' Tasks page and by the first-use setup.
 * ui.tpl = { who: 'all' or a profile id, age, ages: { id: age }, picks: { id: [template ids] }, msg, ctx }. */

function tplState(only) {
  const st = ui.tpl = ui.tpl || { who: '', age: '6-8', ages: {}, picks: {}, msg: '', ctx: 'tasks' };
  // a kid may be gone since then: removed on another device, or everything erased
  for (const id of Object.keys(st.picks)) if (!Engine.profile(S, id)) delete st.picks[id];
  if (st.who !== 'all' && !Engine.profile(S, st.who)) tplOpenFor(only || (S.profiles.length === 1 ? S.profiles[0].id : Engine.profile(S, ui.taskKid) ? ui.taskKid : 'all'));
  return st;
}
/** The list of one kid, or of everyone. It opens on the age chosen there before, or on the one most of the kid's tasks come from. */
function tplOpenFor(who) {
  const st = ui.tpl;
  const has = age => TASK_TEMPLATES.filter(x => x.age === age && Engine.templateAdded(S, x.id, [who])).length;
  const most = TEMPLATE_AGES.slice().sort((a, b) => has(b) - has(a))[0];
  st.who = who;
  st.age = st.ages[who] || (has(most) ? most : st.age);
}
const tplKids = st => (st.who === 'all' ? S.profiles.map(P => P.id) : [st.who]);
const tplTicked = (st, pid, id) => (st.picks[pid] || []).includes(id);
/** Who, in the list that is open, does not have the template yet. */
const tplFree = (st, id) => tplKids(st).filter(pid => !Engine.templateAdded(S, id, [pid]));
/** Is the number of tasks clear beside the count of each kid? Not when their lists differ and share a task: 3 and 2 could make 4. */
function tplClear(st) {
  const lists = Object.values(st.picks).filter(ids => ids.length), all = lists.flat(), n = new Set(all).size;
  return all.length === n || lists.every(ids => ids.length === n);
}
/** "Mon to Fri", "Saturday"…, when the template is not on the usual Monday–Saturday. */
function tplDays(x) {
  const d = x.days.join();
  if (d === SCHOOL_DAYS.join()) return t('tpl.days.school');
  if (d === SCHOOL_NIGHTS.join()) return t('tpl.days.nights');
  if (d === SATURDAY.join()) return t('tpl.days.sat');
  if (d === '1') return t('tpl.days.mon');
  return '';
}
/** The picker: whose list it is, the ages, the groups of that age with checkboxes, and the bar that adds everything that is ticked. */
function templatePicker(opts) {
  const st = tplState(opts.only);
  st.ctx = opts.ctx;
  const one = st.who !== 'all' && Engine.profile(S, st.who), many = S.profiles.length > 1;
  const names = ids => ids.map(id => esc(Engine.profile(S, id).name)).join(', ');
  const count = ids => new Set(ids).size, ticks = tplKids(st).flatMap(id => st.picks[id] || []);
  const kids = many ? '<p class="lbl">' + t('tpl.for') + '</p>' + kidChips('tpl-who', st.who, id => ((st.picks[id] || []).length ? '<span class="badge-n">' + st.picks[id].length + '</span>' : '')) +
    '<p class="sub small tplhint">' + (one ? t('tpl.hint.one', { name: esc(one.name) }) : t('tpl.hint.all')) + '</p>' : '';
  const ages = '<p class="lbl">' + t('tpl.age') + '</p><div class="seg tplages" role="tablist">' + TEMPLATE_AGES.map(a => {
    const n = count(ticks.filter(id => TEMPLATE[id].age === a));
    return '<button role="tab" data-act="tpl-age" data-a="' + a + '" aria-selected="' + (st.age === a) + '" aria-pressed="' + (st.age === a) + '">' + t('tpl.ageShort.' + a) +
      (n ? '<span class="badge-n in">' + n + '</span>' : '') + '</button>';
  }).join('') + '</div>';
  const groups = TEMPLATE_GROUPS.map(([g, pic]) => {
    const items = TASK_TEMPLATES.filter(x => x.age === st.age && x.group === g);
    const free = items.flatMap(x => tplFree(st, x.id).map(pid => tplTicked(st, pid, x.id)));
    const rows = items.map(x => {
      const open = tplFree(st, x.id), on = open.filter(pid => tplTicked(st, pid, x.id)), added = !open.length;
      const have = S.profiles.map(P => P.id).filter(pid => !open.includes(pid) && Engine.templateAdded(S, x.id, [pid]));
      const others = one ? S.profiles.map(P => P.id).filter(pid => pid !== one.id && (Engine.templateAdded(S, x.id, [pid]) || tplTicked(st, pid, x.id))) : [];
      const note = [added ? t('tpl.added') : !one && have.length ? t('tpl.partial', { names: names(have) }) : '', !added && on.length && on.length < open.length ? t('tpl.some', { names: names(on) }) : '',
        others.length ? t('tpl.also', { names: names(others) }) : '', added ? '' : tplDays(x)].filter(Boolean).join(' · ');
      return tickRow(added || on.length === open.length ? 'true' : on.length ? 'mixed' : 'false', x.icon, t('tpl.' + x.id), note, 'data-act="tpl-toggle" data-id="' + x.id + '"' + (added ? ' aria-disabled="true"' : ''), added ? 'added' : '',
        '<span class="pill">' + icon('star_s') + x.stars + '</span>');
    }).join('');
    return '<section class="card tplgroup"><div class="row between"><h3 class="ct">' + taskArt(pic) + t('tpl.group.' + g) + '</h3>' +
      (free.length ? '<button class="btn ghost" data-act="tpl-group" data-g="' + g + '">' + t(free.every(Boolean) ? 'tpl.none' : 'tpl.all') + '</button>' : '') + '</div><div class="rows">' + rows + '</div></section>';
  }).join('');
  const n = count(Object.values(st.picks).flat());
  const each = many && n ? S.profiles.filter(P => (st.picks[P.id] || []).length).map(P => esc(P.name) + ' ' + st.picks[P.id].length).join(' · ') : '';
  return '<p class="sub">' + t('tpl.text') + '</p>' + kids + ages + '<h2 class="tplage">' + (one && many ? esc(one.name) + ' · ' : '') + t('tpl.age.' + st.age) + '</h2>' + groups +
    '<p class="sub small">' + t('tpl.note') + '</p>' + (opts.skip ? '<button class="btn ghost" data-act="' + opts.skip + '">' + t('tpl.skip') + '</button>' : '') +
    '<div class="foot">' + (st.msg ? '<p class="err center" role="alert">' + st.msg + '</p>' : '') + (each ? '<p class="b center tpleach">' + each + '</p>' : '') +
    '<button class="btn teal" data-act="tpl-add"' + (n ? '' : ' disabled') + '>' + (!n ? t('tpl.add.zero') : tplClear(st) ? tn('tpl.add', n) : t('tpl.add.some')) + '</button></div>';
}
/** Ticks the templates for whoever, in this list, does not have them yet; when they are all ticked, unticks. */
function tplTick(ids) {
  const st = ui.tpl, pairs = ids.flatMap(id => tplFree(st, id).map(pid => [pid, id]));
  const off = pairs.every(([pid, id]) => tplTicked(st, pid, id));
  for (const [pid, id] of pairs) st.picks[pid] = (st.picks[pid] || []).filter(x => x !== id).concat(off ? [] : id);
  st.msg = '';
  render();
}
ACTIONS['tpl-who'] = d => { tplOpenFor(d.id); ui.tpl.msg = ''; render(); };
ACTIONS['tpl-age'] = d => { const st = ui.tpl; st.age = st.ages[st.who] = d.a; render(); const h = $('.tplage'); if (h) h.scrollIntoView({ block: 'nearest' }); };
ACTIONS['tpl-toggle'] = d => tplTick([d.id]);
ACTIONS['tpl-group'] = d => tplTick(TASK_TEMPLATES.filter(x => x.age === ui.tpl.age && x.group === d.g).map(x => x.id));
ACTIONS['tpl-add'] = () => {
  const st = ui.tpl, clear = tplClear(st);
  let n;
  try { n = Engine.addTemplates(S, st.picks); } catch (e) {
    if (!e.limit) throw e;
    st.msg = t('tpl.limit', { name: esc((Engine.profile(S, e.limit.pid) || {}).name), day: t('weekday.full.' + e.limit.day) });
    return render();
  }
  const ctx = st.ctx;
  ui.tpl = null;
  toast(clear ? tn('tpl.done', n) : t('tpl.done.some'));
  if (ctx === 'setup') return setupAfterPack();
  commit();
  go('tasks');
};

SCREENS.templates = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    return '<div class="page wide tplpage">' + parentHeader(t('tpl.title'), 'go-tasks') + (S.profiles.length ? templatePicker({ ctx: 'tasks' }) :
      '<div class="empty mt">' + t('family.nokids') + '</div><button class="btn navy" data-act="nav" data-s="family">' + t('today.kids') + '</button>') + '</div>';
  },
};
ACTIONS['go-templates'] = () => { ui.tpl = null; go('templates'); };
