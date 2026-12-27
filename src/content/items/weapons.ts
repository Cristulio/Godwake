import { WeaponSchema, type Weapon } from '../../schemas/item';

export const LONGSWORD: Weapon = WeaponSchema.parse({
  id: 'longsword',
  kind: 'weapon',
  name: 'Longsword',
  affinity: 'fighter',
  category: 'martial',
  damage: '1d8',
  damageType: 'slashing',
  properties: ['versatile'],
  versatileDamage: '1d10',
  cost: 30,
  rarity: 'common',
});

export const DAGGER: Weapon = WeaponSchema.parse({
  id: 'dagger',
  kind: 'weapon',
  name: 'Dagger',
  affinity: 'rogue',
  attackMod: 1,
  category: 'simple',
  damage: '1d4',
  damageType: 'piercing',
  properties: ['finesse', 'light'],
  cost: 4,
  rarity: 'common',
});

export const SHORTBOW: Weapon = WeaponSchema.parse({
  id: 'shortbow',
  kind: 'weapon',
  name: 'Shortbow',
  affinity: 'ranger',
  attackMod: 2,
  category: 'simple',
  damage: '1d6',
  damageType: 'piercing',
  properties: ['ammunition', 'two-handed'],
  range: [80, 320],
  cost: 25,
  rarity: 'common',
});

export const GREATSWORD: Weapon = WeaponSchema.parse({
  id: 'greatsword',
  kind: 'weapon',
  name: 'Greatsword',
  affinity: 'barbarian',
  category: 'martial',
  damage: '2d6',
  damageType: 'slashing',
  properties: ['heavy', 'two-handed'],
  cost: 60,
  rarity: 'common',
});

export const WARHAMMER: Weapon = WeaponSchema.parse({
  id: 'warhammer',
  kind: 'weapon',
  name: 'Warhammer',
  affinity: 'fighter',
  category: 'martial',
  damage: '1d8',
  damageType: 'bludgeoning',
  properties: ['versatile'],
  versatileDamage: '1d10',
  cost: 30,
  rarity: 'common',
});

export const RAPIER: Weapon = WeaponSchema.parse({
  id: 'rapier',
  kind: 'weapon',
  name: 'Rapier',
  affinity: 'rogue',
  category: 'martial',
  damage: '1d8',
  damageType: 'piercing',
  properties: ['finesse'],
  cost: 40,
  rarity: 'common',
});

export const MACE: Weapon = WeaponSchema.parse({
  id: 'mace',
  kind: 'weapon',
  name: 'Mace',
  affinity: 'fighter',
  category: 'simple',
  damage: '1d6',
  damageType: 'bludgeoning',
  properties: [],
  cost: 5,
  rarity: 'common',
  description: 'An iron head on a short handle.',
});

export const QUARTERSTAFF: Weapon = WeaponSchema.parse({
  id: 'quarterstaff',
  kind: 'weapon',
  name: 'Quarterstaff',
  affinity: 'wizard',
  category: 'simple',
  damage: '1d6',
  damageType: 'bludgeoning',
  properties: ['versatile'],
  versatileDamage: '1d8',
  cost: 3,
  rarity: 'common',
  description: 'An ash pole nobody looks at twice.',
});

export const BATTLEAXE: Weapon = WeaponSchema.parse({
  id: 'battleaxe',
  kind: 'weapon',
  name: 'Battleaxe',
  affinity: 'fighter',
  category: 'martial',
  damage: '1d8',
  damageType: 'slashing',
  properties: ['versatile'],
  versatileDamage: '1d10',
  cost: 30,
  rarity: 'common',
  description: 'It started out splitting firewood.',
});

export const FLAIL: Weapon = WeaponSchema.parse({
  id: 'flail',
  kind: 'weapon',
  name: 'Flail',
  affinity: 'fighter',
  category: 'martial',
  damage: '1d8',
  damageType: 'bludgeoning',
  properties: [],
  cost: 25,
  rarity: 'common',
  description: 'A spiked ball on a chain, hard on your own knees.',
});

export const GREATAXE: Weapon = WeaponSchema.parse({
  id: 'greataxe',
  kind: 'weapon',
  name: 'Greataxe',
  affinity: 'barbarian',
  category: 'martial',
  damage: '1d12',
  damageType: 'slashing',
  properties: ['heavy', 'two-handed'],
  cost: 30,
  rarity: 'common',
  description: 'You swing it with your whole back.',
});

export const JAVELIN: Weapon = WeaponSchema.parse({
  id: 'javelin',
  kind: 'weapon',
  name: 'Javelin',
  affinity: 'barbarian',
  category: 'simple',
  damage: '1d6',
  damageType: 'piercing',
  properties: [],
  cost: 5,
  rarity: 'common',
  description: 'A light spear with a worn grip.',
});

