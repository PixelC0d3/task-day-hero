'use strict';
/* Game content: pets, items, boxes, task packs (requirements, section 8).
 * Sprite files live in assets/sprites/<category>/<id>.png and become the CSS class .sp-<id>.
 * Texts (names, facts...) live in the i18n dictionaries, keyed by these ids. */

const RARITIES = ['common', 'uncommon', 'rare', 'epic'];

const AVATARS = { F: ['girl_1', 'girl_2', 'girl_3'], M: ['boy_1', 'boy_2', 'boy_3'] };

/* Character customization: two recolored layers (assets/sprites/characters/parts/).
 * Hair colors are [main, light]; skin tones are [skin, shade, cheeks]. */
const LOOK_OPTIONS = {
  hair: ['pigtails', 'long', 'puffs', 'short', 'curly', 'cap'],
  outfit: ['dress', 'skirt', 'pants'],
  hairColor: {
    black: ['#1E1612', '#3A2A22'], bluishblack: ['#2A2430', '#4A4058'], darkbrown: ['#2E1E18', '#4A3328'], brown: ['#6B4226', '#8B5A36'],
    auburn: ['#8A4B2A', '#B0683E'], ginger: ['#C2562A', '#E07A45'], blond: ['#D9A441', '#F0CB6E'], white: ['#C9C4BC', '#EEEAE3'],
    pink: ['#E46A8C', '#F4A0B8'], purple: ['#7A4FC0', '#A07AE0'], blue: ['#3F7FD0', '#78A8E8'], green: ['#3A9A5A', '#6CC08A'],
  },
  skin: {
    s1: ['#FCE3CF', '#EBC3A4', '#F4A6A0'], s2: ['#F7D2B0', '#E3AE88', '#F2A0A0'], s3: ['#E8B48A', '#CC946A', '#E58A78'], s4: ['#D9A066', '#BC8450', '#E0866F'],
    s5: ['#B07848', '#94603A', '#C86F5E'], s6: ['#8D5A3B', '#74472D', '#B86352'], s7: ['#5E3A24', '#4A2C1A', '#8E4A3A'],
  },
  eyes: { dark: '#2B2433', brown: '#6B3E1E', hazel: '#9A7426', green: '#2F8F5A', blue: '#2F6FC0', gray: '#6A7480' },
  cloth: { // [main, shade]
    pink: ['#F07FA8', '#D45E8A'], red: ['#E0453A', '#B8342C'], orange: ['#F2A93B', '#D9882A'], yellow: ['#F2B632', '#D9982A'],
    green: ['#5DB35A', '#459A44'], teal: ['#2FA399', '#23827A'], blue: ['#3D7AD9', '#2F5FB0'], denim: ['#3D5A8A', '#2F4770'],
    navy: ['#2F4770', '#22355A'], purple: ['#9C6ADE', '#7C4FC0'], white: ['#F4F0EA', '#CFC8BE'], gray: ['#8C939A', '#6E747A'],
    black: ['#3A3436', '#262224'], brown: ['#8A5A3A', '#6E452C'],
  },
  shoes: { brown: '#5A3A2A', black: '#2B2433', white: '#F4F0EA', red: '#D93B3B', pink: '#F07FA8', blue: '#3D7AD9', yellow: '#F2B632', green: '#5DB35A' },
};
/* The 6 GDD characters as ready-made looks (same colors as the original sprites). */
const LOOK_PRESETS = {
  girl_1: { hair: 'pigtails', hairColor: 'auburn', skin: 's2', eyes: 'dark', outfit: 'dress', top: 'pink', bottom: 'pink', shoes: 'brown' },
  girl_2: { hair: 'long', hairColor: 'bluishblack', skin: 's4', eyes: 'dark', outfit: 'dress', top: 'purple', bottom: 'purple', shoes: 'brown' },
  girl_3: { hair: 'puffs', hairColor: 'darkbrown', skin: 's6', eyes: 'dark', outfit: 'dress', top: 'orange', bottom: 'orange', shoes: 'brown' },
  boy_1: { hair: 'short', hairColor: 'brown', skin: 's2', eyes: 'dark', outfit: 'pants', top: 'teal', bottom: 'denim', shoes: 'brown' },
  boy_2: { hair: 'cap', hairColor: 'black', skin: 's4', eyes: 'dark', outfit: 'pants', top: 'yellow', bottom: 'denim', shoes: 'brown' },
  boy_3: { hair: 'curly', hairColor: 'black', skin: 's6', eyes: 'dark', outfit: 'pants', top: 'green', bottom: 'denim', shoes: 'brown' },
};
/** Keeps only valid choices; anything missing comes from the preset of the avatar. */
function normalizeLook(look, avatar) {
  const base = LOOK_PRESETS[avatar] || LOOK_PRESETS.girl_1;
  const o = Object.assign({}, base, look || {});
  const valid = {
    hair: v => LOOK_OPTIONS.hair.includes(v), outfit: v => LOOK_OPTIONS.outfit.includes(v), hairColor: v => v in LOOK_OPTIONS.hairColor,
    skin: v => v in LOOK_OPTIONS.skin, eyes: v => v in LOOK_OPTIONS.eyes, top: v => v in LOOK_OPTIONS.cloth, bottom: v => v in LOOK_OPTIONS.cloth, shoes: v => v in LOOK_OPTIONS.shoes,
  };
  for (const k of Object.keys(valid)) if (!valid[k](o[k])) o[k] = base[k];
  for (const k of Object.keys(o)) if (!(k in valid)) delete o[k];
  return o;
}

