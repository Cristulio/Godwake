import type { AffixModifiers } from '../schemas/item';
import type { ClassId } from '../schemas/ids';

/**
 * The nine TYPED relic slots. Every relic lives in exactly ONE slot, chosen by
 * its PRIMARY effect — but a relic still grants ALL of its effects when equipped.
 * The hub loadout holds at most one relic per slot
 * (metaStore.equippedRelics), and the slots open PROGRESSIVELY as the soul lays
 * Renown down at the Grove (engine/progression/unlocks.unlockedRelicSlots).
 *
 * Array order is the reveal / unlock order: the first three are open from the
 * very start, the remaining six unlock on the renown-spent bars. The early slots
 * are the ones a fresh soul can actually fill from the base drop pool; the
 * caster / signature / renewal slots — whose relics are mostly New-Game+ only —
 * sit at the deep end of the ladder.
 */
export const RELIC_SLOTS = [
  'vampire',
  'aegis',
  'precision',
  'rend',
  'spellfocus',
  'cascade',
  'spellpower',
  'signature',
  'renewal',
] as const;

export type RelicSlot = (typeof RELIC_SLOTS)[number];

export interface RelicSlotMeta {
  id: RelicSlot;
  /** Slot label shown on the loadout (in-world, terse). */
  name: string;
  /** One-line description of the gift this slot's relics share. */
  blurb: string;
}

/** Display copy for each typed slot. */
export const RELIC_SLOT_META: Record<RelicSlot, RelicSlotMeta> = {
  vampire: { id: 'vampire', name: 'Vampire', blurb: 'Weapon hits heal you.' },
  aegis: { id: 'aegis', name: 'Aegis', blurb: 'Temporary HP at the start of each fight.' },
  precision: { id: 'precision', name: 'Precision', blurb: 'A wider crit range.' },
  rend: { id: 'rend', name: 'Rend', blurb: 'Weapon hits leave the enemy bleeding.' },
  spellfocus: { id: 'spellfocus', name: 'Spellfocus', blurb: 'A higher spell save DC.' },
  cascade: { id: 'cascade', name: 'Cascade', blurb: 'More damage after your first attack each turn.' },
  spellpower: { id: 'spellpower', name: 'Spellpower', blurb: 'More spell damage.' },
  signature: { id: 'signature', name: 'Signature', blurb: "More damage with Rage, Hunter's Mark and Sneak Attack." },
  renewal: { id: 'renewal', name: 'Renewal', blurb: 'Weapon hits heal you over your next 3 turns.' },
};

/**
 * A legendary relic: cross-delve persistent gear managed only at the Wakeford
 * hub (Hades keepsake/aspect style — separate from the run's affix gear). A relic
 * carries NO armour class and NO weapon damage; it is a pure EFFECT, layered on
 * top of your equipped affix gear through the same affix pipeline (see
 * engine/items/affixMods.ts).
 *
 * A relic with a `classGate` is class-BOUND: it can DROP for any class (and is
 * stashed until then) but is only equippable while playing that class — the gate
 * is enforced in metaStore.applyRelicLoadout. `slot` is the one typed loadout
 * slot the relic occupies (see {@link RelicSlot}).
 *
 * Legendaries are the EFFECT-ONLY boon layer. The separate persistent SLOT-gear
 * layer (equippable weapons/armour/accessories that persist and grant set
 * bonuses) lives in content/sets.ts — legendaries no longer carry a set concept.
 */
export interface Legendary {
  id: string;
  name: string;
  /** One short sentence of flavor. */
  flavor: string;
  /** Player-facing rules line, stat first: "+1 crit range (19-20)". */
  effect: string;
  /** The relic's mechanical payload — an EFFECT set, applied via the affix path. */
  effects: AffixModifiers;
  /** The ONE typed loadout slot this relic occupies (chosen by primary effect). */
  slot: RelicSlot;
  /** Class-bound: drops for any class, equippable only while playing this one. */
  classGate?: ClassId;
  /**
   * Apex "ascendant" tier: only enters the drop/reliquary candidate pool once the
   * run qualifies (Ascension >= 3, engine/delve/ascension.ts ascensionAscendantLoot).
   * Climbing ascension is the SOLE way to earn these — at Asc 0-2 they never drop
   * or get offered. They persist (banked) once earned: the cross-run carrot.
   */
  ascendant?: true;
}

