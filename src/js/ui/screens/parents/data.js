'use strict';
/* Data: export backup as a file or a code, import (validated, PIN + confirmation), erase everything (PIN + typing the word). RF-DAD-02/03/05 */

PANEL_ROWS.push({ order: 60, icon: '💾', label: () => t('data.title'), value: () => (S.lastBackupAt ? formatDate(S.lastBackupAt.slice(0, 10)) : t('data.never')), act: 'go-data' });
ACTIONS['go-data'] = () => go('data');
SCREENS.data = {
  parent: true,
  render() {
    if (!parentsUnlocked()) return '';
    return '<div class="page">' + parentHeader(t('data.title'), 'panel-back') +
      '<div class="pcardp"><h2>⬇️ ' + t('data.export') + '</h2><p class="sub">' + t('data.export.text') + '</p><p class="b">' + t('data.last', { day: S.lastBackupAt ? formatDate(S.lastBackupAt.slice(0, 10)) : t('data.never') }) + '</p>' +
      '<div class="row gap mt"><button class="btn navy" data-act="data-file">💾 ' + t('data.file') + '</button><button class="btn" data-act="data-code">📋 ' + t('data.code') + '</button></div></div>' +
      '<div class="pcardp mt"><h2>⬆️ ' + t('data.import') + '</h2><p class="sub">' + t('data.import.text') + '</p>' +
      '<label class="btn mt filebtn">📂 ' + t('data.import.file') + '<input type="file" id="data-in" accept=".json,application/json,text/plain" hidden></label>' +
      '<label class="lbl mt" for="data-paste">' + t('data.import.paste') + '</label><textarea class="field code" id="data-paste" rows="3" spellcheck="false" autocomplete="off"></textarea>' +
      '<p class="err" id="data-err"></p><button class="btn teal" data-act="data-import">' + t('data.import.go') + '</button></div>' +
      '<div class="pcardp mt danger"><h2>🗑 ' + t('data.erase') + '</h2><p class="sub">' + t('data.erase.text') + '</p><button class="btn rose mt" data-act="data-erase">' + t('data.erase') + '</button></div></div>';
  },
  after() {
    const inp = $('#data-in');
    if (inp) inp.addEventListener('change', () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => tryImport(String(r.result));
      r.onerror = () => { $('#data-err').textContent = t('data.err.invalid'); };
      r.readAsText(f);
      inp.value = '';
    });
  },
};
function markBackup() { S.lastBackupAt = Dates.stamp(); commit(); }
ACTIONS['data-file'] = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([Backup.pack(S)], { type: 'application/json' }));
  a.download = Backup.fileName();
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  markBackup();
  toast(t('data.saved'));
};
ACTIONS['data-code'] = () => {
  const code = Backup.toCode(S);
  openModal('<h2 class="pf t-m">' + t('data.code') + '</h2><p class="sub">' + t('data.code.text', { kb: Math.ceil(code.length / 1024) }) + '</p>' +
    '<textarea class="field code mt" id="data-out" rows="6" readonly>' + esc(code) + '</textarea><div class="row gap mt"><button class="btn navy" data-act="data-copy" autofocus>📋 ' + t('data.copy') + '</button>' +
    '<button class="btn ghost" data-act="modal-close">' + t('common.close') + '</button></div>');
};
ACTIONS['data-copy'] = async () => {
  const ta = $('#data-out');
  try { await navigator.clipboard.writeText(ta.value); }
  catch (e) { ta.focus(); ta.select(); try { document.execCommand('copy'); } catch (_) { return toast(t('data.copy.manual')); } }
  markBackup();
  closeModal();
  toast(t('data.copied'));
};
ACTIONS['data-import'] = () => tryImport($('#data-paste').value);
/** Nothing changes until the file is valid, the parents confirm and type the PIN again. */
function tryImport(text) {
  const r = Backup.parse(text);
  if (!r.ok) { const e = $('#data-err'); if (e) e.textContent = t('data.err.' + r.error); return; }
  ui.pendingImport = r.state;
  openModal('<h2 class="pf t-m">' + t('data.import.q') + '</h2><p class="mt">' + t('data.import.sum', { n: r.state.profiles.length, names: r.state.profiles.map(p => esc(p.name)).join(', ') || '—', tasks: r.state.tasks.length }) + '</p>' +
    '<p class="b mt">' + t('data.import.warn') + '</p><div class="row gap mt2"><button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn rose" data-act="data-import-ok">' + t('data.import.confirm') + '</button></div>');
}
ACTIONS['data-import-ok'] = () => {
  closeModal();
  askPin(() => {
    const next = ui.pendingImport;
    ui.pendingImport = null;
    if (!next) return go('data');
    S = next;
    ui.profileId = null;
    ui.parentSession = null;
    Engine.tick(S);
    commit();
    toast(t('data.imported'));
    go(startScreen());
  }, { title: 'data.import' });
};
ACTIONS['data-erase'] = () => openModal('<h2 class="pf t-m">⚠️ ' + t('data.erase.q') + '</h2><p class="mt">' + t('data.erase.type', { word: t('data.erase.word') }) + '</p>' +
  '<input class="field mt" id="erase-word" autocomplete="off" autocapitalize="characters" autofocus><p class="err" id="erase-err"></p>' +
  '<div class="row gap mt"><button class="btn" data-act="modal-close">' + t('common.cancel') + '</button><button class="btn rose" data-act="data-erase-ok">' + t('data.erase') + '</button></div>');
ACTIONS['data-erase-ok'] = () => {
  if ($('#erase-word').value.trim().toUpperCase() !== t('data.erase.word')) { $('#erase-err').textContent = t('data.erase.mismatch'); return; }
  closeModal();
  askPin(() => {
    Store.clear();
    const lang = S.settings.lang;
    S = null;
    ui.profileId = null;
    ui.parentSession = null;
    setLanguage(lang || detectLanguage());
    toast(t('data.erased'));
    go('welcome');
  }, { title: 'data.erase' });
};