/* Pets (8.1). gender = grammatical gender in Portuguese ('a Capi', 'o Bicudo').
 * anchors = accessory anchor points in sprite pixels: head (hat bottom), neck (collar top), back (center). */
const PETS = [
  { id: 'capi',     gender: 'f', cost: 0,    starter: true, exclusive: 'capi_kerchief', anchors: { head: [3, 3], neck: [6, 8], back: [13, 3] } },
  { id: 'caramelo', gender: 'm', cost: 0,    starter: true, exclusive: 'plaid_bandana', anchors: { head: [3, 3], neck: [6, 8], back: [13, 5] } },
  { id: 'mingau',   gender: 'm', cost: 0,    starter: true, exclusive: 'golden_bell',   anchors: { head: [3, 2], neck: [5, 8], back: [12, 5] } },
  { id: 'bolinha',  gender: 'm', cost: 250,  exclusive: 'wool_beanie',   anchors: { head: [10, 1], neck: [4, 8], back: [12, 3] } },
  { id: 'bicudo',   gender: 'm', cost: 600,  exclusive: 'sailor_hat',    anchors: { head: [13, 1], neck: [12, 8], back: [17, 7] } },
  { id: 'soneca',   gender: 'm', cost: 1000, exclusive: 'nightcap',      anchors: { head: [10, 5], neck: [10, 11], back: [10, 7] } },
  { id: 'dourado',  gender: 'm', cost: 1500, exclusive: 'leaf_crown',    anchors: { head: [8, 1], neck: [8, 9], back: [15, 10] } },
  { id: 'rosinha',  gender: 'f', cost: 2200, exclusive: 'duck_float',    anchors: { head: [6, 3], neck: [6, 8], back: [13, 4] } },
  { id: 'guara',    gender: 'm', cost: 3000, exclusive: 'striped_scarf', anchors: { head: [3, 2], neck: [6, 8], back: [12, 6] } },
  { id: 'pintada',  gender: 'f', cost: 4000, legendary: true, exclusive: 'queen_cape', anchors: { head: [3, 2], neck: [6, 8], back: [12, 5] } },
];