export const LONGBOW: Weapon = WeaponSchema.parse({
  id: 'longbow',
  kind: 'weapon',
  name: 'Longbow',
  affinity: 'ranger',
  damageMod: 1,
  category: 'martial',
  damage: '1d8',
  damageType: 'piercing',
  properties: ['ammunition', 'two-handed', 'heavy'],
  range: [150, 600],
  cost: 50,
  rarity: 'common',
  description: 'Yew, and taller than you are.',
});

export const SHORTSWORD: Weapon = WeaponSchema.parse({
  id: 'shortsword',
  kind: 'weapon',
  name: 'Shortsword',
  affinity: 'rogue',
  damageMod: 1,
  category: 'martial',
  damage: '1d6',
  damageType: 'piercing',
  properties: ['finesse', 'light'],
  cost: 10,
  rarity: 'common',
  description: 'Short enough to swing in a narrow hall.',
});

export const HAND_CROSSBOW: Weapon = WeaponSchema.parse({
  id: 'hand-crossbow',
  kind: 'weapon',
  name: 'Hand Crossbow',
  affinity: 'ranger',
  attackMod: 1,
  damageMod: 1,
  category: 'martial',
  damage: '1d6',
  damageType: 'piercing',
  properties: ['light', 'ammunition', 'loading'],
  range: [30, 120],
  cost: 40,
  rarity: 'common',
  description: 'One attack per action, even with Extra Attack. Fits under a cloak.',
});

export const SICKLE: Weapon = WeaponSchema.parse({
  id: 'sickle',
  kind: 'weapon',
  name: 'Sickle',
  affinity: 'druid',
  category: 'simple',
  damage: '1d4',
  damageType: 'slashing',
  properties: ['light'],
  cost: 4,
  rarity: 'common',
  description: 'Good for herbs and good for throats.',
});

// Wild Shape natural weapons — never sold or rolled (absent from the loot/shop
// pools, which draw from explicit id lists). Resolved only when the engine swaps
// the druid's attack to its beast profile (beastWeaponId picks the level tier,
// mirroring the monk's martialArtsWeaponId ladder). `casterWeapon` is the
// load-bearing flag: the claw attacks AND damages off the druid's WISDOM
// (spellcasting mod, read in playerAttack) — the borrowed body fights with the
// druid's communion with the wild, not the caster's dumped STR/DEX. Affinity
// grants the matched-weapon edge. The claw is the beast form's whole offense,
// so each tier must out-bite the simple arms the druid drops to wear it.
// Dice/mods are PROVISIONAL martial-beast numbers — the end-of-campaign sim
// batch calibrates them against the druid band.
export const BEAST_CLAWS: Weapon = WeaponSchema.parse({
  id: 'beast-claws',
  kind: 'weapon',
  name: 'Beast Claws',
  affinity: 'druid',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 1,
  category: 'simple',
  damage: '1d8',
  damageType: 'slashing',
  properties: ['finesse', 'light'],
  cost: 0,
  rarity: 'common',
  description: 'The claws of your beast shape.',
});

export const BEAST_CLAWS_ELDER: Weapon = WeaponSchema.parse({
  id: 'beast-claws-elder',
  kind: 'weapon',
  name: 'Elder Claws',
  affinity: 'druid',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 2,
  category: 'simple',
  damage: '1d10',
  damageType: 'slashing',
  properties: ['finesse', 'light'],
  cost: 0,
  rarity: 'common',
  description: 'Bigger claws for an older shape.',
});

export const BEAST_CLAWS_PRIMAL: Weapon = WeaponSchema.parse({
  id: 'beast-claws-primal',
  kind: 'weapon',
  name: 'Primal Claws',
  affinity: 'druid',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 3,
  category: 'simple',
  damage: '2d6',
  damageType: 'slashing',
  properties: ['finesse', 'light'],
  cost: 0,
  rarity: 'common',
  description: 'Claws from before animals had names.',
});

export const DIRE_CLAWS: Weapon = WeaponSchema.parse({
  id: 'dire-claws',
  kind: 'weapon',
  name: 'Dire Claws',
  affinity: 'druid',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 3,
  category: 'martial',
  damage: '1d10',
  damageType: 'slashing',
  properties: ['finesse'],
  cost: 0,
  rarity: 'common',
  description: 'The claws of a Circle of the Moon shape.',
});