/**
 * The legendary collection. Effect-only, deliberately modest — sims tune the
 * magnitudes later; the grind to earn them (elite-node drops) stays. Each relic's
 * `slot` is its PRIMARY effect: it still grants every effect it carries. Every
 * one of the nine typed slots holds at least one relic.
 */
export const LEGENDARIES: readonly Legendary[] = [
  {
    id: 'heartwood-talisman',
    name: 'Heartwood Talisman',
    flavor: "A knot of living wood from Mielikki's grove, still warm.",
    effect: 'Heal 6% of your weapon damage',
    effects: { lifestealPct: 6 },
    slot: 'vampire',
  },
  {
    id: 'bulwark-sigil',
    name: 'Bulwark Sigil',
    flavor: 'An old shield boss with a ward hammered into it.',
    effect: '+8 temporary HP at the start of each fight',
    effects: { tempHpPerCombat: 8 },
    slot: 'aegis',
  },
  {
    id: 'gauntlets-of-the-titan',
    name: 'Gauntlets of the Titan',
    flavor: "Made for a giant, so you've stuffed them with wool.",
    effect: '+4 bleed damage a turn for 3 turns on each weapon hit',
    effects: { bleedDamage: 4 },
    slot: 'rend',
  },
  {
    id: 'cloak-of-the-nightwind',
    name: 'Cloak of the Nightwind',
    flavor: 'Black wool that makes no sound, even in a gale.',
    effect: '+1 crit range (19-20)',
    effects: { critRangeBonus: 1 },
    slot: 'precision',
  },
  {
    id: 'sages-diadem',
    name: "Sage's Diadem",
    flavor: "It hums when you're about to say something stupid.",
    effect: '+1 spell save DC, +2 spell damage',
    effects: { spellDcBonus: 1, spellDamageBonus: 2 },
    slot: 'spellfocus',
  },
  {
    id: 'hunters-eye',
    name: "Hunter's Eye",
    flavor: "A hawk's eye turned to stone that still follows movement.",
    effect: '+1 crit range (19-20), heal 4% of your weapon damage',
    effects: { lifestealPct: 4, critRangeBonus: 1 },
    slot: 'precision',
  },
  {
    id: 'gauntlets-of-the-cascade',
    name: 'Gauntlets of the Cascade',
    flavor: 'The plates click faster with every punch.',
    effect: '+3 damage on each attack after your first in a turn',
    effects: { followupDamageBonus: 3 },
    slot: 'cascade',
  },
  {
    id: 'orb-of-streaming-fire',
    name: 'Orb of Streaming Fire',
    flavor: "A glass ball of fire that leans toward whoever you're angry at.",
    effect: '+3 spell damage, +1 to spell attack rolls',
    effects: { spellDamageBonus: 3, spellAttackBonus: 1 },
    slot: 'spellpower',
  },
  {
    id: 'band-of-renewal',
    name: 'Band of Renewal',
    flavor: 'A plain green ring that farm widows pass down.',
    effect: 'Heal 2 HP at the start of your next 3 turns after a weapon hit',
    effects: { regenPerTurn: 2 },
    slot: 'renewal',
  },
  {
    id: 'totem-of-the-self',
    name: 'Totem of the Self',
    flavor: 'A carved figure that looks more like you every day.',
    effect: "+2 damage with Rage, Hunter's Mark and Sneak Attack",
    effects: { rageDamageBonus: 2, markDamageBonus: 2, sneakDamageBonus: 2 },
    slot: 'signature',
  },
  {
    id: 'reavers-chain',
    name: "Reaver's Chain",
    flavor: "Barbed links from a raider's ship that never come quite clean.",
    effect: '+2 bleed damage a turn for 3 turns on each weapon hit, heal 5% of your weapon damage',
    effects: { lifestealPct: 5, bleedDamage: 2 },
    slot: 'vampire',
  },
  {
    id: 'ironheart-brooch',
    name: 'Ironheart Brooch',
    flavor: 'A dwarven clasp with a dent right over the heart.',
    effect: '+10 temporary HP at the start of each fight',
    effects: { tempHpPerCombat: 10 },
    slot: 'aegis',
  },
  {
    id: 'duelists-whetstone',
    name: "Duelist's Whetstone",
    flavor: 'Its last owner won forty duels and lost one.',
    effect: '+1 crit range (19-20), +2 bleed damage a turn for 3 turns on each weapon hit',
    effects: { critRangeBonus: 1, bleedDamage: 2 },
    slot: 'precision',
  },
  {
    id: 'serpent-fang-ring',
    name: 'Serpent-Fang Ring',
    flavor: "The viper's tooth in it still drips.",
    effect: '+5 bleed damage a turn for 3 turns on each weapon hit',
    effects: { bleedDamage: 5 },
    slot: 'rend',
  },
  {
    id: 'witchfire-wand',
    name: 'Witchfire Wand',
    flavor: 'Charred yew that always gives more fire than you asked for.',
    effect: '+4 spell damage, +1 to spell attack rolls',
    effects: { spellDamageBonus: 4, spellAttackBonus: 1 },
    slot: 'spellpower',
  },
  {
    id: 'codex-of-the-veiled-star',
    name: 'Codex of the Veiled Star',
    flavor: 'The notes in the margins change while you sleep.',
    effect: '+1 spell save DC, +1 to your level 1 spell slots',
    effects: { spellDcBonus: 1, bonusSpellSlotsL1: 1 },
    slot: 'spellfocus',
  },
  {
    id: 'hymnal-of-slow-mending',
    name: 'Hymnal of Slow Mending',
    flavor: 'Songs to Eos, worn soft at a hundred sickbeds.',
    effect: 'Heal 3 HP at the start of your next 3 turns after a weapon hit',
    effects: { regenPerTurn: 3 },
    slot: 'renewal',
  },
  {
    id: 'idol-of-the-threefold-hunt',
    name: 'Idol of the Threefold Hunt',
    flavor: 'A wolf, a hawk and a snake share one wooden body.',
    effect: "+3 damage with Rage, Hunter's Mark and Sneak Attack",
    effects: { rageDamageBonus: 3, markDamageBonus: 3, sneakDamageBonus: 3 },
    slot: 'signature',
  },
  {
    id: 'avalanche-gauntlets',
    name: 'Avalanche Gauntlets',
    flavor: 'Stone knuckles that get heavier the longer you fight.',
    effect: '+3 damage on each attack after your first in a turn, +2 bleed damage a turn for 3 turns on each weapon hit',
    effects: { followupDamageBonus: 3, bleedDamage: 2 },
    slot: 'cascade',
  },

  // --- Ascendant tier: apex relics, Ascension >= 3 only --------------------
  // The reward for climbing the ladder. Magnitudes sit a clear step above the
  // base legendaries; sims tune the exact numbers later.
  {
    id: 'crom-faeyr',
    name: 'Hammer of the Deep Forge',
    flavor: "The dwarves who made it cooled it in giant's blood.",
    effect: '+4 damage on each attack after your first in a turn, +6 bleed damage a turn for 3 turns on each weapon hit',
    effects: { bleedDamage: 6, followupDamageBonus: 4 },
    slot: 'rend',
    ascendant: true,
  },
  {
    id: 'robe-of-vecna',
    name: 'Robe of the Buried God',
    flavor: 'Sewn from the shroud of a god nobody mourned.',
    effect: '+2 spell save DC, +4 spell damage',
    effects: { spellDcBonus: 2, spellDamageBonus: 4 },
    slot: 'spellfocus',
    ascendant: true,
  },
  {
    id: 'ring-of-gaxx',
    name: 'Ring of the Restless Lich',
    flavor: 'The finger it came off still twitches in a jar somewhere.',
    effect: '+12 temporary HP at the start of each fight, heal 3 HP at the start of your next 3 turns after a weapon hit',
    effects: { tempHpPerCombat: 12, regenPerTurn: 3 },
    slot: 'aegis',
    ascendant: true,
  },
  {
    id: 'carsomyr',
    name: 'The Last Oath',
    flavor: "A shard of a paladin's sword that warms up near the wicked.",
    effect: '+1 crit range (19-20), heal 8% of your weapon damage',
    effects: { lifestealPct: 8, critRangeBonus: 1 },
    slot: 'vampire',
    ascendant: true,
  },
  {
    id: 'blackrazor',
    name: 'Hungering Edge',
    flavor: "A black shard that purrs when it's fed.",
    effect: '+4 bleed damage a turn for 3 turns on each weapon hit, heal 10% of your weapon damage',
    effects: { lifestealPct: 10, bleedDamage: 4 },
    slot: 'vampire',
    ascendant: true,
  },
  {
    id: 'staff-of-the-magi',
    name: 'Staff of the Magi',
    flavor: "An archmage's staff that never fully went to sleep.",
    effect: '+5 spell damage, +2 to spell attack rolls, +1 to your level 1 spell slots',
    effects: { spellDamageBonus: 5, spellAttackBonus: 2, bonusSpellSlotsL1: 1 },
    slot: 'spellpower',
    ascendant: true,
  },
  {
    id: 'wardstone-of-the-unbroken',
    name: 'Wardstone of the Unbroken',
    flavor: 'The keystone of a fort that never fell.',
    effect: '+14 temporary HP at the start of each fight, heal 2 HP at the start of your next 3 turns after a weapon hit',
    effects: { tempHpPerCombat: 14, regenPerTurn: 2 },
    slot: 'aegis',
    ascendant: true,
  },
  {
    id: 'mask-of-the-perfect-kill',
    name: 'Mask of the Perfect Kill',
    flavor: 'Blank porcelain with one chip under the left eye.',
    effect: '+2 crit range (18-20), +3 bleed damage a turn for 3 turns on each weapon hit, heal 6% of your weapon damage',
    effects: { critRangeBonus: 2, bleedDamage: 3, lifestealPct: 6 },
    slot: 'precision',
    ascendant: true,
  },

];