/* Items (8.3). type: avatar = kid accessory, pet = pet accessory, background = house background,
 * treat = consumable for pets, sticker = collectible. pos = top-left of an avatar accessory on the 20x22 character. */
const ITEMS = [
  { id: 'bow',             type: 'avatar',     rarity: 'common',   pos: [12, -2] },
  { id: 'cap',             type: 'avatar',     rarity: 'common',   pos: [4, -3] },
  { id: 'bone_treat',      type: 'treat',      rarity: 'common',   friendship: 5 },
  { id: 'fruit_treat',     type: 'treat',      rarity: 'common',   friendship: 5 },
  { id: 'yellow_kerchief', type: 'pet',        rarity: 'common',   slot: 'neck' },
  { id: 'bg_bedroom',      type: 'background', rarity: 'common',   scene: 'bedroom' },
  { id: 'sticker_capi',    type: 'sticker',    rarity: 'common',   art: 'capi' },
  { id: 'sticker_star',    type: 'sticker',    rarity: 'common',   art: 'star' },
  { id: 'straw_hat',       type: 'avatar',     rarity: 'uncommon', pos: [4, -3] },
  { id: 'sunglasses',      type: 'avatar',     rarity: 'uncommon', pos: [4, 6] },
  { id: 'red_collar',      type: 'pet',        rarity: 'uncommon', slot: 'neck' },
  { id: 'bowtie',          type: 'pet',        rarity: 'uncommon', slot: 'neck' },
  { id: 'bg_backyard',     type: 'background', rarity: 'uncommon', scene: 'backyard' },
  { id: 'bg_beach',        type: 'background', rarity: 'uncommon', scene: 'beach' },
  { id: 'special_treat',   type: 'treat',      rarity: 'uncommon', friendship: 15 },
  { id: 'sticker_toucan',  type: 'sticker',    rarity: 'uncommon', art: 'bicudo' },
  { id: 'flower_crown',    type: 'avatar',     rarity: 'rare',     pos: [4, -2] },
  { id: 'hero_cape',       type: 'avatar',     rarity: 'rare',     pos: [1, 12], back: true },
  { id: 'party_hat',       type: 'pet',        rarity: 'rare',     slot: 'head' },
  { id: 'bg_amazon',       type: 'background', rarity: 'rare',     scene: 'amazon' },
  { id: 'sticker_gold',    type: 'sticker',    rarity: 'rare',     art: 'star', gold: true },
  { id: 'royal_tiara',     type: 'avatar',     rarity: 'epic',     pos: [5, -2] },
  { id: 'butterfly_wings', type: 'pet',        rarity: 'epic',     slot: 'back' },
  { id: 'bg_night',        type: 'background', rarity: 'epic',     scene: 'night' },
  /* exclusive accessories: friendship level 5 (RF-PET-07) */
  { id: 'capi_kerchief', type: 'pet', rarity: 'exclusive', slot: 'neck', pet: 'capi' },
  { id: 'plaid_bandana', type: 'pet', rarity: 'exclusive', slot: 'neck', pet: 'caramelo' },
  { id: 'golden_bell',   type: 'pet', rarity: 'exclusive', slot: 'neck', pet: 'mingau' },
  { id: 'wool_beanie',   type: 'pet', rarity: 'exclusive', slot: 'head', pet: 'bolinha' },
  { id: 'sailor_hat',    type: 'pet', rarity: 'exclusive', slot: 'head', pet: 'bicudo' },
  { id: 'nightcap',      type: 'pet', rarity: 'exclusive', slot: 'head', pet: 'soneca' },
  { id: 'leaf_crown',    type: 'pet', rarity: 'exclusive', slot: 'head', pet: 'dourado' },
  { id: 'duck_float',    type: 'pet', rarity: 'exclusive', slot: 'neck', pet: 'rosinha' },
  { id: 'striped_scarf', type: 'pet', rarity: 'exclusive', slot: 'neck', pet: 'guara' },
  { id: 'queen_cape',    type: 'pet', rarity: 'exclusive', slot: 'back', pet: 'pintada' },
  /* seasonal accessories: only in boxes earned during their season (RF-V1-07) */
  { id: 'santa_hat',     type: 'avatar', rarity: 'seasonal', pos: [4, -4], season: 'christmas' },
  { id: 'country_hat',   type: 'avatar', rarity: 'seasonal', pos: [4, -3], season: 'junina' },
  { id: 'propeller_cap', type: 'avatar', rarity: 'seasonal', pos: [4, -2], season: 'kids' },
];

