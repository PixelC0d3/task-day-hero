'use strict';
/* Task templates (RF-TAR-02): tick tasks by age (simplest first) and group, for one or more kids.
 * Used by the parents' Tasks page and by the first-use setup. ui.tpl = { age, picked, for, msg, ctx }. */

function tplState(forIds) {
  if (!ui.tpl) ui.tpl = { age: '6-8', picked: [], for: forIds || S.profiles.map(P => P.id), msg: '', ctx: 'tasks' };
  ui.tpl.for = ui.tpl.for.filter(id => Engine.profile(S, id));
  return ui.tpl;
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
/** The picker: kids, age tabs, the groups of that age with checkboxes, and the bar that adds the ticked ones. */
function templatePicker(opts) {
  const st = tplState(opts.forIds);
  st.ctx = opts.ctx;
  const kids = S.profiles.length > 1 ? '<p class="lbl">' + t('tpl.for') + '</p><div class="kchips">' + S.profiles.map(P => '<button class="kchip" data-act="tpl-for" data-id="' + P.id +
    '" aria-pressed="' + st.for.includes(P.id) + '">' + faceBadge(P) + '<span>' + esc(P.name) + '</span></button>').join('') + '</div>' : '';
  const ages = '<p class="lbl">' + t('tpl.age') + '</p><div class="seg tplages" role="tablist">' + TEMPLATE_AGES.map(a => {
    const n = st.picked.filter(id => TEMPLATE[id].age === a).length;
    return '<button role="tab" data-act="tpl-age" data-a="' + a + '" aria-selected="' + (st.age === a) + '" aria-pressed="' + (st.age === a) + '">' + t('tpl.ageShort.' + a) +
      (n ? '<span class="badge-n in">' + n + '</span>' : '') + '</button>';
  }).join('') + '</div>';
  const groups = TEMPLATE_GROUPS.map(([g, icon]) => {
    const items = TASK_TEMPLATES.filter(x => x.age === st.age && x.group === g);
    const open = items.filter(x => !Engine.templateAdded(S, x.id, st.for));
    const allOn = open.length && open.every(x => st.picked.includes(x.id));
    const rows = items.map(x => {
      const added = Engine.templateAdded(S, x.id, st.for);
      const on = added || st.picked.includes(x.id);
      const tk = added ? null : Engine.templateTask(S, x.id);
      const has = tk ? S.profiles.filter(P => st.for.includes(P.id) && tk.profiles.includes(P.id)).map(P => esc(P.name)) : [];
      const note = added ? t('tpl.added') : [has.length ? t('tpl.partial', { names: has.join(', ') }) : '', tplDays(x)].filter(Boolean).join(' · ');
      return '<button class="tplrow' + (added ? ' added' : '') + '" role="checkbox" aria-checked="' + on + '" data-act="tpl-toggle" data-id="' + x.id + '"' + (added ? ' aria-disabled="true"' : '') + '>' +
        '<span class="box" aria-hidden="true">' + (on ? '✓' : '') + '</span><span class="ic" aria-hidden="true">' + x.icon + '</span>' +
        '<span class="tx"><b>' + t('tpl.' + x.id) + '</b>' + (note ? '<small>' + note + '</small>' : '') + '</span>' +
        '<span class="pill">' + sprite('star') + x.stars + '</span></button>';
    }).join('');
    return '<section class="tplgroup"><div class="row between"><h3>' + icon + ' ' + t('tpl.group.' + g) + '</h3>' +
      (open.length ? '<button class="btn ghost" data-act="tpl-group" data-g="' + g + '">' + t(allOn ? 'tpl.none' : 'tpl.all') + '</button>' : '') + '</div>' + rows + '</section>';
  }).join('');
  const n = st.picked.length;
  return '<p class="sub">' + t('tpl.text') + '</p>' + kids + ages + '<h2 class="tplage">' + t('tpl.age.' + st.age) + '</h2>' + groups +
    '<p class="sub small">' + t('tpl.note') + '</p>' + (opts.skip ? '<button class="btn ghost" data-act="' + opts.skip + '">' + t('tpl.skip') + '</button>' : '') +
    '<div class="tplbar"><span>' + (n ? tn('tpl.picked', n) : '') + '</span>' + (st.msg ? '<span class="err" role="alert">' + st.msg + '</span>' : '') +
    '<button class="btn teal" data-act="tpl-add"' + (n ? '' : ' disabled') + '>' + (n ? tn('tpl.add', n) : t('tpl.add.zero')) + '</button></div>';
}
ACTIONS['tpl-for'] = d => { const st = ui.tpl; st.for = st.for.includes(d.id) ? st.for.filter(x => x !== d.id) : st.for.concat(d.id); st.msg = ''; render(); };
ACTIONS['tpl-age'] = d => { ui.tpl.age = d.a; render(); const h = $('.tplage'); if (h) h.scrollIntoView({ block: 'nearest' }); };
ACTIONS['tpl-toggle'] = d => {
  const st = ui.tpl;
  if (Engine.templateAdded(S, d.id, st.for)) return;
  st.picked = st.picked.includes(d.id) ? st.picked.filter(x => x !== d.id) : st.picked.concat(d.id);
  st.msg = '';
  render();
};
ACTIONS['tpl-group'] = d => {
  const st = ui.tpl;
  const open = TASK_TEMPLATES.filter(x => x.age === st.age && x.group === d.g && !Engine.templateAdded(S, x.id, st.for)).map(x => x.id);
  const allOn = open.every(id => st.picked.includes(id));
  st.picked = allOn ? st.picked.filter(id => !open.includes(id)) : st.picked.concat(open.filter(id => !st.picked.includes(id)));
  render();
};
ACTIONS['tpl-add'] = () => {
  const st = ui.tpl;
  if (!st.for.length) { st.msg = t('tpl.noKid'); return render(); }
  let n;
  try { n = Engine.addTemplates(S, st.picked, st.for); } catch (e) {
    if (!e.limit) throw e;
    st.msg = t('tpl.limit', { name: esc((Engine.profile(S, e.limit.pid) || {}).name), day: t('weekday.full.' + e.limit.day) });
    return render();
  }
  const ctx = st.ctx;
  ui.tpl = null;
  toast(tn('tpl.done', n));
  if (ctx === 'setup') return setupAfterPack();
  commit();
  go('tasks');
};

SCREENS.templates = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    return '<div class="page wide tplpage">' + parentHeader(t('tpl.title'), 'go-tasks') + templatePicker({ ctx: 'tasks' }) + '</div>';
  },
};
ACTIONS['go-templates'] = () => { ui.tpl = null; go('templates'); };