/** Canonical relic id list — stable iteration + drop/validity checks. */
export const LEGENDARY_ORDER: readonly string[] = LEGENDARIES.map((l) => l.id);

const BY_ID = new Map(LEGENDARIES.map((l) => [l.id, l]));

export function getLegendary(id: string): Legendary | undefined {
  return BY_ID.get(id);
}

/** The typed slot a relic occupies, or undefined for an unknown id. */
export function relicSlotOf(id: string): RelicSlot | undefined {
  return BY_ID.get(id)?.slot;
}

/** Every relic that lives in a given typed slot, in collection order. */
export function relicsInSlot(slot: RelicSlot): Legendary[] {
  return LEGENDARIES.filter((l) => l.slot === slot);
}

/**
 * Relic ids appropriate to OFFER a given class (the shop reliquary): every
 * class-agnostic relic plus that class's own bound relics. The apex ascendant
 * tier is folded in ONLY when `allowAscendant` (the run is at Ascension >= 3);
 * at lower ascension those relics are never offered. Elite-node DROPS use a
 * wider any-class pool (off-class relics are stashed) — see legendaryBankPool.
 */
export function legendaryDropPool(classId: ClassId, allowAscendant = false): string[] {
  return LEGENDARIES.filter(
    (l) => (!l.classGate || l.classGate === classId) && (allowAscendant || !l.ascendant),
  ).map((l) => l.id);
}

