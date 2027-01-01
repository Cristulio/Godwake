import { WeaponSchema, type Weapon } from '../../schemas/item';

export const LONGSWORD: Weapon = WeaponSchema.parse({
  id: 'longsword',
  kind: 'weapon',
  name: 'Longsword',
  damageMod: 1,
  category: 'martial',
  damage: '1d8',
  damageType: 'slashing',
  properties: ['versatile'],
  versatileDamage: '1d10',
});

export const DAGGER: Weapon = WeaponSchema.parse({
  id: 'dagger',
  kind: 'weapon',
  name: 'Dagger',
  attackMod: 1,
  category: 'simple',
  damage: '1d4',
  damageType: 'piercing',
  properties: ['finesse', 'light'],
});

export const RAPIER: Weapon = WeaponSchema.parse({
  id: 'rapier',
  kind: 'weapon',
  name: 'Rapier',
  damageMod: 1,
  category: 'martial',
  damage: '1d8',
  damageType: 'piercing',
  properties: ['finesse'],
});

export const QUARTERSTAFF: Weapon = WeaponSchema.parse({
  id: 'quarterstaff',
  kind: 'weapon',
  name: 'Quarterstaff',
  damageMod: 1,
  category: 'simple',
  damage: '1d6',
  damageType: 'bludgeoning',
  properties: ['versatile'],
  versatileDamage: '1d8',
});

export const GREATAXE: Weapon = WeaponSchema.parse({
  id: 'greataxe',
  kind: 'weapon',
  name: 'Greataxe',
  damageMod: 1,
  category: 'martial',
  damage: '1d12',
  damageType: 'slashing',
  properties: ['heavy', 'two-handed'],
});

export const LONGBOW: Weapon = WeaponSchema.parse({
  id: 'longbow',
  kind: 'weapon',
  name: 'Longbow',
  damageMod: 2,
  category: 'martial',
  damage: '1d8',
  damageType: 'piercing',
  properties: ['ammunition', 'two-handed', 'heavy'],
  range: [150, 600],
});

export const SHORTSWORD: Weapon = WeaponSchema.parse({
  id: 'shortsword',
  kind: 'weapon',
  name: 'Shortsword',
  damageMod: 2,
  category: 'martial',
  damage: '1d6',
  damageType: 'piercing',
  properties: ['finesse', 'light'],
});

export const SICKLE: Weapon = WeaponSchema.parse({
  id: 'sickle',
  kind: 'weapon',
  name: 'Sickle',
  damageMod: 1,
  category: 'simple',
  damage: '1d4',
  damageType: 'slashing',
  properties: ['light'],
});

// Wild Shape natural weapons — never offered. Resolved only when the engine swaps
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
  casterWeapon: true,
  attackMod: 1,
  damageMod: 2,
  category: 'simple',
  damage: '1d8',
  damageType: 'slashing',
  properties: ['finesse', 'light'],
});

export const BEAST_CLAWS_ELDER: Weapon = WeaponSchema.parse({
  id: 'beast-claws-elder',
  kind: 'weapon',
  name: 'Elder Claws',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 3,
  category: 'simple',
  damage: '1d10',
  damageType: 'slashing',
  properties: ['finesse', 'light'],
});

export const BEAST_CLAWS_PRIMAL: Weapon = WeaponSchema.parse({
  id: 'beast-claws-primal',
  kind: 'weapon',
  name: 'Primal Claws',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 4,
  category: 'simple',
  damage: '2d6',
  damageType: 'slashing',
  properties: ['finesse', 'light'],
});

export const DIRE_CLAWS: Weapon = WeaponSchema.parse({
  id: 'dire-claws',
  kind: 'weapon',
  name: 'Dire Claws',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 4,
  category: 'martial',
  damage: '1d10',
  damageType: 'slashing',
  properties: ['finesse'],
});

export const DIRE_CLAWS_SAVAGE: Weapon = WeaponSchema.parse({
  id: 'dire-claws-savage',
  kind: 'weapon',
  name: 'Savage Claws',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 5,
  category: 'martial',
  damage: '2d6',
  damageType: 'slashing',
  properties: ['finesse'],
});

export const DIRE_CLAWS_APEX: Weapon = WeaponSchema.parse({
  id: 'dire-claws-apex',
  kind: 'weapon',
  name: 'Apex Claws',
  casterWeapon: true,
  attackMod: 1,
  damageMod: 6,
  category: 'martial',
  damage: '2d8',
  damageType: 'slashing',
  properties: ['finesse'],
});

// Shape Change dragon claws — never offered. Resolved only when the engine swaps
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
  casterWeapon: true,
  damageMod: 1,
  category: 'martial',
  damage: '3d8',
  damageType: 'slashing',
  properties: [],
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
  casterWeapon: true,
  damageMod: 1,
  category: 'martial',
  damage: '2d12',
  damageType: 'slashing',
  properties: [],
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
  damageMod: 1,
  category: 'simple',
  damage: '1d6',
  damageType: 'bludgeoning',
  properties: ['finesse', 'light'],
});

export const MONK_FISTS_ADEPT: Weapon = WeaponSchema.parse({
  id: 'monk-fists-adept',
  kind: 'weapon',
  name: 'Fists',
  damageMod: 1,
  category: 'simple',
  damage: '1d8',
  damageType: 'bludgeoning',
  properties: ['finesse', 'light'],
});

export const MONK_FISTS_MASTER: Weapon = WeaponSchema.parse({
  id: 'monk-fists-master',
  kind: 'weapon',
  name: 'Fists',
  damageMod: 1,
  category: 'simple',
  damage: '1d10',
  damageType: 'bludgeoning',
  properties: ['finesse', 'light'],
});

export const MONK_FISTS_GRANDMASTER: Weapon = WeaponSchema.parse({
  id: 'monk-fists-grandmaster',
  kind: 'weapon',
  name: 'Fists',
  damageMod: 1,
  category: 'simple',
  damage: '1d12',
  damageType: 'bludgeoning',
  properties: ['finesse', 'light'],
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
  casterWeapon: true,
  damageMod: 1,
  category: 'simple',
  damage: '1d8',
  damageType: 'thunder',
  properties: [],
});

export const ALL_WEAPONS: Weapon[] = [
  LONGSWORD,
  WAR_LUTE,
  DAGGER,
  RAPIER,
  QUARTERSTAFF,
  GREATAXE,
  LONGBOW,
  SHORTSWORD,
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
];