export const DIRE_CLAWS_SAVAGE: Weapon = WeaponSchema.parse({
  id: 'dire-claws-savage',
  kind: 'weapon',
  name: 'Savage Claws',
  affinity: 'druid',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 4,
  category: 'martial',
  damage: '2d6',
  damageType: 'slashing',
  properties: ['finesse'],
  cost: 0,
  rarity: 'common',
  description: 'These go for the throat.',
});

export const DIRE_CLAWS_APEX: Weapon = WeaponSchema.parse({
  id: 'dire-claws-apex',
  kind: 'weapon',
  name: 'Apex Claws',
  affinity: 'druid',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 5,
  category: 'martial',
  damage: '2d8',
  damageType: 'slashing',
  properties: ['finesse'],
  cost: 0,
  rarity: 'common',
  description: 'Nothing in the forest ever hunted this shape.',
});

// Shape Change dragon claws — never sold or rolled (absent from the loot/shop
// pools, which draw from explicit id lists). Resolved only when the engine swaps
// the wizard's attack to its dragon profile. `casterWeapon` makes the claw
// attack AND damage off the wizard's INTELLIGENCE (spellcasting mod, read in
// playerAttack) — the dragon strikes with the will that shaped it, not the
// wizard's dumped STR. The +3 to-hit / +3 damage that make the claws "hit like
// a +3 enchanted weapon" are applied in playerAttack (gated on isDragonForm),
// NOT baked here. The 3d8 rend is a PROVISIONAL martial-beast number (a L17+
// capstone claw threatening elite-weapon damage per swing, three swings per
// Attack) — the end-of-campaign sim batch calibrates it.
export const DRAGON_CLAWS: Weapon = WeaponSchema.parse({
  id: 'dragon-claws',
  kind: 'weapon',
  name: 'Dragon Claws',
  affinity: 'wizard',
  casterWeapon: true,
  category: 'martial',
  damage: '3d8',
  damageType: 'slashing',
  properties: [],
  cost: 0,
  rarity: 'common',
  description: 'Each one is as long as a sword.',
});

// Avatar of the Wilds bear claws — the druid counterpart to the dragon claws,
// never sold or rolled (absent from the loot/shop pools, which draw from explicit
// id lists). Resolved only when the engine swaps the druid's attack to its Great
// Bear profile. `casterWeapon` makes the claw attack AND damage off the druid's
// WISDOM (spellcasting mod, read in playerAttack) — the bear strikes with the
// wild that shaped it, not the druid's dumped STR. The +3/+3 form edge is applied
// in playerAttack (gated on isBearForm), NOT baked here. The 2d12 rend is a
// PROVISIONAL number (the heaviest single claw in the game, two swings per Attack,
// the apex of the druid's beast ladder) — the end-of-campaign sim batch calibrates it.
export const WORLDBEAR_CLAWS: Weapon = WeaponSchema.parse({
  id: 'worldbear-claws',
  kind: 'weapon',
  name: 'Worldbear Claws',
  affinity: 'druid',
  casterWeapon: true,
  category: 'martial',
  damage: '2d12',
  damageType: 'slashing',
  properties: [],
  cost: 0,
  rarity: 'common',
  description: 'Paws the size of shields.',
});

// Monk Martial Arts fists — VIRTUAL attack profiles, never owned, sold, rolled,
// or equipped (a monk's unarmed state is an EMPTY main-hand; these ids exist only
// inside the attack dispatch, which swaps the swing to the level-appropriate die
// via martialArtsWeaponId). Finesse so the strike rides the monk's DEX; affinity
// grants the matched edge. The die grows with the school: d6 → d8 (L5) →
// d10 (L11) → d12 (L17). Not flagged monkWeapon — they ARE the unarmed strike,
// not an arm that keeps the kit.
export const MONK_FISTS: Weapon = WeaponSchema.parse({
  id: 'monk-fists',
  kind: 'weapon',
  name: 'Fists',
  affinity: 'monk',
  category: 'simple',
  damage: '1d6',
  damageType: 'bludgeoning',
  properties: ['finesse', 'light'],
  cost: 0,
  rarity: 'common',
  description: 'Your bare hands.',
});

export const MONK_FISTS_ADEPT: Weapon = WeaponSchema.parse({
  id: 'monk-fists-adept',
  kind: 'weapon',
  name: 'Fists',
  affinity: 'monk',
  category: 'simple',
  damage: '1d8',
  damageType: 'bludgeoning',
  properties: ['finesse', 'light'],
  cost: 0,
  rarity: 'common',
  description: 'Hard knuckles from years of practice.',
});

export const MONK_FISTS_MASTER: Weapon = WeaponSchema.parse({
  id: 'monk-fists-master',
  kind: 'weapon',
  name: 'Fists',
  affinity: 'monk',
  category: 'simple',
  damage: '1d10',
  damageType: 'bludgeoning',
  properties: ['finesse', 'light'],
  cost: 0,
  rarity: 'common',
  description: 'They can crack a shield.',
});

