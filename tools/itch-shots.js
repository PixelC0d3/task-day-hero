// Captures of the app for the itch.io page (docs/itch/img, built by tools/itch_images.py).
// A Playwright snippet: run it with the Playwright MCP (browser_run_code_unsafe, filename tools/itch-shots.js)
// or any Playwright script that has a `page`, with the app served by `node tools/serve.mjs 5199`.
// It builds a demo family through the engine (3 kids, 24 days of approved chores, opened boxes, a Family Pot),
// in English, and saves phone (390x844 @2x) and PC (1280x800 @1.5x) captures to .playwright-mcp/shots.
// Then: npm run itch:images
async (page) => {
  const seed = async () => {
    localStorage.clear();
    const setClock = s => { const [d, h] = s.split('T'); const [y, m, dd] = d.split('-').map(Number); const [hh, mi] = h.split(':').map(Number); Clock.offsetMinutes = (new Date(y, m - 1, dd, hh, mi).getTime() - Date.now()) / 60000; };
    const real = Dates.ymd(Clock.now());
    setClock(Dates.add(real, -25) + 'T09:00');
    const S = newState();
    S.settings.lang = 'en';
    S.familyName = 'Silva family';
    await Engine.setPin(S, '1234');
    const kids = [{ name: 'Ana', gender: 'F', avatar: 'girl_1', pet: 'capi' }, { name: 'Leo', gender: 'M', avatar: 'boy_2', pet: 'caramelo' }, { name: 'Bia', gender: 'F', avatar: 'girl_3', pet: 'mingau' }];
    const Ps = kids.map(k => Engine.createProfile(S, k));
    Engine.importPack(S, 'kids', Ps.map(p => p.id));
    S.tasks = S.tasks.slice(0, 5);
    ['Ice cream on Sunday', 'Movie night', 'Pick the dinner'].forEach(r => Engine.addReward(S, r));
    for (let d = 24; d >= 1; d--) {
      setClock(Dates.add(real, -d) + 'T18:00');
      Engine.tick(S);
      if (d === 9) Engine.startPot(S, 1200, 'Pizza night');
      Ps.forEach((P, i) => {
        if (i === 2 && d % 7 === 3) return;
        if (i === 1 && d > 20) return;
        const es = S.tasks.map(tk => Engine.markDone(S, P, tk.id)).filter(Boolean);
        es.forEach(e => Engine.approve(S, e));
        if (!(i === 0 && d === 1)) for (let k = 0; k < 3 && P.pendingBoxes.length; k++) Engine.openBox(S, P);
        Engine.checkPets(S, P);
      });
    }
    setClock(real + 'T17:30');
    Engine.tick(S);
    const A = Ps[0], L = Ps[1];
    const ea = S.tasks.slice(0, 3).map(tk => Engine.markDone(S, A, tk.id)).filter(Boolean);
    if (ea[0]) Engine.approve(S, ea[0]);
    S.tasks.slice(0, 2).map(tk => Engine.markDone(S, L, tk.id));
    Ps.forEach(P => {
      Engine.takeCelebrations(P); P.celebrations = []; P.tutorialDone = true;
    });
    // clothes and scenery chosen by hand: the prizes of the boxes are a draw, and these pictures have to come out the same every time
    [['bow', 'party_hat', 'yellow_kerchief', 'butterfly_wings', 'bg_beach'], ['cap', 'headphones', 'plaid_bandana', 'bg_backyard'], ['straw_hat', 'bowtie', 'angel_wings']].forEach((list, i) => {
      const P = Ps[i];
      for (const slot of Object.keys(P.equipped)) Engine.unequip(P, slot);
      list.forEach(id => { Engine.give(P, id); Engine.equip(P, id); });
    });
    Engine.setHome(Ps[2], Ps[2].activePet, 'house');
    // each pet at home, with its things (RF-CAS)
    const home = (P, list) => list.forEach(([id, x, y, flip]) => { Engine.give(P, id); Engine.placeItem(P, P.activePet, id, x, y, flip); });
    home(A, [['light_string', 50, 88], ['tent', 20, 17], ['picnic_rug', 50, 5], ['fountain', 84, 16], ['play_ball', 90, 3]]);
    home(L, [['kennel', 20, 17], ['flags', 50, 86], ['paw_rug', 50, 5], ['mini_pool', 82, 15], ['pet_bowl', 10, 3]]);
    home(Ps[2], [['sofa', 24, 17], ['lamp', 88, 16], ['star_rug', 50, 5], ['scratcher', 72, 17]]);
    A.pets.capi.xp = 420;
    Ps.forEach(P => { P.celebrations = []; });
    Clock.offsetMinutes = 0;
    S.lastBackupAt = Dates.stamp(); // no reminder in the picture of the parents
    Store.save(S);
  };
  const dir = '.playwright-mcp/shots'; // relative to where the Playwright server runs: the project folder
  const url = 'http://localhost:5199/';
  const NOBAR = '::-webkit-scrollbar{display:none!important} html,body{scrollbar-width:none!important}';
  const browser = page.context().browser();
  // always an ordinary Wednesday at 10 in the morning: daylight, and no seasonal event in pictures that stay on the page all year
  const ahead = new Date(2027, 2, 17, 10, 5) - Date.now();
  const context = async o => { const c = await browser.newContext({ locale: 'en-US', ...o }); await c.addInitScript(ms => { const now = Date.now; Date.now = () => now() + ms; }, ahead); return c; };
  const ctx = await context({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const load = async () => { await p.reload(); await p.waitForTimeout(1300); await p.addStyleTag({ content: NOBAR }); };
  const shot = async (name, js, wait = 700) => { if (js) await p.evaluate(js); await p.waitForTimeout(wait); await p.screenshot({ path: dir + '/' + name + '.png' }); };
  await p.goto(url); await p.waitForTimeout(1000);
  await p.evaluate(() => localStorage.clear()); await load();
  await shot('p01-welcome', () => { S = null; setLanguage('en'); go('welcome'); });
  await p.evaluate(seed);
  const snap = await p.evaluate(() => localStorage.getItem(APP.storageKey));
  await load();
  await shot('p02-players');
  await shot('p03-home', () => openProfile(S.profiles[0].id));
  await p.evaluate(() => ACTIONS['box-open']());
  await shot('p04-box-shake', null, 600);
  await shot('p06-pets', () => { ui.box = null; ui.celebration = null; ui.celeb = null; renderLayer(); go('pets'); });
  await shot('p07-bag', () => go('bag'));
  await shot('p08-streak', () => go('streak'));
  await shot('p09-trophies', () => go('trophies'));
  await shot('p10-approve', () => { ui.parentSession = { lastTouch: Date.now() }; go('approve'); });
  await shot('p11-panel', () => go('panel'));
  await shot('p12-pot', () => go('pot'));
  await shot('p13-rewards', () => go('rewards'));
  // the tasks of one kid (RF-TAR-09): Ana without two of them, only for this shot
  await shot('p19-tasks', () => { const [, b, , d] = S.tasks; ui.was = [b, d].map(tk => [tk, tk.profiles]); ui.was.forEach(([tk]) => { tk.profiles = tk.profiles.slice(1); }); ui.taskKid = S.profiles[0].id; go('tasks'); });
  await p.evaluate(() => { ui.was.forEach(([tk, was]) => { tk.profiles = was; }); ui.taskKid = null; });
  // Play area (RF-JOG-01): the list, memory with two pairs found and one card up, tic-tac-toe after a move, volleyball
  await shot('p14-play', () => { ui.parentSession = null; openProfile(S.profiles[0].id); go('play'); });
  await shot('p15-memory', () => {
    go('game', { id: 'memory' });
    const c = Memo.st.cards, pair = pet => c.map((x, i) => (x === pet ? i : -1)).filter(i => i >= 0);
    for (const pet of [c[0], c.find(x => x !== c[0])]) pair(pet).forEach(i => Memo.flip(i));
    Memo.flip(c.findIndex(x => !Memo.st.found.includes(x)));
  }, 900);
  await shot('p16-ttt', () => { Play.stop(); go('game', { id: 'ttt' }); Ttt.play(4, 'x'); }, 1300);
  await shot('p17-volley', () => { Play.stop(); go('game', { id: 'volley' }); }, 3800); // past the countdown: the ball in the air and the target on the sand
  // the park, the home of the pet and the games of 1.9 (RF-PAR, RF-CAS, RF-JOG-07..10)
  await p.evaluate(() => { Play.stop(); go('game', { id: 'park' }); }); await p.waitForTimeout(1300);
  await shot('p20-park', () => Park.visit('carousel'), 1900);
  await p.evaluate(() => { Play.stop(); Fishing.hard = false; go('game', { id: 'fishing' }); }); await p.waitForTimeout(1300);
  await shot('p21-fishing', () => { Fishing.st.n = 2; Fishing.next(); Fishing.st.lanes.forEach(l => { l.fish = []; }); Fishing.stock(); $('#fs-n').textContent = '2/6'; const f = Fishing.water().find(x => x.x > 60 && x.x < 150 && x.y > Fishing.st.sea + 70) || Fishing.water()[0]; Fishing.cast(f.x, f.y); }, 420);
  await p.evaluate(() => { Play.stop(); go('game', { id: 'race' }); }); await p.waitForTimeout(1500);
  await shot('p23-race', () => { const g = Race.st.g, f = g.track.fences[1]; [f - 24, f + 26, f - 62, f - 4].forEach((x, i) => Object.assign(g.run[i], { x, v: 90, next: x > f ? 2 : 1 })); Race.tap(); }, 230);
  await p.evaluate(() => { Play.stop(); S.profiles[0].games = { ...S.profiles[0].games, boxes: 13 }; Boxes.stage = 14; go('game', { id: 'boxes' }); });
  await shot('p24-boxes', null, 1500);
  await p.evaluate(() => { Play.stop(); go('game', { id: 'snake' }); }); await p.waitForTimeout(1300);
  await shot('p25-snake', () => { Snake.round(3); Snake.turn('right'); }, 1700);
  await p.evaluate(() => { Play.stop(); go('home'); });
  await p.click('#to-decor'); await p.waitForTimeout(500); await p.click('#decor-scene [data-i="tent"]', { force: true });
  await shot('p22-decor');
  await p.evaluate(() => go('home'));
  // the shop, with coins to spend and the pet dressed
  await shot('p18-shop', () => { const P = S.profiles[0]; P.coins = 240; ['pirate_hat', 'flying_cape'].forEach(id => { Engine.give(P, id); Engine.equip(P, id); }); go('shop'); });
  // box reveal: a new item (only for this shot, Ana keeps just what she is wearing)
  const trimmed = await p.evaluate(s => { const st = JSON.parse(s); const A = st.profiles[0]; const keep = new Set(Object.values(A.equipped)); for (const id of Object.keys(A.inventory)) if (!keep.has(id)) delete A.inventory[id]; return JSON.stringify(st); }, snap);
  const tries = [];
  for (let n = 0; n < 8; n++) {
    // the app saves its state when the page goes away: off, or it would write over the restored one
    await p.evaluate(s => { Store.save = () => true; localStorage.setItem(APP.storageKey, s); }, trimmed); await load();
    await p.evaluate(() => { openProfile(S.profiles[0].id); ACTIONS['box-open'](); });
    await p.waitForTimeout(400);
    await p.evaluate(() => ACTIONS['box-tap']()); await p.waitForTimeout(2000);
    const r = await p.evaluate(() => ui.box && ui.box.result && { item: ui.box.result.item, dup: ui.box.result.duplicate, voucher: !!ui.box.result.voucher });
    tries.push(r);
    if (r && r.item && !r.dup && !r.voucher && !/^sticker/.test(r.item)) { await p.screenshot({ path: dir + '/p05-box-reveal.png' }); break; }
  }
  // the cover and the top of the page (docs/itch/img/cover.png and hero.png): the app's own scenery, letters and pets
  const poster = async (name, w, h, css, title, line, pets) => {
    const c = await context({ viewport: { width: w, height: h } }), a = await c.newPage();
    await a.goto(url); await a.waitForTimeout(1500);
    await a.evaluate(([css, title, line, pets]) => {
      document.head.insertAdjacentHTML('beforeend', '<style>.poster{--ps:8;height:100vh!important;max-height:none;border:0}.poster .bubble::after{content:none}' + css + '</style>');
      $('#app').innerHTML = '<div class="cover poster">' + Scenery.html('backyard') + '<h1 class="pf logo">' + title + '</h1><p class="bubble">' + line + '</p><div class="parade">' +
        pets.map(([id, worn, state]) => petFigure(id, worn, 'var(--ps)', '', state)).join('') + '</div></div>';
      bringToLife($('#app'));
    }, [css, title, line, pets]);
    await a.waitForTimeout(700); await a.screenshot({ path: dir + '/' + name + '.png' }); await c.close();
  };
  await poster('a01-cover', 630, 500, '.poster .logo{zoom:1.5;padding-top:12px;margin:0}.poster .bubble{zoom:1.5;margin-top:16px}.poster .parade{bottom:22px}.poster .parade .fig+.fig{margin-left:-40px}.poster .parade .fig:last-child{margin-left:14px}',
    'Task<br>Day Hero', 'Chores with Brazilian pets', [['caramelo', null, 'happy'], ['capi', ['flying_cape'], 'idle'], ['mingau', null, 'happy']]);
  await poster('a02-hero', 1260, 520, '.poster .logo{zoom:2;padding-top:16px;margin:0;white-space:nowrap}.poster .bubble{zoom:1.75;margin-top:19px}.poster .parade{bottom:26px}.poster .parade .fig+.fig{margin-left:8px}.poster .parade .fig:nth-child(4){margin-left:24px}',
    'Task Day Hero', 'House chores become an adventure', [['bicudo', null, 'idle'], ['caramelo', null, 'happy'], ['capi', ['flying_cape'], 'idle'], ['mingau', null, 'happy'], ['soneca', null, 'idle']]);
  // desktop: the kid's home
  const dctx = await context({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  const q = await dctx.newPage();
  await q.goto(url); await q.waitForTimeout(800);
  await q.evaluate(s => { localStorage.clear(); localStorage.setItem(APP.storageKey, s); }, snap);
  await q.reload(); await q.waitForTimeout(1300); await q.addStyleTag({ content: NOBAR });
  await q.evaluate(() => openProfile(S.profiles[1].id)); await q.waitForTimeout(700);
  await q.screenshot({ path: dir + '/d02-home.png' });
  await ctx.close(); await dctx.close();
  return tries;
}
