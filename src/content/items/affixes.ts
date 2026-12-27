import { AffixSchema, type Affix } from '../../schemas/item';
import { FULL_CASTER_CLASS_IDS } from '../../schemas/ids';

/**
 * The Wave-1 starter affix pool. An affix is an EFFECT (modeled like a blessing
 * modifier) that rolls onto a base item to make loot. The pool is mostly class-
 * agnostic with three class-flavoured weapon affixes gated to their owner.
 *
 * `appliesTo` keeps rolls sensible (no lifesteal on a breastplate); `classGate`
 * keeps the rage/mark/sneak affixes on their class. `namePart` weaves the
 * Diablo-style item name (prefix adjective + "of the …" suffix).
 */

// --- Weapon affixes (generic) ----------------------------------------------

const KEEN: Affix = AffixSchema.parse({
  id: 'keen',
  namePart: { kind: 'prefix', word: 'Keen' },
  effect: '+1 crit range (19-20)',
  appliesTo: ['weapon'],
  modifiers: { critRangeBonus: 1 },
});

const CRUEL: Affix = AffixSchema.parse({
  id: 'cruel',
  namePart: { kind: 'prefix', word: 'Cruel' },
  effect: '+2 weapon damage',
  appliesTo: ['weapon'],
  modifiers: { damageBonus: 2 },
});

const HONED: Affix = AffixSchema.parse({
  id: 'honed',
  namePart: { kind: 'prefix', word: 'Honed' },
  effect: '+1 to weapon attack rolls',
  appliesTo: ['weapon'],
  modifiers: { attackBonus: 1 },
});

const BLOODLETTING: Affix = AffixSchema.parse({
  id: 'bloodletting',
  namePart: { kind: 'suffix', word: 'of Bloodletting' },
  effect: '+2 bleed damage a turn for 3 turns on each weapon hit',
  appliesTo: ['weapon'],
  modifiers: { bleedDamage: 2 },
});

const MENDING: Affix = AffixSchema.parse({
  id: 'mending',
  namePart: { kind: 'suffix', word: 'of Mending' },
  effect: 'Heal 4 HP at the start of your next 3 turns after you hurt an enemy',
  appliesTo: ['weapon'],
  modifiers: { regenPerTurn: 4 },
});

// Lifesteal lives on the WEAPON — the blade that drinks. Accessory lifesteal
// (LEECHING, below) is the lesser trickle. Both heal a % of the weapon damage
// dealt (playerAttack.ts), so the only thing the slot changes is the magnitude.
const VAMPIRIC: Affix = AffixSchema.parse({
  id: 'vampiric',
  namePart: { kind: 'prefix', word: 'Vampiric' },
  effect: 'Heal 5% of your weapon damage',
  appliesTo: ['weapon'],
  modifiers: { lifestealPct: 5 },
});

// --- Armour affixes (generic) ----------------------------------------------

const WARDED: Affix = AffixSchema.parse({
  id: 'warded',
  namePart: { kind: 'prefix', word: 'Warded' },
  effect: '+1 AC',
  appliesTo: ['armor'],
  modifiers: { acBonus: 1 },
});

const STONEBLOOD: Affix = AffixSchema.parse({
  id: 'stoneblood',
  namePart: { kind: 'suffix', word: 'of Stoneblood' },
  effect: '+6 temporary HP at the start of each fight',
  appliesTo: ['armor'],
  modifiers: { tempHpPerCombat: 6 },
});

const SALAMANDER: Affix = AffixSchema.parse({
  id: 'salamander',
  namePart: { kind: 'suffix', word: 'of the Salamander' },
  effect: 'Take half fire damage',
  appliesTo: ['armor'],
  modifiers: { resist: 'fire' },
});

const FROSTWARD: Affix = AffixSchema.parse({
  id: 'frostward',
  namePart: { kind: 'suffix', word: 'of the Frostward' },
  effect: 'Take half cold damage',
  appliesTo: ['armor'],
  modifiers: { resist: 'cold' },
});

// --- Armour affixes (Wave-3 breadth: more resists + conditional guard) -------
// Resists name damage types enemies actually deal (necrotic/poison/psychic),
// so none are flavour-only. Conditional AC rides the same full-HP / bloodied
// triggers the blessing system already reads in computeAC.

const GRAVEWARD: Affix = AffixSchema.parse({
  id: 'graveward',
  namePart: { kind: 'suffix', word: 'of the Graveward' },
  effect: 'Take half necrotic damage',
  appliesTo: ['armor', 'accessory'],
  modifiers: { resist: 'necrotic' },
});

const ANTIVENOM: Affix = AffixSchema.parse({
  id: 'antivenom',
  namePart: { kind: 'suffix', word: 'of the Antivenom' },
  effect: 'Take half poison damage',
  appliesTo: ['armor', 'accessory'],
  modifiers: { resist: 'poison' },
});