/**
 * The any-class pool an elite-node DROP banks from (off-class relics are stashed
 * until the player runs that class). The apex ascendant tier is included ONLY
 * when `allowAscendant` (Ascension >= 3); otherwise those relics never drop.
 */
export function legendaryBankPool(allowAscendant: boolean): string[] {
  return LEGENDARIES.filter((l) => allowAscendant || !l.ascendant).map((l) => l.id);
}

/** Whether a relic may be EQUIPPED by a character of the given class (class-bound gate). */
export function canEquipLegendary(id: string, classId: ClassId): boolean {
  const leg = BY_ID.get(id);
  if (!leg) return false;
  return !leg.classGate || leg.classGate === classId;
}

/**
 * The effect payloads of the equipped relics as a flat list.
 * `metaStore.applyRelicLoadout` bakes this onto the character;
 * `characterAffixMods` folds each entry into the shared affix pipeline so the
 * effects ride every channel the engine already reads. (Set bonuses are a
 * separate layer — see content/sets.ts / metaStore.applySetLoadout.)
 */
export function aggregateLegendaryEffects(ids: readonly string[]): AffixModifiers[] {
  const out: AffixModifiers[] = [];
  for (const id of ids) {
    const leg = BY_ID.get(id);
    if (leg) out.push(leg.effects);
  }
  return out;
}