/* Seasonal events (RF-V1-07). from/to = 'MM-DD', both included. A box earned during a season is a themed box:
 * it has RULES.seasonChance of bringing the season item while the kid does not have it yet. */
const SEASONS = [
  { id: 'christmas', from: '12-01', to: '12-31', item: 'santa_hat',     deco: ['❄️', '🎄', '⭐'] },
  { id: 'junina',    from: '06-01', to: '06-30', item: 'country_hat',   deco: ['🌽', '🔥', '🎉'] },
  { id: 'kids',      from: '10-01', to: '10-12', item: 'propeller_cap', deco: ['🎈', '🪁', '🍭'] },
];

/* Duplicate item → stars (RN-13). */
const DUPLICATE_STARS = { common: 5, uncommon: 10, rare: 20, epic: 40 };

/* Daily boxes (RN-09 to RN-11): minStreak = first streak of the tier, odds in %. */
const TIERS = [
  { id: 'cardboard', minStreak: 1,  stars: [10, 20], odds: { common: 80, uncommon: 20 } },
  { id: 'wood',      minStreak: 3,  stars: [15, 30], odds: { common: 60, uncommon: 30, rare: 10 } },
  { id: 'silver',    minStreak: 7,  stars: [25, 40], odds: { uncommon: 60, rare: 30, epic: 10 } },
  { id: 'gold',      minStreak: 14, stars: [35, 60], odds: { rare: 70, epic: 30 } },
  { id: 'crystal',   minStreak: 30, stars: [50, 80], odds: { epic: 100 } },
];

/* RN-14: real-life vouchers on the box of these streak milestones, then every 30 days. */
const VOUCHER_MILESTONES = [7, 14, 21, 30];
const VOUCHER_EVERY = 30;

/* RN-16 / RN-17 friendship. */
const FRIENDSHIP = { perTask: 2, perPet: 1, max: 100, levels: [0, 20, 40, 60, 80] };

/* Task packs by age (8.4): [emoji, i18n key, stars]. All required, Monday to Saturday. */
const TASK_PACKS = {
  kids: [['🛏️', 'pack.kids.1', 5], ['🧸', 'pack.kids.2', 10], ['🪥', 'pack.kids.3', 5], ['👕', 'pack.kids.4', 5], ['🍽️', 'pack.kids.5', 10], ['🪴', 'pack.kids.6', 5], ['🎒', 'pack.kids.7', 10]],
  tweens: [['🛏️', 'pack.tweens.1', 10], ['🧽', 'pack.tweens.2', 20], ['🧹', 'pack.tweens.3', 10], ['👚', 'pack.tweens.4', 10], ['🗑️', 'pack.tweens.5', 5], ['📚', 'pack.tweens.6', 10], ['🚿', 'pack.tweens.7', 5]],
};
const PACK_DAYS = [1, 2, 3, 4, 5, 6];
/* Task templates (RF-TAR-02): a catalog by age, simplest first, that parents tick to add.
 * [id, age, group, emoji, stars, days]; the title is t('tpl.' + id); days default to Monday–Saturday. */
