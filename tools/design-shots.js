// Screens for the designer folder (docs/design/telas, see docs/design/README.md).
// A Playwright snippet: run it with the Playwright MCP (browser_run_code_unsafe, filename tools/design-shots.js)
// or any Playwright script that has a `page`, with the app served by `node tools/serve.mjs 5199` (its /__cloud stands in
// for the online family). Phone 390x844 @2x, in Portuguese. Afterwards delete .cloud-dev.json.
// Flows: A one device for everyone (Ana and Leo) · B the parents' phone (Bia, online family) · C the kid's phone · D games and the shop ·
// E a kid who already plays enters the family.
async (page) => {
  const browser = page.context().browser();
  // the scenery follows the clock: a time zone where it is 10 in the morning right now, so that the pictures are always in daylight
  const gap = (34 - new Date().getUTCHours()) % 24, timezoneId = 'Etc/GMT' + (gap > 12 ? '+' + (24 - gap) : '-' + gap);
  const D = 'docs/design/telas/';
  const out = { errs: [], shots: [] };
  const mk = async () => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'pt-BR', timezoneId }); const p = await c.newPage(); p.on('pageerror', e => out.errs.push(String(e))); return { c, p }; };
  const screen = (p, s) => p.waitForFunction(s => typeof ui !== 'undefined' && ui.screen === s, s, { timeout: 15000 });
  const shot = async (p, name, full) => { await p.evaluate(() => { const el = document.querySelector('#toast'); if (el) el.classList.remove('on'); }); await p.waitForTimeout(350); await p.screenshot({ path: D + name + '.png', fullPage: !!full }); out.shots.push(name); };
  const pin = async p => { for (const k of '1234') await p.click('[data-act="pin-key"][data-k="' + k + '"]'); await p.waitForTimeout(700); };
  const has = async (p, sel) => (await p.$$(sel)).length > 0;
  const kid = async (p, name, g, a, pet, shots) => {
    await p.click('[data-act="wizard-start"]'); await screen(p, 'wizard');
    await p.fill('#wizard-name', name); await p.click('[data-act="wizard-next"]');
    for (let i = 0; i < 6; i++) {
      if (await has(p, '[data-act="wizard-finish"]')) break;
      if (await has(p, '[data-act="wizard-gender"]')) await p.click('[data-act="wizard-gender"][data-g="' + g + '"]');
      if (await has(p, '[data-act="wizard-avatar"][data-a="' + a + '"]')) await p.click('[data-act="wizard-avatar"][data-a="' + a + '"]');
      if (await has(p, '[data-act="wizard-pet"]')) { await p.click('[data-act="wizard-pet"][data-p="' + pet + '"]'); if (shots) await shot(p, '09-crianca-pet'); }
      else if (shots && i === 0) await shot(p, '08-crianca-visual');
      await p.click('[data-act="wizard-next"]');
    }
    await p.waitForSelector('[data-act="wizard-finish"]');
    if (shots) await shot(p, '10-crianca-pronta');
    await p.click('[data-act="wizard-finish"]'); await screen(p, 'setup');
  };
  const newFamily = async (p, kids, shots) => {
    await p.goto('http://localhost:5199/'); await screen(p, 'welcome');
    if (shots) {
      // the opening is only HTML: without scripts it stays on the screen
      const still = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, javaScriptEnabled: false }), o = await still.newPage();
      await o.goto('http://localhost:5199/'); await o.waitForTimeout(500);
      await o.screenshot({ path: D + '00-abertura.png' }); out.shots.push('00-abertura'); await still.close();
      await shot(p, '01-boas-vindas');
    }
    await p.click('[data-act="start-parent"]'); await screen(p, 'start-parent');
    if (shots) await shot(p, '02-familia-nova-ou-existente');
    await p.click('[data-act="family-new"]'); await screen(p, 'setup');
    await p.fill('#fam-name', 'Família Silva');
    if (shots) await shot(p, '03-criar-familia');
    await p.click('[data-act="setup-go"]'); await p.waitForSelector('[data-act="pin-key"]');
    if (shots) await shot(p, '04-pin');
    await pin(p); await pin(p);
    await p.waitForSelector('#sq-a');
    if (shots) await shot(p, '05-pergunta-seguranca');
    await p.fill('#sq-a', 'Rex'); await p.click('[data-act="setup-question"]');
    await p.waitForSelector('[data-act="setup-kids-done"]');
    if (shots) await shot(p, '06-criancas-vazio');
    for (const k of kids) {
      if (shots && k[0] === 'Ana') { await p.click('[data-act="wizard-start"]'); await screen(p, 'wizard'); await shot(p, '07-crianca-nome'); await p.click('[data-act="wizard-back"]'); await screen(p, 'setup'); }
      await kid(p, ...k, shots && k[0] === 'Ana');
    }
    if (shots) await shot(p, '11-criancas-lista');
    await p.click('[data-act="setup-kids-done"]'); await p.waitForSelector('.tplrow');
    await p.locator('.tplgroup').first().locator('[data-act="tpl-group"]').click();
    await p.click('[data-act="tpl-toggle"][data-id="a6.table"]');
    await p.click('[data-act="tpl-toggle"][data-id="a6.homework"]');
    if (shots) {
      await p.evaluate(() => scrollTo(0, 0));
      await shot(p, '12-modelos-de-tarefas');
      await shot(p, '12b-modelos-de-tarefas-inteira', true);
    }
    await p.click('[data-act="tpl-add"]'); await p.waitForSelector('[data-act="setup-where"]');
    if (shots) { await p.waitForTimeout(2800); await shot(p, '13-onde-jogam'); }
  };

  // A · one device for everyone
  const A = await mk();
  await newFamily(A.p, [['Ana', 'F', 'girl_1', 'capi'], ['Leo', 'M', 'boy_1', 'caramelo']], true);
  await A.p.click('[data-act="setup-where"][data-w="together"]'); await A.p.waitForSelector('[data-act="setup-done"]');
  await shot(A.p, '14-dicas');
  await A.p.click('[data-act="setup-done"]'); await screen(A.p, 'players');
  await shot(A.p, '15-quem-vai-jogar');
  await A.p.evaluate(() => { S.profiles.forEach(P => { P.tutorialDone = true; }); save(); });
  await A.p.click('.pcard[data-act="play"]'); await screen(A.p, 'home');
  await A.p.evaluate(() => { const P = S.profiles[0]; const tk = Engine.tasksFor(S, P, Dates.today())[0]; Engine.markDone(S, P, tk.id); save(); render(); });
  await shot(A.p, '16-casa-da-crianca');
  await A.p.evaluate(() => document.querySelector('.col-r').scrollIntoView());
  await shot(A.p, '16b-tarefas-do-dia');
  await A.p.evaluate(() => scrollTo(0, 0));
  await A.p.click('[data-act="parents"]'); await screen(A.p, 'pin');
  await shot(A.p, '17-pin-dos-pais');
  await pin(A.p); await screen(A.p, 'approve');
  await shot(A.p, '18-aprovar');
  await A.p.evaluate(() => go('panel')); await screen(A.p, 'panel');
  await shot(A.p, '19-painel', true);
  // the other tabs of the parents' area
  const tab = async (id, name, full) => { await A.p.click('.nav [data-s="' + id + '"]'); await screen(A.p, id); await A.p.evaluate(() => scrollTo(0, 0)); await shot(A.p, name, full); };
  await tab('rewards', '39-premios'); await tab('family', '40-familia'); await tab('report', '41-relatorio'); await tab('settings', '42-ajustes');
  await A.p.click('[data-act="device-pick"]'); await A.p.waitForSelector('[data-act="device-set"]');
  await shot(A.p, '20-este-aparelho');
  await A.p.click('.sheet [data-act="modal-close"]');
  await A.p.evaluate(() => go('tasks')); await screen(A.p, 'tasks');
  await shot(A.p, '27-tarefas');
  // the list of one kid (RF-TAR-09): a tap takes a task away from Leo only; then it goes back
  await A.p.locator('[data-act="task-kid"]').nth(2).click();
  await A.p.locator('[data-act="task-give"]').nth(1).click(); await A.p.waitForTimeout(200);
  await A.p.evaluate(() => scrollTo(0, 0));
  await shot(A.p, '27b-tarefas-de-uma-crianca');
  await A.p.locator('[data-act="task-give"]').nth(1).click(); await A.p.waitForTimeout(200);
  await A.p.click('[data-act="go-templates"]'); await screen(A.p, 'templates');
  // each kid with their own ticks (RF-TAR-02): three for Ana, then two for Leo, one of them the same
  for (const [kid, ids] of [[1, ['room', 'bathroom', 'dishes']], [2, ['room', 'fold']]]) {
    await A.p.locator('[data-act="tpl-who"]').nth(kid).click();
    await A.p.click('[data-act="tpl-age"][data-a="9-12"]');
    for (const id of ids) await A.p.click('[data-act="tpl-toggle"][data-id="a9.' + id + '"]');
  }
  await A.p.evaluate(() => scrollTo(0, 0));
  await shot(A.p, '28-modelos-no-painel');
  // D · games (RF-JOG-01..06): the parents' choice, the locked area, the list and some games
  await A.p.evaluate(() => go('settings'));
  await A.p.click('[data-act="games-pref"]'); await A.p.waitForSelector('[data-act="games-set"]');
  await shot(A.p, '34-pais-jogos');
  await A.p.click('[data-act="games-set"][data-v="after"]');
  await A.p.waitForTimeout(2800);
  await A.p.evaluate(() => { ui.profileId = S.profiles[1].id; go('play'); });
  await shot(A.p, '30-brincar-depois-das-tarefas');
  await A.p.evaluate(() => { S.settings.games = 'on'; save(); ui.profileId = S.profiles[0].id; go('play'); });
  await shot(A.p, '29-brincar');
  await A.p.evaluate(() => { go('game', { id: 'ttt' }); Ttt.play(4, 'x'); });
  await A.p.waitForTimeout(1100);
  await shot(A.p, '31-jogo-da-velha');
  await A.p.evaluate(() => Play.pause()); // the system's Back
  await shot(A.p, '31b-pausa');
  await A.p.click('.sheet [data-act="modal-close"]');
  await A.p.evaluate(() => { Play.stop(); go('game', { id: 'blocks' }); });
  await A.p.waitForTimeout(2500);
  await shot(A.p, '32-bloquinhos');
  await A.p.evaluate(() => { Play.stop(); go('game', { id: 'checkers' }); });
  await A.p.waitForTimeout(400);
  await A.p.evaluate(() => { const m = Ck.st.legal[2]; Ck.st.sel = m.from; Ck.draw(); });
  await shot(A.p, '33-damas');
  await A.p.evaluate(() => { Play.stop(); go('game', { id: 'bubbles' }); });
  await A.p.waitForTimeout(3000);
  await A.p.evaluate(() => { Bubbles.st.score = 23; Bubbles.st.time = 0.05; });
  await A.p.waitForTimeout(1200);
  await shot(A.p, '35-fim-de-jogo');
  // the shop (RF-MOE-03, RF-MOE-04): the shelf, trying something on, and the pet dressed at home
  await A.p.evaluate(() => { closeModal(); Play.stop(); const P = S.profiles[0]; P.coins = 420; save(); ui.shopTab = 'pet'; go('shop'); });
  await shot(A.p, '36-loja');
  await A.p.click('[data-act="shop-item"][data-i="pirate_hat"]'); await A.p.waitForSelector('[data-act="shop-buy"]');
  await shot(A.p, '37-loja-comprar');
  await A.p.click('[data-act="shop-buy"]'); await A.p.waitForTimeout(500);
  await A.p.evaluate(() => { closeModal(); const P = S.profiles[0]; ['flower_lei', 'flying_cape'].forEach(id => Engine.buy(P, id)); ['pirate_hat', 'flower_lei', 'flying_cape'].forEach(id => Engine.equip(P, id)); save(); go('home'); });
  await shot(A.p, '38-pet-vestido');
  // the home of the pet, the park, the four games of 1.9 and a new level (RF-CAS, RF-PAR, RF-JOG-07..10, RF-NIV)
  await A.p.evaluate(() => {
    const P = S.profiles[0]; P.coins = 900; P.equipped.petHead = P.equipped.petNeck = P.equipped.petBack = null; P.pets[P.activePet].xp = 130;
    ['kennel', 'light_string', 'fish_tank'].forEach(id => Engine.buy(P, id));
    [['light_string', 50, 88], ['kennel', 20, 17], ['fish_tank', 84, 14], ['paw_rug', 48, 6], ['pet_bowl', 12, 3], ['play_ball', 88, 3]].forEach(([id, x, y]) => Engine.placeItem(P, P.activePet, id, x, y));
    P.celebrations = []; save(); go('home');
  });
  await A.p.click('#to-decor'); await screen(A.p, 'decor'); await A.p.click('#decor-scene [data-i="kennel"]', { force: true });
  await shot(A.p, '45-decorar');
  const game = async (id, name, ms, play, then) => { await A.p.evaluate(g => { closeModal(); Play.stop(); go('game', { id: g }); }, id); await A.p.waitForTimeout(ms); await A.p.evaluate(play); await A.p.waitForTimeout(then); await shot(A.p, name); };
  await game('park', '46-parque', 1500, () => { Park.visit('swing'); }, 1200);
  await game('boxes', '47-empurra-caixa', 1200, () => { S.profiles[0].games = Object.assign({}, S.profiles[0].games, { boxes: 13 }); Boxes.stage = 14; Play.restart(); }, 1500);
  await game('snake', '48-cobrinha', 1200, () => { Snake.round(3); Snake.turn('right'); }, 1700);
  await game('fishing', '49-pescaria', 1200, () => { Fishing.st.n = 2; Fishing.next(); const f = Fishing.water().find(x => x.x > 60 && x.x < 150 && x.y > Fishing.st.sea + 70) || Fishing.water()[0]; Fishing.cast(f.x, f.y); }, 420);
  await game('race', '50-corrida', 1500, () => { const g = Race.st.g, f = g.track.fences[1]; [f - 24, f + 26, f - 62, f - 4].forEach((x, i) => Object.assign(g.run[i], { x, v: 90, next: x > f ? 2 : 1 })); Race.tap(); }, 230);
  await A.p.evaluate(() => { closeModal(); Play.stop(); const P = S.profiles[0]; P.celebrations = []; go('home'); levelUp(P, P.activePet, { up: 5, coins: 15, toys: ['carousel'] }); });
  await A.p.waitForTimeout(900);
  await shot(A.p, '51-subiu-de-nivel');
  await A.p.evaluate(() => { closeModal(); });
  await A.p.evaluate(() => { go('panel'); });
  await A.p.click('.phead .btn[data-act="panel-exit"]');
  await A.p.waitForTimeout(300);
  out.backTo = await A.p.evaluate(() => ui.screen + ':' + (ui.profileId && Engine.profile(S, ui.profileId).name));
  await A.c.close();

  // B · the parents' phone
  const B = await mk();
  await newFamily(B.p, [['Bia', 'F', 'girl_2', 'mingau']], false);
  await B.p.click('[data-act="setup-where"][data-w="own"]'); await screen(B.p, 'family');
  await B.p.waitForSelector('.famcode');
  await B.p.waitForTimeout(2800);
  await shot(B.p, '21-familia-online-codigo', true);
  const code = await B.p.evaluate(() => familyCode());
  await B.p.reload(); await screen(B.p, 'parents-lock');
  await shot(B.p, '22-celular-dos-pais-pin');
  await pin(B.p); await screen(B.p, 'panel');
  await shot(B.p, '23-celular-dos-pais-painel');

  // C · the kid's phone
  const C = await mk();
  await C.p.goto('http://localhost:5199/'); await screen(C.p, 'welcome');
  await C.p.click('[data-act="family-join-kid"]'); await screen(C.p, 'family-join');
  await C.p.fill('#join-code', code);
  await shot(C.p, '24-crianca-codigo');
  await C.p.click('[data-act="join-go"]'); await screen(C.p, 'family-pick');
  await shot(C.p, '25-quem-joga-aqui');
  await C.p.click('[data-act="pick-kid"]'); await C.p.click('[data-act="pick-done"]');
  await C.p.waitForTimeout(800);
  await C.p.evaluate(() => { S.profiles.forEach(P => { P.tutorialDone = true; }); save(); });
  await C.p.reload(); await screen(C.p, 'home');
  await shot(C.p, '26-celular-da-crianca');
  out.kidReload = await C.p.evaluate(() => ui.screen + ':' + deviceMode());

  // E · a kid who already plays on her own device enters the family with the code (RF-PER-09)
  const E = await mk();
  await newFamily(E.p, [['Nina', 'F', 'girl_3', 'caramelo']], false);
  await E.p.click('[data-act="setup-where"][data-w="together"]'); await E.p.waitForSelector('[data-act="setup-done"]');
  await E.p.click('[data-act="setup-done"]'); await screen(E.p, 'players');
  await E.p.evaluate(() => { const P = S.profiles[0]; P.tutorialDone = true; P.starsTotal = 120; save(); document.querySelector('[data-act="family-enter"]').scrollIntoView({ block: 'center' }); });
  await shot(E.p, '43-entrar-em-uma-familia');
  await E.p.click('[data-act="family-enter"]'); await E.p.waitForSelector('[data-act="pin-key"]'); await pin(E.p); await screen(E.p, 'family-join');
  await E.p.fill('#join-code', code); await E.p.click('[data-act="join-go"]'); await screen(E.p, 'family-bring');
  await shot(E.p, '44-quem-entra');
  await E.p.click('[data-act="bring-go"]'); await screen(E.p, 'home');
  out.bring = await E.p.evaluate(() => S.familyName + ':' + S.profiles.map(P => P.name + P.starsTotal).join('+'));
  await B.c.close(); await C.c.close(); await E.c.close();
  return out;
}