export const MONK_FISTS_GRANDMASTER: Weapon = WeaponSchema.parse({
  id: 'monk-fists-grandmaster',
  kind: 'weapon',
  name: 'Fists',
  affinity: 'monk',
  category: 'simple',
  damage: '1d12',
  damageType: 'bludgeoning',
  properties: ['finesse', 'light'],
  cost: 0,
  rarity: 'common',
  description: 'Each punch lands like a falling beam.',
});

// Bespoke monk arms (monkWeapon) — the weapons drilled into the forms. Wielding
// one KEEPS the Ki kit (Flurry / Patient Defense / Stunning Strike and the Ki
// per-hit riders) but the swing is the weapon's own: its listed die, rolled
// affixes, and +N enhancement REPLACE the level-scaled Martial Arts die and the
// unarmed damage edge. That's the trade — the empty hand grows forever and hits
// a little harder bare; the temple arm is the gear path, carrying the per-hit
// rolls a bare-handed striker has no main-hand slot for. Rollable monk loot
// (rollItem.MONK_WEAPON_BASE_IDS); an ordinary weapon stills the kit entirely.
export const MONK_WAR_STAFF: Weapon = WeaponSchema.parse({
  id: 'monk-war-staff',
  kind: 'weapon',
  name: 'War Staff',
  affinity: 'monk',
  monkWeapon: true,
  category: 'simple',
  damage: '1d6',
  versatileDamage: '1d8',
  damageType: 'bludgeoning',
  properties: ['finesse', 'versatile'],
  cost: 30,
  rarity: 'common',
  description: 'Hardwood, polished by years of practice.',
});

export const MONK_PAIRED_KAMA: Weapon = WeaponSchema.parse({
  id: 'monk-paired-kama',
  kind: 'weapon',
  name: 'Paired Kama',
  affinity: 'monk',
  monkWeapon: true,
  category: 'simple',
  damage: '1d4',
  damageType: 'slashing',
  properties: ['finesse', 'light'],
  cost: 30,
  rarity: 'common',
  description: 'Two short blades, always sharpened together.',
});

export const MONK_TEMPLE_GLAIVE: Weapon = WeaponSchema.parse({
  id: 'monk-temple-glaive',
  kind: 'weapon',
  name: 'Temple Glaive',
  affinity: 'monk',
  monkWeapon: true,
  category: 'simple',
  damage: '1d6',
  damageType: 'slashing',
  properties: ['finesse', 'reach'],
  cost: 35,
  rarity: 'common',
  description: 'Temple gate guards trained with these.',
});

// The Bard's War Lute — a CHA caster-weapon. Its attack AND damage scale off the
// bard's spellcasting (Charisma) modifier rather than STR/DEX (the `casterWeapon`
// flag, read in playerAttack), striking with resonant thunder. The "wand" the
// caster-leaning Lore bard fights with — one-handed, leaving the off-hand free
// for a caster orb. Affinity grants the matched-weapon edge in a bard's hands.
export const WAR_LUTE: Weapon = WeaponSchema.parse({
  id: 'war-lute',
  kind: 'weapon',
  name: 'War Lute',
  affinity: 'bard',
  casterWeapon: true,
  category: 'simple',
  damage: '1d8',
  damageType: 'thunder',
  properties: [],
  cost: 40,
  rarity: 'common',
  description: 'Bards attack with Charisma. Swings like a club and still holds a tune.',
});

export const ALL_WEAPONS: Weapon[] = [
  LONGSWORD,
  WAR_LUTE,
  DAGGER,
  SHORTBOW,
  GREATSWORD,
  WARHAMMER,
  RAPIER,
  MACE,
  QUARTERSTAFF,
  BATTLEAXE,
  FLAIL,
  GREATAXE,
  JAVELIN,
  LONGBOW,
  SHORTSWORD,
  HAND_CROSSBOW,
  SICKLE,
  BEAST_CLAWS,
  BEAST_CLAWS_ELDER,
  BEAST_CLAWS_PRIMAL,
  DIRE_CLAWS,
  DIRE_CLAWS_SAVAGE,
  DIRE_CLAWS_APEX,
  DRAGON_CLAWS,
  WORLDBEAR_CLAWS,
  MONK_FISTS,
  MONK_FISTS_ADEPT,
  MONK_FISTS_MASTER,
  MONK_FISTS_GRANDMASTER,
  MONK_WAR_STAFF,
  MONK_PAIRED_KAMA,
  MONK_TEMPLE_GLAIVE,
];