const WARDED_MIND: Affix = AffixSchema.parse({
  id: 'warded-mind',
  namePart: { kind: 'suffix', word: 'of the Warded Mind' },
  effect: 'Take half psychic damage',
  appliesTo: ['armor', 'accessory'],
  modifiers: { resist: 'psychic' },
});

const STALWART: Affix = AffixSchema.parse({
  id: 'stalwart',
  namePart: { kind: 'prefix', word: 'Stalwart' },
  effect: '+2 AC at half HP or less',
  appliesTo: ['armor', 'accessory'],
  modifiers: { acBonusWhileBloodied: 2 },
});

const PRISTINE: Affix = AffixSchema.parse({
  id: 'pristine',
  namePart: { kind: 'prefix', word: 'Pristine' },
  effect: '+1 AC at full HP',
  appliesTo: ['armor', 'accessory'],
  modifiers: { acBonusWhileFull: 1 },
});

// --- Caster-flavoured affixes -----------------------------------------------
// The utility pair rides any of a caster's gear. ARCANE (spell DC) goes to the
// full casters. RUNIC (slots) also goes to the paladin, whose slots pay for
// Divine Smite; only one of his four spells asks for a save, so no ARCANE.
//
// The spell-OFFENSE trio (ARCHMAGE spell damage / LUCID spell attack /
// SOULTHIRST spell vamp) gates harder: full casters only (wizard/druid/bard)
// AND caster bases only (`casterGearOnly`: the War Lute, orbs, robes). Never on
// ordinary arms, and never wizard-locked away from the druid's or bard's orb.

const ARCANE: Affix = AffixSchema.parse({
  id: 'arcane',
  namePart: { kind: 'prefix', word: 'Arcane' },
  effect: '+1 spell save DC',
  appliesTo: ['weapon', 'armor', 'accessory'],
  classGate: [...FULL_CASTER_CLASS_IDS],
  modifiers: { spellDcBonus: 1 },
});

const ARCHMAGE: Affix = AffixSchema.parse({
  id: 'archmage',
  namePart: { kind: 'suffix', word: 'of the Archmage' },
  effect: '+2 spell damage',
  appliesTo: ['weapon', 'armor'],
  classGate: [...FULL_CASTER_CLASS_IDS],
  casterGearOnly: true,
  modifiers: { spellDamageBonus: 2 },
});

const LUCID: Affix = AffixSchema.parse({
  id: 'lucid',
  namePart: { kind: 'suffix', word: 'of Lucidity' },
  effect: '+1 to spell attack rolls',
  appliesTo: ['weapon', 'armor'],
  // No druid spell rolls to hit.
  classGate: ['wizard', 'bard'],
  casterGearOnly: true,
  modifiers: { spellAttackBonus: 1 },
});

// The spell-side Vampiric: every cast drinks a sliver of the damage it dealt.
// The % is PROVISIONAL (spells hit harder and wider than weapon swings, so it
// sits under Vampiric's 5%); the heal itself applies once per cast in the
// castSpell dispatch seam.
const SOULTHIRST: Affix = AffixSchema.parse({
  id: 'soulthirst',
  namePart: { kind: 'prefix', word: 'Soulthirst' },
  effect: 'Heal 4% of your spell damage',
  appliesTo: ['weapon', 'armor'],
  classGate: [...FULL_CASTER_CLASS_IDS],
  casterGearOnly: true,
  modifiers: { spellLifestealPct: 4 },
});

const RUNIC: Affix = AffixSchema.parse({
  id: 'runic',
  namePart: { kind: 'prefix', word: 'Runic' },
  effect: '+1 to your level 1 spell slots after a rest',
  appliesTo: ['weapon', 'armor', 'accessory'],
  classGate: [...FULL_CASTER_CLASS_IDS, 'paladin'],
  modifiers: { bonusSpellSlotsL1: 1 },
});

// --- Class-flavoured weapon affixes -----------------------------------------

const FURIOUS: Affix = AffixSchema.parse({
  id: 'furious',
  namePart: { kind: 'prefix', word: 'Furious' },
  effect: '+3 melee damage while raging',
  appliesTo: ['weapon'],
  classGate: ['barbarian'],
  modifiers: { rageDamageBonus: 3 },
});

const QUARRY: Affix = AffixSchema.parse({
  id: 'quarry',
  namePart: { kind: 'suffix', word: 'of the Quarry' },
  effect: "+2 damage to your Hunter's Mark target",
  appliesTo: ['weapon'],
  classGate: ['ranger'],
  modifiers: { markDamageBonus: 2 },
});

const SHADOWED: Affix = AffixSchema.parse({
  id: 'shadowed',
  namePart: { kind: 'prefix', word: 'Shadowed' },
  effect: '+4 Sneak Attack damage',
  appliesTo: ['weapon'],
  classGate: ['rogue'],
  modifiers: { sneakDamageBonus: 4 },
});