const TEMPLATE_AGES = ['3-5', '6-8', '9-12', '13+'];
const TEMPLATE_GROUPS = [['self', '🧼'], ['home', '🏠'], ['school', '📚']];
const SCHOOL_DAYS = [1, 2, 3, 4, 5], SCHOOL_NIGHTS = [0, 1, 2, 3, 4], SATURDAY = [6];
const TASK_TEMPLATES = [
  ['a3.teeth', '3-5', 'self', '🪥', 5], ['a3.hands', '3-5', 'self', '🧼', 5], ['a3.dress', '3-5', 'self', '👕', 5], ['a3.shoes', '3-5', 'self', '👟', 5], ['a3.pajamas', '3-5', 'self', '🌙', 5],
  ['a3.toys', '3-5', 'home', '🧸', 5], ['a3.laundry', '3-5', 'home', '🧦', 5], ['a3.napkins', '3-5', 'home', '🍽️', 5], ['a3.plant', '3-5', 'home', '💧', 5], ['a3.pet', '3-5', 'home', '🐶', 5], ['a3.books', '3-5', 'home', '📖', 5],
  ['a3.story', '3-5', 'school', '📖', 5], ['a3.draw', '3-5', 'school', '🎨', 5], ['a3.backpack', '3-5', 'school', '🎒', 5, SCHOOL_DAYS],
  ['a6.teeth', '6-8', 'self', '🪥', 5], ['a6.bath', '6-8', 'self', '🚿', 5], ['a6.bed', '6-8', 'self', '🛏️', 5], ['a6.clothes', '6-8', 'self', '👚', 5],
  ['a6.room', '6-8', 'home', '🧸', 10], ['a6.table', '6-8', 'home', '🍽️', 10], ['a6.plate', '6-8', 'home', '🥛', 5], ['a6.sort', '6-8', 'home', '🧺', 10], ['a6.socks', '6-8', 'home', '🧦', 5],
  ['a6.plants', '6-8', 'home', '🪴', 5], ['a6.pet', '6-8', 'home', '🐱', 10],
  ['a6.homework', '6-8', 'school', '📚', 10, SCHOOL_DAYS], ['a6.read', '6-8', 'school', '📖', 10], ['a6.backpack', '6-8', 'school', '🎒', 5, SCHOOL_NIGHTS], ['a6.notes', '6-8', 'school', '✏️', 5, SCHOOL_DAYS],
  ['a9.room', '9-12', 'self', '🛏️', 10], ['a9.bathroom', '9-12', 'self', '🚿', 5], ['a9.fold', '9-12', 'self', '👚', 10],
  ['a9.dishes', '9-12', 'home', '🧽', 20], ['a9.sweep', '9-12', 'home', '🧹', 10], ['a9.trash', '9-12', 'home', '🗑️', 10], ['a9.line', '9-12', 'home', '🧺', 10], ['a9.snack', '9-12', 'home', '🥪', 10],
  ['a9.walk', '9-12', 'home', '🐾', 15], ['a9.dust', '9-12', 'home', '🪣', 10, SATURDAY], ['a9.sheets', '9-12', 'home', '🛏️', 15, SATURDAY],
  ['a9.homework', '9-12', 'school', '📚', 10, SCHOOL_DAYS], ['a9.study', '9-12', 'school', '✏️', 15, SCHOOL_DAYS], ['a9.read', '9-12', 'school', '📖', 10], ['a9.backpack', '9-12', 'school', '🎒', 5, SCHOOL_NIGHTS],
  ['a9.practice', '9-12', 'school', '🎹', 10],
  ['a13.room', '13+', 'self', '🛏️', 10], ['a13.wake', '13+', 'self', '☀️', 10, SCHOOL_DAYS], ['a13.wash', '13+', 'self', '🧺', 20, SATURDAY],
  ['a13.cook', '13+', 'home', '🍳', 20], ['a13.dishes', '13+', 'home', '🧽', 20], ['a13.trash', '13+', 'home', '🗑️', 10], ['a13.sibling', '13+', 'home', '🧩', 15],
  ['a13.bathroom', '13+', 'home', '🛁', 20, SATURDAY], ['a13.mop', '13+', 'home', '🪣', 15, SATURDAY], ['a13.windows', '13+', 'home', '🪟', 15, SATURDAY], ['a13.shopping', '13+', 'home', '🥕', 15, SATURDAY],
  ['a13.homework', '13+', 'school', '📚', 15, SCHOOL_DAYS], ['a13.study', '13+', 'school', '✏️', 20, SCHOOL_DAYS], ['a13.read', '13+', 'school', '📖', 10], ['a13.plan', '13+', 'school', '📅', 10, [1]],
].map(([id, age, group, icon, stars, days]) => ({ id, age, group, icon, stars, days: (days || PACK_DAYS).slice() }));
const DIFFICULTY = { easy: 5, medium: 10, challenge: 20 };

