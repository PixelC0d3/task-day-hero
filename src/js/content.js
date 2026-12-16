'use strict';
/* Game content: pets, items, boxes, task packs (requirements, section 8).
 * Sprite files live in assets/sprites/<category>/<id>.png and become the CSS class .sp-<id>.
 * Texts (names, facts...) live in the i18n dictionaries, keyed by these ids. */

const RARITIES = ['common', 'uncommon', 'rare', 'epic'];

const AVATARS = { F: ['girl_1', 'girl_2', 'girl_3'], M: ['boy_1', 'boy_2', 'boy_3'] };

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
const DIFFICULTY = { easy: 5, medium: 10, challenge: 20 };

/* Praise lines drawn at approval (8.5). */
const PRAISES = ['praise.1', 'praise.2', 'praise.3', 'praise.4', 'praise.5', 'praise.6', 'praise.7', 'praise.8'];

const TASK_ICONS = ['🛏️', '🧸', '🪥', '👕', '👚', '🍽️', '🪴', '🎒', '🧽', '🧹', '🗑️', '📚', '🚿', '🐶', '🐱', '🧺', '🥗', '🍎', '🥛', '🧦', '👟', '🧼', '🪣', '🌱', '✏️', '🎹', '⚽', '🚲', '📖', '🧩', '🛁', '💧', '🌙', '☀️', '🦷', '🍳', '🥕', '🧃', '🪟', '🚪'];

const SECURITY_QUESTIONS = ['security.q1', 'security.q2', 'security.q3', 'security.q4'];

/* Lookups */
const PET = Object.fromEntries(PETS.map(p => [p.id, p]));
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const CATALOG = ITEMS.filter(i => RARITIES.includes(i.rarity)); // the 24 box items