const RELENTLESS: Affix = AffixSchema.parse({
  id: 'relentless',
  namePart: { kind: 'prefix', word: 'Relentless' },
  effect: '+3 damage on each attack after your first in a turn',
  appliesTo: ['weapon'],
  classGate: ['fighter'],
  modifiers: { followupDamageBonus: 3 },
});

// --- Accessory affixes (rings / amulets / belts / boots / helms) ------------
// Accessories are pure affix carriers, so these reuse the already-wired effect
// channels (AC, crit, lifesteal, resist, temp HP, damage, attack) — no new
// combat plumbing. The ones that need a weapon attack skip the wizard.

const WARDING: Affix = AffixSchema.parse({
  id: 'warding',
  namePart: { kind: 'suffix', word: 'of Warding' },
  effect: '+1 AC',
  appliesTo: ['accessory'],
  modifiers: { acBonus: 1 },
});

const LEECHING: Affix = AffixSchema.parse({
  id: 'leeching',
  namePart: { kind: 'prefix', word: 'Leeching' },
  effect: 'Heal 3% of your weapon damage',
  appliesTo: ['accessory'],
  notFor: ['wizard'],
  modifiers: { lifestealPct: 3 },
});

const PREDATORS: Affix = AffixSchema.parse({
  id: 'predators',
  namePart: { kind: 'suffix', word: "of the Predator" },
  effect: '+1 crit range (19-20)',
  appliesTo: ['accessory'],
  modifiers: { critRangeBonus: 1 },
});

const EMBERWARD: Affix = AffixSchema.parse({
  id: 'emberward',
  namePart: { kind: 'suffix', word: 'of Emberward' },
  effect: 'Take half fire damage',
  appliesTo: ['accessory'],
  modifiers: { resist: 'fire' },
});

const RIMEWARD: Affix = AffixSchema.parse({
  id: 'rimeward',
  namePart: { kind: 'suffix', word: 'of Rimeward' },
  effect: 'Take half cold damage',
  appliesTo: ['accessory'],
  modifiers: { resist: 'cold' },
});

const VIGOROUS: Affix = AffixSchema.parse({
  id: 'vigorous',
  namePart: { kind: 'prefix', word: 'Vigorous' },
  effect: '+6 temporary HP at the start of each fight',
  appliesTo: ['accessory'],
  modifiers: { tempHpPerCombat: 6 },
});

const SAVAGE: Affix = AffixSchema.parse({
  id: 'savage',
  namePart: { kind: 'prefix', word: 'Savage' },
  effect: '+1 weapon damage',
  appliesTo: ['accessory'],
  notFor: ['wizard'],
  modifiers: { damageBonus: 1 },
});

const UNERRING: Affix = AffixSchema.parse({
  id: 'unerring',
  namePart: { kind: 'prefix', word: 'Unerring' },
  effect: '+1 to weapon attack rolls',
  appliesTo: ['accessory'],
  notFor: ['wizard'],
  modifiers: { attackBonus: 1 },
});

// Dual-wield reward: dead weight unless you fight with two weapons (the off-hand
// follow-swing is the only thing it touches).
const PAIRED: Affix = AffixSchema.parse({
  id: 'paired',
  namePart: { kind: 'suffix', word: 'of the Twin Blade' },
  effect: '+3 damage on off-hand hits',
  appliesTo: ['accessory'],
  // The classes with a school that teaches dual wielding.
  classGate: ['fighter', 'rogue', 'barbarian', 'ranger'],
  modifiers: { offHandDamageBonus: 3 },
});

export const ALL_AFFIXES: Affix[] = [
  KEEN,
  CRUEL,
  HONED,
  BLOODLETTING,
  MENDING,
  VAMPIRIC,
  WARDED,
  STONEBLOOD,
  SALAMANDER,
  FROSTWARD,
  GRAVEWARD,
  ANTIVENOM,
  WARDED_MIND,
  STALWART,
  PRISTINE,
  ARCANE,
  ARCHMAGE,
  LUCID,
  SOULTHIRST,
  RUNIC,
  FURIOUS,
  QUARRY,
  SHADOWED,
  RELENTLESS,
  WARDING,
  LEECHING,
  PREDATORS,
  EMBERWARD,
  RIMEWARD,
  VIGOROUS,
  SAVAGE,
  UNERRING,
  PAIRED,
];

const AFFIX_BY_ID: Map<string, Affix> = new Map(ALL_AFFIXES.map((a) => [a.id, a]));

export function getAffix(id: string): Affix {
  const affix = AFFIX_BY_ID.get(id);
  if (!affix) {
    throw new Error(`Affix not found: ${id}`);
  }
  return affix;
}

export function listAffixes(): Affix[] {
  return ALL_AFFIXES;
}