/* Praise lines drawn at approval (8.5). */
const PRAISES = ['praise.1', 'praise.2', 'praise.3', 'praise.4', 'praise.5', 'praise.6', 'praise.7', 'praise.8'];

/* RF-JOG-01: games of the Play area; their pictures come from tools/task_icons.py like the task ones. */
const GAME_ICONS = { ttt: '⭕', checkers: '🏁', blocks: '🧱', volley: '🏐', bubbles: '🫧', memory: '🃏' };

const TASK_ICONS = ['🛏️', '🧸', '🪥', '👕', '👚', '🍽️', '🪴', '🎒', '🧽', '🧹', '🗑️', '📚', '🚿', '🐶', '🐱', '🧺', '🥗', '🍎', '🥛', '🧦', '👟', '🧼', '🪣', '🌱', '✏️', '🎹', '⚽', '🚲', '📖', '🧩', '🛁', '💧', '🌙', '☀️', '🦷', '🍳', '🥕', '🧃', '🪟', '🚪', '🎨', '🥪', '🐾', '📅'];

const SECURITY_QUESTIONS = ['security.q1', 'security.q2', 'security.q3', 'security.q4'];

/* Lookups */
const PET = Object.fromEntries(PETS.map(p => [p.id, p]));
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const CATALOG = ITEMS.filter(i => RARITIES.includes(i.rarity)); // the 24 box items

/* Achievements (RF-V1-03): each one is earned once, when value(P) reaches goal. */
const friendTop = P => Math.max(0, ...Object.values(P.pets).map(p => FRIENDSHIP.levels.filter(x => p.friendship >= x).length));
const ACHIEVEMENTS = [
  { id: 'first_task',  icon: '✅', goal: 1,    value: P => P.stats.tasksApproved },
  { id: 'tasks_25',    icon: '🧹', goal: 25,   value: P => P.stats.tasksApproved },
  { id: 'tasks_100',   icon: '🏅', goal: 100,  value: P => P.stats.tasksApproved },
  { id: 'first_day',   icon: '🎯', goal: 1,    value: P => P.stats.daysCompleted },
  { id: 'streak_3',    icon: '🔥', goal: 3,    value: P => P.bestStreak },
  { id: 'streak_7',    icon: '📅', goal: 7,    value: P => P.bestStreak },
  { id: 'streak_30',   icon: '🌟', goal: 30,   value: P => P.bestStreak },
  { id: 'first_box',   icon: '🎁', goal: 1,    value: P => P.stats.boxesOpened },
  { id: 'boxes_30',    icon: '🧰', goal: 30,   value: P => P.stats.boxesOpened },
  { id: 'stars_1000',  icon: '⭐', goal: 1000, value: P => P.starsTotal },
  { id: 'best_friend', icon: '💛', goal: FRIENDSHIP.levels.length, value: friendTop },
  { id: 'collector',   icon: '🎒', goal: CATALOG.length, value: P => CATALOG.filter(it => P.collected[it.id]).length },
  { id: 'all_pets',    icon: '🐾', goal: PETS.length, value: P => PETS.filter(p => P.pets[p.id]).length },
];
