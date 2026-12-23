'use strict';
/* Coins and the shop (RF-MOE-01..05). Two rewards with two origins: stars come only from tasks (Engine.credit);
 * playing, caring for the pets and the daily box give coins (P.coins), which buy food, clothes and accessories.
 * Coins are earned only by playing and never cost real money (RN-22). */

/** Adds coins and returns how many. */
Engine.earnCoins = (P, n) => {
  n = Math.max(0, Math.round(n));
  P.coins += n;
  return n;
};
/* What already came in today: from the games, and from playing with the pet at home. */
const coinDay = P => (P.coinDay && P.coinDay.date === Dates.today() ? P.coinDay : { date: Dates.today(), games: 0, pokes: 0 });
/** RF-MOE-02: the coins the games gave today, and the most they give in a day (no reason to play all day long). */
Engine.coinsToday = P => ({ today: coinDay(P).games, max: COINS.gamesPerDay });
/** The end of a game: gives its coins, up to the limit of the day. win: true, false or null (draw); value: the points. */
Engine.gameCoins = (P, id, { win, value }) => {
  const rate = GAME_COINS[id], day = coinDay(P);
  const won = !rate ? 0 : typeof rate === 'function' ? Math.round(rate(value)) : rate[win ? 0 : win === false ? 2 : 1];
  const coins = Engine.earnCoins(P, Math.min(won, GAME_COINS_MAX, COINS.gamesPerDay - day.games));
  P.coinDay = Object.assign({}, day, { games: day.games + coins });
  return { coins, today: P.coinDay.games, max: COINS.gamesPerDay };
};
/** Playing with the companion at home: 1 coin, in the first times of the day. */
Engine.pokePet = P => {
  const day = coinDay(P);
  if (day.pokes >= COINS.pokesPerDay) return 0;
  P.coinDay = Object.assign({}, day, { pokes: day.pokes + 1 });
  return Engine.earnCoins(P, 1);
};

/* ---------- the shop (RF-MOE-03, RF-MOE-04) ---------- */
/** What an item costs, or null when it is not for sale: stickers, and what only a pet's friendship or a season gives. */
Engine.price = id => {
  const it = ITEM[id];
  return it && it.type !== 'sticker' && PRICES[it.rarity] ? it.price || PRICES[it.rarity] : null;
};
/** One shelf ('treat', 'pet', 'avatar' or 'background'), from the cheapest to the dearest. */
Engine.shop = type => ITEMS.filter(it => it.type === type && Engine.price(it.id)).sort((a, b) => Engine.price(a.id) - Engine.price(b.id));
/** Buys one; only food can be bought again. When it is not possible, code says why: 'none', 'owned' or 'poor' (missing = coins to go). */
Engine.buy = (P, id) => {
  const price = Engine.price(id);
  if (!price) return { ok: false, code: 'none' };
  if (ITEM[id].type !== 'treat' && Engine.owns(P, id)) return { ok: false, code: 'owned' };
  if (P.coins < price) return { ok: false, code: 'poor', missing: price - P.coins };
  P.coins -= price;
  Engine.give(P, id);
  Engine.checkAchievements(P); // what was bought counts for the collection too
  return { ok: true, price };
};
