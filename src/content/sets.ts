import type { AffixModifiers } from '../schemas/item';
import type { ClassId } from '../schemas/ids';
import type { EquipSlot } from '../engine/character/equip';

/**
 * SET GEAR (Diablo II style). A set piece is a real EQUIPPABLE SLOT item — a
 * weapon, armour, or accessory (base stats live in content/items/setBases.ts).
 * Finding any piece of a set permanently UNLOCKS that set
 * (metaStore.unlockedSets); from then on its pieces appear FOR SALE in shops.
 * The pieces themselves are RUN-scoped — a found or bought piece lives in the run
 * inventory and is wiped on death/descent like rolled loot — so the unlock
 * persists forever but the kit is rebuilt (re-bought) each life. Each piece
 * carries a guaranteed effect payload PLUS a flat `+N` enhancement
 * (weapons/armour). Equipping multiple pieces of one set grants PARTIAL, SCALING
 * set bonuses (2-piece, 3-piece…) layered ON TOP of the pieces' own slot stats.
 *
 * This is the slot-gear layer. Legendaries (content/legendaries.ts) are the
 * separate effect-only boon layer. A class-bound set only DROPS for (and themes
 * to) its class, and only equips while playing it; universal sets are
 * accessories any class can wear.
 */

export interface SetPiece {
  /** Piece id — identical to its base item id (content/items/setBases.ts). */
  id: string;
  /** The set this piece belongs to (content GEAR_SETS). */
  setId: string;
  /** Display name (mirrors the base item name). */
  name: string;
  /**
   * The canonical equip slot the piece fills. Rings use `ring1` as their
   * canonical slot; the normal inventory equip flow routes a ring to the first
   * free band.
   */
  slot: EquipSlot;
  /** The effect payload folded onto the character while the piece is worn. */
  effects: AffixModifiers;
  /** Player-facing one-line effect text. */
  effectLine: string;
  /**
   * Flat `+N` enhancement materialised onto the piece's ItemRef (weapons:
   * attack + damage; armour/shield: AC). Keeps the piece above the best rolled
   * loot for its slot. Absent on accessories / robes (no base stats to lift).
   */
  enhancement?: number;
  /** Class-bound: only drops for, themes to, and equips while playing this class. */
  classGate?: ClassId;
  /** Ascension-EXCLUSIVE: only drops on a New Game+ run (Ascension >= 1). */
  ascensionExclusive?: boolean;
}

export interface SetBonusTier {
  /** Active set pieces required for this tier to apply. */
  piecesRequired: number;
  /** Player-facing line shown on the set-gear screen. */
  label: string;
  /** Effect payload granted while the tier is met. */
  bonuses: AffixModifiers;
}

export interface GearSet {
  id: string;
  name: string;
  flavor: string;
  /** A class-bound set only drops for / equips on this class. */
  classGate?: ClassId;
  /** True for every piece of an Ascension-exclusive (New Game+) set. */
  ascensionExclusive?: boolean;
  /** Piece ids that make up the set, in display order. */
  pieceIds: string[];
  /** Ascending thresholds; EVERY met threshold applies (they stack). */
  bonuses: SetBonusTier[];
}

// ---------------------------------------------------------------------------
// The set pieces. Effects + flavour carry over from the relic-sets they were
// CONVERTED from; each now equips into a real slot instead of a typed relic slot.
// ---------------------------------------------------------------------------

export const SET_PIECES: SetPiece[] = [
  // --- Vigil (universal) ---------------------------------------------------
  {
    id: 'vigil-helm', setId: 'vigil', name: 'Vigil Helm', slot: 'helm',
    effects: { tempHpPerCombat: 4 }, effectLine: '+4 temporary HP at the start of each fight',
  },
  {
    id: 'vigil-mantle', setId: 'vigil', name: 'Vigil Mantle', slot: 'amulet',
    effects: { tempHpPerCombat: 4 }, effectLine: '+4 temporary HP at the start of each fight',
  },
  {
    id: 'vigil-heart', setId: 'vigil', name: 'Vigil Heart', slot: 'ring1',
    effects: { lifestealPct: 5 }, effectLine: 'Heal 5% of your weapon damage',
  },

  // --- Wayfarer's Kit (universal, 3-piece — the light all-rounder) ----------
  {
    id: 'wayfarer-charm', setId: 'wayfarer', name: 'Wayfarer Charm', slot: 'amulet',
    effects: { damageBonus: 1 }, effectLine: '+1 weapon damage',
  },
  {
    id: 'wayfarer-belt', setId: 'wayfarer', name: 'Wayfarer Belt', slot: 'belt',
    effects: { acBonus: 1 }, effectLine: '+1 AC',
  },
  {
    id: 'wayfarer-treads', setId: 'wayfarer', name: 'Wayfarer Treads', slot: 'boots',
    effects: { attackBonus: 1 }, effectLine: '+1 to weapon attack rolls',
  },

  // --- Lanternkeeper's Watch (universal, 4-piece — defensive sustain) -------
  {
    id: 'lanternkeeper-helm', setId: 'lanternkeeper', name: 'Lanternkeeper Helm', slot: 'helm',
    effects: { acBonus: 1 }, effectLine: '+1 AC',
  },
  {
    id: 'lanternkeeper-charm', setId: 'lanternkeeper', name: 'Lanternkeeper Charm', slot: 'amulet',
    effects: { tempHpPerCombat: 5 }, effectLine: '+5 temporary HP at the start of each fight',
  },
  {
    id: 'lanternkeeper-signet', setId: 'lanternkeeper', name: 'Lanternkeeper Signet', slot: 'ring1',
    effects: { regenPerTurn: 1 }, effectLine: 'Heal 1 HP at the start of your next 3 turns after a weapon hit',
  },
  {
    id: 'lanternkeeper-cord', setId: 'lanternkeeper', name: 'Lanternkeeper Cord', slot: 'belt',
    effects: { acBonusWhileBloodied: 2 }, effectLine: '+2 AC at half HP or less',
  },

  // --- Gravewright's Due (universal, 4-piece — vampiric attrition) ----------
  {
    id: 'gravewright-locket', setId: 'gravewright', name: 'Gravewright Locket', slot: 'amulet',
    effects: { lifestealPct: 4 }, effectLine: 'Heal 4% of your weapon damage',
  },
  {
    id: 'gravewright-band', setId: 'gravewright', name: 'Gravewright Band', slot: 'ring1',
    effects: { bleedDamage: 3 }, effectLine: '+3 bleed damage a turn for 3 turns on each weapon hit',
  },
  {
    id: 'gravewright-seal', setId: 'gravewright', name: 'Gravewright Seal', slot: 'ring2',
    effects: { lifestealPct: 3 }, effectLine: 'Heal 3% of your weapon damage',
  },
  {
    id: 'gravewright-girdle', setId: 'gravewright', name: 'Gravewright Girdle', slot: 'belt',
    effects: { damageBonus: 2 }, effectLine: '+2 weapon damage',
  },

  // --- Pilgrim's Reliquary (universal, 6-piece — the GRAND trinket set) -----
  {
    id: 'pilgrim-circlet', setId: 'pilgrim', name: 'Pilgrim Circlet', slot: 'helm',
    effects: { acBonus: 1 }, effectLine: '+1 AC',
  },
  {
    id: 'pilgrim-reliquary', setId: 'pilgrim', name: 'Pilgrim Reliquary', slot: 'amulet',
    effects: { tempHpPerCombat: 4 }, effectLine: '+4 temporary HP at the start of each fight',
  },
  {
    id: 'pilgrim-ring-road', setId: 'pilgrim', name: 'Pilgrim Ring of the Road', slot: 'ring1',
    effects: { attackBonus: 1 }, effectLine: '+1 to weapon attack rolls',
  },
  {
    id: 'pilgrim-ring-vow', setId: 'pilgrim', name: 'Pilgrim Ring of the Vow', slot: 'ring2',
    effects: { damageBonus: 1 }, effectLine: '+1 weapon damage',
  },
  {
    id: 'pilgrim-cincture', setId: 'pilgrim', name: 'Pilgrim Cincture', slot: 'belt',
    effects: { lifestealPct: 3 }, effectLine: 'Heal 3% of your weapon damage',
  },
  {
    id: 'pilgrim-sandals', setId: 'pilgrim', name: 'Pilgrim Sandals', slot: 'boots',
    effects: { acBonus: 1 }, effectLine: '+1 AC',
  },

  // --- Warlord's Panoply (Fighter, GRAND 9-piece full kit) -----------------
  {
    id: 'warlord-blade', setId: 'warlord', name: 'Warlord Blade', slot: 'mainHand',
    effects: { damageBonus: 2 }, effectLine: '+2 weapon damage',
    enhancement: 2, classGate: 'fighter',
  },
  {
    id: 'warlord-bulwark', setId: 'warlord', name: 'Warlord Bulwark', slot: 'offHand',
    effects: { acBonus: 1 }, effectLine: '+1 AC',
    enhancement: 1, classGate: 'fighter',
  },
  {
    id: 'warlord-plate', setId: 'warlord', name: 'Warlord Plate', slot: 'armor',
    effects: { tempHpPerCombat: 6 }, effectLine: '+6 temporary HP at the start of each fight',
    enhancement: 2, classGate: 'fighter',
  },
  {
    id: 'warlord-greathelm', setId: 'warlord', name: 'Warlord Greathelm', slot: 'helm',
    effects: { critRangeBonus: 1 }, effectLine: '+1 crit range (19-20)',
    classGate: 'fighter',
  },
  {
    id: 'warlord-torc', setId: 'warlord', name: 'Warlord Torc', slot: 'amulet',
    effects: { followupDamageBonus: 3 }, effectLine: '+3 damage on each attack after your first in a turn',
    classGate: 'fighter',
  },
  {
    id: 'warlord-ring-command', setId: 'warlord', name: 'Warlord Ring of Command', slot: 'ring1',
    effects: { attackBonus: 1 }, effectLine: '+1 to weapon attack rolls',
    classGate: 'fighter',
  },
  {
    id: 'warlord-ring-war', setId: 'warlord', name: 'Warlord Ring of War', slot: 'ring2',
    effects: { damageBonus: 2 }, effectLine: '+2 weapon damage',
    classGate: 'fighter',
  },
  {
    id: 'warlord-warbelt', setId: 'warlord', name: 'Warlord War-Belt', slot: 'belt',
    effects: { tempHpPerCombat: 4 }, effectLine: '+4 temporary HP at the start of each fight',
    classGate: 'fighter',
  },
  {
    id: 'warlord-sabatons', setId: 'warlord', name: 'Warlord Sabatons', slot: 'boots',
    effects: { acBonus: 1 }, effectLine: '+1 AC',
    classGate: 'fighter',
  },

  // --- Ruinhide (Barbarian, 4-piece — rage bruiser) ------------------------
  {
    id: 'ruinhide-fang', setId: 'ruinhide', name: 'Ruinhide Fang', slot: 'amulet',
    effects: { rageDamageBonus: 3 }, effectLine: '+3 melee damage while raging',
    classGate: 'barbarian',
  },
  {
    id: 'ruinhide-band', setId: 'ruinhide', name: 'Ruinhide Band', slot: 'ring1',
    effects: { bleedDamage: 3 }, effectLine: '+3 bleed damage a turn for 3 turns on each weapon hit',
    classGate: 'barbarian',
  },
  {
    id: 'ruinhide-girdle', setId: 'ruinhide', name: 'Ruinhide Girdle', slot: 'belt',
    effects: { lifestealPct: 4 }, effectLine: 'Heal 4% of your weapon damage',
    classGate: 'barbarian',
  },
  {
    id: 'ruinhide-treads', setId: 'ruinhide', name: 'Ruinhide Treads', slot: 'boots',
    effects: { tempHpPerCombat: 5 }, effectLine: '+5 temporary HP at the start of each fight',
    classGate: 'barbarian',
  },

  // --- Nightveil (Rogue, 4-piece — sneak & crit) ---------------------------
  {
    id: 'nightveil-cowl', setId: 'nightveil', name: 'Nightveil Cowl', slot: 'helm',
    effects: { sneakDamageBonus: 3 }, effectLine: '+3 Sneak Attack damage',
    classGate: 'rogue',
  },
  {
    id: 'nightveil-pendant', setId: 'nightveil', name: 'Nightveil Pendant', slot: 'amulet',
    effects: { critRangeBonus: 1 }, effectLine: '+1 crit range (19-20)',
    classGate: 'rogue',
  },
  {
    id: 'nightveil-ring', setId: 'nightveil', name: 'Nightveil Ring', slot: 'ring1',
    effects: { attackBonus: 1 }, effectLine: '+1 to weapon attack rolls',
    classGate: 'rogue',
  },
  {
    id: 'nightveil-treads', setId: 'nightveil', name: 'Nightveil Treads', slot: 'boots',
    effects: { sneakDamageBonus: 2 }, effectLine: '+2 Sneak Attack damage',
    classGate: 'rogue',
  },

  // --- Wolfpack Kit (Ranger, 4-piece — mark & bleed hunter) ----------------
  {
    id: 'wolfpack-hood', setId: 'wolfpack', name: 'Wolfpack Hood', slot: 'helm',
    effects: { markDamageBonus: 3 }, effectLine: "+3 damage to your Hunter's Mark target",
    classGate: 'ranger',
  },
  {
    id: 'wolfpack-fang', setId: 'wolfpack', name: 'Wolfpack Fang', slot: 'amulet',
    effects: { bleedDamage: 3 }, effectLine: '+3 bleed damage a turn for 3 turns on each weapon hit',
    classGate: 'ranger',
  },
  {
    id: 'wolfpack-band', setId: 'wolfpack', name: 'Wolfpack Band', slot: 'ring1',
    effects: { attackBonus: 1 }, effectLine: '+1 to weapon attack rolls',
    classGate: 'ranger',
  },
  {
    id: 'wolfpack-quiver', setId: 'wolfpack', name: 'Wolfpack Quiver', slot: 'belt',
    effects: { markDamageBonus: 2 }, effectLine: "+2 damage to your Hunter's Mark target",
    classGate: 'ranger',
  },

  // --- Cloudstep (Monk, 3-piece — speed & poise) ---------------------------
  {
    id: 'cloudstep-band', setId: 'cloudstep', name: 'Cloudstep Band', slot: 'amulet',
    effects: { acBonus: 1 }, effectLine: '+1 AC',
    classGate: 'monk',
  },
  {
    id: 'cloudstep-wraps', setId: 'cloudstep', name: 'Cloudstep Wraps', slot: 'ring1',
    effects: { attackBonus: 1 }, effectLine: '+1 to weapon attack rolls',
    classGate: 'monk',
  },
  {
    id: 'cloudstep-sash', setId: 'cloudstep', name: 'Cloudstep Sash', slot: 'belt',
    effects: { tempHpPerCombat: 4 }, effectLine: '+4 temporary HP at the start of each fight',
    classGate: 'monk',
  },

  // --- Oathbound (Paladin, 5-piece — radiant bulwark) ----------------------
  {
    id: 'oathbound-helm', setId: 'oathbound', name: 'Oathbound Helm', slot: 'helm',
    effects: { acBonus: 1 }, effectLine: '+1 AC',
    classGate: 'paladin',
  },
  {
    id: 'oathbound-amulet', setId: 'oathbound', name: 'Oathbound Amulet', slot: 'amulet',
    effects: { damageBonus: 2 }, effectLine: '+2 weapon damage',
    classGate: 'paladin',
  },
  {
    id: 'oathbound-ring', setId: 'oathbound', name: 'Oathbound Ring', slot: 'ring1',
    effects: { lifestealPct: 4 }, effectLine: 'Heal 4% of your weapon damage',
    classGate: 'paladin',
  },
  {
    id: 'oathbound-belt', setId: 'oathbound', name: 'Oathbound Belt', slot: 'belt',
    effects: { tempHpPerCombat: 5 }, effectLine: '+5 temporary HP at the start of each fight',
    classGate: 'paladin',
  },
  {
    id: 'oathbound-sabatons', setId: 'oathbound', name: 'Oathbound Sabatons', slot: 'boots',
    effects: { acBonus: 1 }, effectLine: '+1 AC',
    classGate: 'paladin',
  },

  // --- Arcanist's Study (Wizard, 4-piece — spell power) --------------------
  {
    id: 'arcanist-circlet', setId: 'arcanist', name: 'Arcanist Circlet', slot: 'helm',
    effects: { spellDamageBonus: 2 }, effectLine: '+2 spell damage',
    classGate: 'wizard',
  },
  {
    id: 'arcanist-pendant', setId: 'arcanist', name: 'Arcanist Pendant', slot: 'amulet',
    effects: { spellDcBonus: 1 }, effectLine: '+1 spell save DC',
    classGate: 'wizard',
  },
  {
    id: 'arcanist-ring', setId: 'arcanist', name: 'Arcanist Ring', slot: 'ring1',
    effects: { spellAttackBonus: 1 }, effectLine: '+1 to spell attack rolls',
    classGate: 'wizard',
  },
  {
    id: 'arcanist-sash', setId: 'arcanist', name: 'Arcanist Sash', slot: 'belt',
    effects: { tempHpPerCombat: 4 }, effectLine: '+4 temporary HP at the start of each fight',
    classGate: 'wizard',
  },

  // --- Greenmantle (Druid, 5-piece — nature caster/sustain) ----------------
  {
    id: 'greenmantle-crown', setId: 'greenmantle', name: 'Greenmantle Crown', slot: 'helm',
    effects: { spellDamageBonus: 2 }, effectLine: '+2 spell damage',
    classGate: 'druid',
  },
  {
    id: 'greenmantle-charm', setId: 'greenmantle', name: 'Greenmantle Charm', slot: 'amulet',
    effects: { regenPerTurn: 1 }, effectLine: 'Heal 1 HP at the start of your next 3 turns after a weapon hit',
    classGate: 'druid',
  },
  {
    id: 'greenmantle-ring', setId: 'greenmantle', name: 'Greenmantle Ring', slot: 'ring1',
    effects: { spellDcBonus: 1 }, effectLine: '+1 spell save DC',
    classGate: 'druid',
  },
  {
    id: 'greenmantle-cord', setId: 'greenmantle', name: 'Greenmantle Cord', slot: 'belt',
    effects: { tempHpPerCombat: 5 }, effectLine: '+5 temporary HP at the start of each fight',
    classGate: 'druid',
  },
  {
    id: 'greenmantle-boots', setId: 'greenmantle', name: 'Greenmantle Boots', slot: 'boots',
    effects: { lifestealPct: 3 }, effectLine: 'Heal 3% of your weapon damage',
    classGate: 'druid',
  },

  // --- Troubadour's Motley (Bard, 3-piece — song & sustain) ----------------
  {
    id: 'troubadour-cap', setId: 'troubadour', name: 'Troubadour Cap', slot: 'helm',
    effects: { spellDamageBonus: 2 }, effectLine: '+2 spell damage',
    classGate: 'bard',
  },
  {
    id: 'troubadour-medallion', setId: 'troubadour', name: 'Troubadour Medallion', slot: 'amulet',
    effects: { spellDcBonus: 1 }, effectLine: '+1 spell save DC',
    classGate: 'bard',
  },
  {
    id: 'troubadour-ring', setId: 'troubadour', name: 'Troubadour Ring', slot: 'ring1',
    effects: { spellLifestealPct: 4 }, effectLine: 'Heal 4% of your spell damage',
    classGate: 'bard',
  },

  // --- Warsong (Fighter-bound) ---------------------------------------------
  {
    id: 'warsong-gauntlet', setId: 'warsong', name: 'Warsong Gauntlet', slot: 'belt',
    effects: { followupDamageBonus: 3 }, effectLine: '+3 damage on each attack after your first in a turn',
    classGate: 'fighter',
  },
  {
    id: 'warsong-crest', setId: 'warsong', name: 'Warsong Crest', slot: 'helm',
    effects: { bleedDamage: 3 }, effectLine: '+3 bleed damage a turn for 3 turns on each weapon hit',
    classGate: 'fighter',
  },

  // --- Ironclad Vow (Fighter, NG+) -----------------------------------------
  {
    id: 'ironclad-banner', setId: 'ironclad', name: 'Ironclad Banner', slot: 'mainHand',
    effects: { followupDamageBonus: 2 }, effectLine: '+2 damage on each attack after your first in a turn',
    enhancement: 2, classGate: 'fighter', ascensionExclusive: true,
  },
  {
    id: 'ironclad-greaves', setId: 'ironclad', name: 'Ironclad Greaves', slot: 'armor',
    effects: { tempHpPerCombat: 6 }, effectLine: '+6 temporary HP at the start of each fight',
    enhancement: 2, classGate: 'fighter', ascensionExclusive: true,
  },
  {
    id: 'ironclad-helm', setId: 'ironclad', name: 'Ironclad Helm', slot: 'helm',
    effects: { critRangeBonus: 1 }, effectLine: '+1 crit range (19-20)',
    classGate: 'fighter', ascensionExclusive: true,
  },

  // --- Bloodrage Wrath (Barbarian, NG+, GRAND 8-piece) ---------------------
  {
    id: 'bloodrage-fang', setId: 'bloodrage', name: 'Bloodrage Greataxe', slot: 'mainHand',
    effects: { rageDamageBonus: 4 }, effectLine: '+4 melee damage while raging',
    enhancement: 2, classGate: 'barbarian', ascensionExclusive: true,
  },
  {
    id: 'bloodrage-pelt', setId: 'bloodrage', name: 'Bloodrage Pelt', slot: 'armor',
    effects: { tempHpPerCombat: 6 }, effectLine: '+6 temporary HP at the start of each fight',
    enhancement: 2, classGate: 'barbarian', ascensionExclusive: true,
  },
  {
    id: 'bloodrage-totem', setId: 'bloodrage', name: 'Bloodrage Totem', slot: 'amulet',
    effects: { bleedDamage: 3 }, effectLine: '+3 bleed damage a turn for 3 turns on each weapon hit',
    classGate: 'barbarian', ascensionExclusive: true,
  },
  {
    id: 'bloodrage-helm', setId: 'bloodrage', name: 'Bloodrage Skullhelm', slot: 'helm',
    effects: { critRangeBonus: 1 }, effectLine: '+1 crit range (19-20)',
    classGate: 'barbarian', ascensionExclusive: true,
  },
  {
    id: 'bloodrage-ring', setId: 'bloodrage', name: 'Bloodrage Tusk-Ring', slot: 'ring1',
    effects: { lifestealPct: 5 }, effectLine: 'Heal 5% of your weapon damage',
    classGate: 'barbarian', ascensionExclusive: true,
  },
  {
    id: 'bloodrage-band', setId: 'bloodrage', name: 'Bloodrage Sinew-Band', slot: 'ring2',
    effects: { rageDamageBonus: 2 }, effectLine: '+2 melee damage while raging',
    classGate: 'barbarian', ascensionExclusive: true,
  },
  {
    id: 'bloodrage-belt', setId: 'bloodrage', name: 'Bloodrage Girdle', slot: 'belt',
    effects: { damageBonus: 2 }, effectLine: '+2 weapon damage',
    classGate: 'barbarian', ascensionExclusive: true,
  },
  {
    id: 'bloodrage-boots', setId: 'bloodrage', name: 'Bloodrage Treads', slot: 'boots',
    effects: { regenPerTurn: 2 }, effectLine: 'Heal 2 HP at the start of your next 3 turns after a weapon hit',
    classGate: 'barbarian', ascensionExclusive: true,
  },

  // --- Wildstalker's Garb (Ranger, NG+) ------------------------------------
  {
    id: 'wildstalker-pelt', setId: 'wildstalker', name: 'Wildstalker Pelt', slot: 'armor',
    effects: { lifestealPct: 5 }, effectLine: 'Heal 5% of your weapon damage',
    enhancement: 2, classGate: 'ranger', ascensionExclusive: true,
  },
  {
    id: 'wildstalker-cowl', setId: 'wildstalker', name: 'Wildstalker Cowl', slot: 'helm',
    effects: { markDamageBonus: 3 }, effectLine: "+3 damage to your Hunter's Mark target",
    classGate: 'ranger', ascensionExclusive: true,
  },
  {
    id: 'wildstalker-quiver', setId: 'wildstalker', name: 'Wildstalker Quiver', slot: 'belt',
    effects: { critRangeBonus: 1 }, effectLine: '+1 crit range (19-20)',
    classGate: 'ranger', ascensionExclusive: true,
  },

  // --- Vestments of the Archmagi (Wizard, NG+, GRAND 9-piece) --------------
  {
    id: 'archmagi-wand', setId: 'archmagi', name: 'Wand of the Archmagi', slot: 'mainHand',
    effects: { spellDamageBonus: 3 }, effectLine: '+3 spell damage',
    enhancement: 2, classGate: 'wizard', ascensionExclusive: true,
  },
  {
    id: 'archmagi-orb', setId: 'archmagi', name: 'Orb of the Archmagi', slot: 'offHand',
    effects: { spellDcBonus: 1 }, effectLine: '+1 spell save DC',
    classGate: 'wizard', ascensionExclusive: true,
  },
  {
    id: 'archmagi-vestments', setId: 'archmagi', name: 'Vestments of the Archmagi', slot: 'armor',
    effects: { spellDamageBonus: 3 }, effectLine: '+3 spell damage',
    classGate: 'wizard', ascensionExclusive: true,
  },
  {
    id: 'archmagi-amulet', setId: 'archmagi', name: 'Amulet of the Archmagi', slot: 'amulet',
    effects: { spellAttackBonus: 1 }, effectLine: '+1 to spell attack rolls',
    classGate: 'wizard', ascensionExclusive: true,
  },
  {
    id: 'archmagi-helm', setId: 'archmagi', name: 'Crown of the Archmagi', slot: 'helm',
    effects: { spellDcBonus: 1 }, effectLine: '+1 spell save DC',
    classGate: 'wizard', ascensionExclusive: true,
  },
  {
    id: 'archmagi-ring', setId: 'archmagi', name: 'Ring of the Archmagi', slot: 'ring1',
    effects: { bonusSpellSlotsL1: 1 }, effectLine: '+1 to your level 1 spell slots after a rest',
    classGate: 'wizard', ascensionExclusive: true,
  },
  {
    id: 'archmagi-band', setId: 'archmagi', name: 'Band of the Archmagi', slot: 'ring2',
    effects: { spellDamageBonus: 2 }, effectLine: '+2 spell damage',
    classGate: 'wizard', ascensionExclusive: true,
  },
  {
    id: 'archmagi-girdle', setId: 'archmagi', name: 'Girdle of the Archmagi', slot: 'belt',
    effects: { spellAttackBonus: 1 }, effectLine: '+1 to spell attack rolls',
    classGate: 'wizard', ascensionExclusive: true,
  },
  {
    id: 'archmagi-slippers', setId: 'archmagi', name: 'Slippers of the Archmagi', slot: 'boots',
    effects: { spellLifestealPct: 2, regenPerTurn: 2 },
    effectLine: 'Heal 2% of your spell damage, heal 2 HP at the start of your next 3 turns after a weapon hit',
    classGate: 'wizard', ascensionExclusive: true,
  },

  // --- Greenwarden's Mantle (Druid, NG+) -----------------------------------
  {
    id: 'greenwarden-mantle', setId: 'greenwarden', name: 'Greenwarden Mantle', slot: 'armor',
    effects: { regenPerTurn: 2 }, effectLine: 'Heal 2 HP at the start of your next 3 turns after a weapon hit',
    enhancement: 2, classGate: 'druid', ascensionExclusive: true,
  },
  {
    id: 'greenwarden-circlet', setId: 'greenwarden', name: 'Greenwarden Circlet', slot: 'helm',
    effects: { spellDamageBonus: 3 }, effectLine: '+3 spell damage',
    classGate: 'druid', ascensionExclusive: true,
  },
  {
    id: 'greenwarden-seed', setId: 'greenwarden', name: 'Greenwarden Seed', slot: 'amulet',
    effects: { lifestealPct: 5 }, effectLine: 'Heal 5% of your weapon damage',
    classGate: 'druid', ascensionExclusive: true,
  },

  // --- Shadowdancer's Suite (Rogue, NG+) -----------------------------------
  {
    id: 'shadowdancer-blade', setId: 'shadowdancer', name: 'Shadowdancer Blade', slot: 'mainHand',
    effects: { critRangeBonus: 1 }, effectLine: '+1 crit range (19-20)',
    enhancement: 2, classGate: 'rogue', ascensionExclusive: true,
  },
  {
    id: 'shadowdancer-cloak', setId: 'shadowdancer', name: 'Shadowdancer Cloak', slot: 'armor',
    effects: { lifestealPct: 5 }, effectLine: 'Heal 5% of your weapon damage',
    enhancement: 2, classGate: 'rogue', ascensionExclusive: true,
  },
  {
    id: 'shadowdancer-cowl', setId: 'shadowdancer', name: 'Shadowdancer Cowl', slot: 'helm',
    effects: { sneakDamageBonus: 3 }, effectLine: '+3 Sneak Attack damage',
    classGate: 'rogue', ascensionExclusive: true,
  },

  // --- Revenant's Resolve (universal, NG+) ---------------------------------
  {
    id: 'revenant-heart', setId: 'revenant', name: 'Revenant Heart', slot: 'amulet',
    effects: { tempHpPerCombat: 6 }, effectLine: '+6 temporary HP at the start of each fight',
    ascensionExclusive: true,
  },
  {
    id: 'revenant-shroud', setId: 'revenant', name: 'Revenant Shroud', slot: 'boots',
    effects: { regenPerTurn: 2 }, effectLine: 'Heal 2 HP at the start of your next 3 turns after a weapon hit',
    ascensionExclusive: true,
  },
  {
    id: 'revenant-chain', setId: 'revenant', name: 'Revenant Chain', slot: 'ring1',
    effects: { lifestealPct: 5 }, effectLine: 'Heal 5% of your weapon damage',
    ascensionExclusive: true,
  },

  // --- Conqueror's Wake (universal, NG+) -----------------------------------
  {
    id: 'conqueror-crown', setId: 'conqueror', name: 'Conqueror Crown', slot: 'helm',
    effects: { bleedDamage: 4 }, effectLine: '+4 bleed damage a turn for 3 turns on each weapon hit',
    ascensionExclusive: true,
  },
  {
    id: 'conqueror-gauntlet', setId: 'conqueror', name: 'Conqueror Gauntlet', slot: 'ring1',
    effects: { critRangeBonus: 1 }, effectLine: '+1 crit range (19-20)',
    ascensionExclusive: true,
  },
  {
    id: 'conqueror-sigil', setId: 'conqueror', name: 'Conqueror Sigil', slot: 'amulet',
    effects: { lifestealPct: 5 }, effectLine: 'Heal 5% of your weapon damage',
    ascensionExclusive: true,
  },
];

export const GEAR_SETS: GearSet[] = [
  {
    id: 'vigil',
    name: 'Aegis of the Vigil',
    flavor: 'From wardens who never left the wall.',
    pieceIds: ['vigil-helm', 'vigil-mantle', 'vigil-heart'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +4 temporary HP at the start of each fight', bonuses: { tempHpPerCombat: 4 } },
      { piecesRequired: 3, label: '3 pieces: heal 5% of your weapon damage', bonuses: { lifestealPct: 5 } },
    ],
  },
  {
    id: 'wayfarer',
    name: "Wayfarer's Kit",
    flavor: 'Road gear, patched more often than washed.',
    pieceIds: ['wayfarer-charm', 'wayfarer-belt', 'wayfarer-treads'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +1 to weapon attack rolls', bonuses: { attackBonus: 1 } },
      { piecesRequired: 3, label: '3 pieces: +2 weapon damage, +1 AC', bonuses: { damageBonus: 2, acBonus: 1 } },
    ],
  },
  {
    id: 'lanternkeeper',
    name: "Lanternkeeper's Watch",
    flavor: "The night watch's kit still smells of lamp oil.",
    pieceIds: ['lanternkeeper-helm', 'lanternkeeper-charm', 'lanternkeeper-signet', 'lanternkeeper-cord'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +6 temporary HP at the start of each fight', bonuses: { tempHpPerCombat: 6 } },
      { piecesRequired: 4, label: '4 pieces: +2 AC, heal 2 HP at the start of your next 3 turns after a weapon hit', bonuses: { acBonus: 2, regenPerTurn: 2 } },
    ],
  },
  {
    id: 'gravewright',
    name: "Gravewright's Due",
    flavor: "A gravedigger's tools, well used.",
    pieceIds: ['gravewright-locket', 'gravewright-band', 'gravewright-seal', 'gravewright-girdle'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: heal 4% of your weapon damage', bonuses: { lifestealPct: 4 } },
      { piecesRequired: 4, label: '4 pieces: +4 bleed damage a turn for 3 turns on each weapon hit, heal 5% of your weapon damage', bonuses: { bleedDamage: 4, lifestealPct: 5 } },
    ],
  },
  {
    id: 'pilgrim',
    name: "Pilgrim's Reliquary",
    flavor: 'One keepsake from each shrine on the road.',
    pieceIds: [
      'pilgrim-circlet', 'pilgrim-reliquary', 'pilgrim-ring-road',
      'pilgrim-ring-vow', 'pilgrim-cincture', 'pilgrim-sandals',
    ],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +1 AC', bonuses: { acBonus: 1 } },
      { piecesRequired: 4, label: '4 pieces: +1 to weapon attack rolls, +2 weapon damage', bonuses: { damageBonus: 2, attackBonus: 1 } },
      {
        piecesRequired: 6,
        label: '6 pieces: +1 crit range (19-20), +10 temporary HP at the start of each fight, heal 5% of your weapon damage',
        bonuses: { tempHpPerCombat: 10, critRangeBonus: 1, lifestealPct: 5 },
      },
    ],
  },
  {
    id: 'warlord',
    name: "Warlord's Panoply",
    flavor: "A commander's full war kit, polished by someone else.",
    classGate: 'fighter',
    pieceIds: [
      'warlord-blade', 'warlord-bulwark', 'warlord-plate', 'warlord-greathelm', 'warlord-torc',
      'warlord-ring-command', 'warlord-ring-war', 'warlord-warbelt', 'warlord-sabatons',
    ],
    bonuses: [
      { piecesRequired: 3, label: '3 pieces: +2 weapon damage', bonuses: { damageBonus: 2 } },
      { piecesRequired: 6, label: '6 pieces: +1 to weapon attack rolls, +6 temporary HP at the start of each fight', bonuses: { tempHpPerCombat: 6, attackBonus: 1 } },
      {
        piecesRequired: 9,
        label: '9 pieces: +1 crit range (19-20), +2 AC, +4 damage on each attack after your first in a turn',
        bonuses: { critRangeBonus: 1, followupDamageBonus: 4, acBonus: 2 },
      },
    ],
  },
  {
    id: 'ruinhide',
    name: 'Ruinhide Harness',
    flavor: 'Hide and bone from beasts that bit first.',
    classGate: 'barbarian',
    pieceIds: ['ruinhide-fang', 'ruinhide-band', 'ruinhide-girdle', 'ruinhide-treads'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +3 melee damage while raging', bonuses: { rageDamageBonus: 3 } },
      { piecesRequired: 4, label: '4 pieces: +4 bleed damage a turn for 3 turns on each weapon hit, heal 5% of your weapon damage', bonuses: { bleedDamage: 4, lifestealPct: 5 } },
    ],
  },
  {
    id: 'nightveil',
    name: 'Nightveil Garb',
    flavor: 'Black cloth and soft soles.',
    classGate: 'rogue',
    pieceIds: ['nightveil-cowl', 'nightveil-pendant', 'nightveil-ring', 'nightveil-treads'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +1 to weapon attack rolls', bonuses: { attackBonus: 1 } },
      { piecesRequired: 4, label: '4 pieces: +1 crit range (19-20), +4 Sneak Attack damage', bonuses: { critRangeBonus: 1, sneakDamageBonus: 4 } },
    ],
  },
  {
    id: 'wolfpack',
    name: 'Wolfpack Kit',
    flavor: 'Worn by hunters who follow the blood.',
    classGate: 'ranger',
    pieceIds: ['wolfpack-hood', 'wolfpack-fang', 'wolfpack-band', 'wolfpack-quiver'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +1 to weapon attack rolls', bonuses: { attackBonus: 1 } },
      { piecesRequired: 4, label: "4 pieces: +4 damage to your Hunter's Mark target, +3 bleed damage a turn for 3 turns on each weapon hit", bonuses: { markDamageBonus: 4, bleedDamage: 3 } },
    ],
  },
  {
    id: 'cloudstep',
    name: 'Cloudstep Regalia',
    flavor: 'Jade and light wraps for a fast fist.',
    classGate: 'monk',
    pieceIds: ['cloudstep-band', 'cloudstep-wraps', 'cloudstep-sash'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +1 AC', bonuses: { acBonus: 1 } },
      { piecesRequired: 3, label: '3 pieces: +2 weapon damage, +1 crit range (19-20)', bonuses: { critRangeBonus: 1, damageBonus: 2 } },
    ],
  },
  {
    id: 'oathbound',
    name: 'Oathbound Regalia',
    flavor: 'Blessed war gear for someone who keeps promises.',
    classGate: 'paladin',
    pieceIds: ['oathbound-helm', 'oathbound-amulet', 'oathbound-ring', 'oathbound-belt', 'oathbound-sabatons'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +6 temporary HP at the start of each fight', bonuses: { tempHpPerCombat: 6 } },
      { piecesRequired: 3, label: '3 pieces: +2 weapon damage', bonuses: { damageBonus: 2 } },
      { piecesRequired: 5, label: '5 pieces: +2 AC, heal 5% of your weapon damage', bonuses: { acBonus: 2, lifestealPct: 5 } },
    ],
  },
  {
    id: 'arcanist',
    name: "Arcanist's Study",
    flavor: 'What a scholar wears to a fight.',
    classGate: 'wizard',
    pieceIds: ['arcanist-circlet', 'arcanist-pendant', 'arcanist-ring', 'arcanist-sash'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +1 spell save DC', bonuses: { spellDcBonus: 1 } },
      { piecesRequired: 4, label: '4 pieces: +3 spell damage, +1 to spell attack rolls', bonuses: { spellDamageBonus: 3, spellAttackBonus: 1 } },
    ],
  },
  {
    id: 'greenmantle',
    name: 'Greenmantle Vestments',
    flavor: 'Briar and root that still grow a little.',
    classGate: 'druid',
    pieceIds: ['greenmantle-crown', 'greenmantle-charm', 'greenmantle-ring', 'greenmantle-cord', 'greenmantle-boots'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +5 temporary HP at the start of each fight', bonuses: { tempHpPerCombat: 5 } },
      { piecesRequired: 3, label: '3 pieces: +1 spell save DC', bonuses: { spellDcBonus: 1 } },
      { piecesRequired: 5, label: '5 pieces: +3 spell damage, heal 2 HP at the start of your next 3 turns after a weapon hit', bonuses: { spellDamageBonus: 3, regenPerTurn: 2 } },
    ],
  },
  {
    id: 'troubadour',
    name: "Troubadour's Motley",
    flavor: 'Stage clothes with a few knife holes.',
    classGate: 'bard',
    pieceIds: ['troubadour-cap', 'troubadour-medallion', 'troubadour-ring'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +1 spell save DC', bonuses: { spellDcBonus: 1 } },
      { piecesRequired: 3, label: '3 pieces: +3 spell damage, heal 4% of your spell damage', bonuses: { spellDamageBonus: 3, spellLifestealPct: 4 } },
    ],
  },
  {
    id: 'warsong',
    name: 'Warsong Panoply',
    flavor: 'Worn by whoever charges first.',
    classGate: 'fighter',
    pieceIds: ['warsong-gauntlet', 'warsong-crest'],
    bonuses: [
      {
        piecesRequired: 2,
        label: '2 pieces: +1 crit range (19-20), +2 damage on each attack after your first in a turn',
        bonuses: { critRangeBonus: 1, followupDamageBonus: 2 },
      },
    ],
  },
  {
    id: 'ironclad',
    name: 'Ironclad Vow',
    flavor: "A captain's armor, dented only on the front.",
    classGate: 'fighter',
    ascensionExclusive: true,
    pieceIds: ['ironclad-banner', 'ironclad-greaves', 'ironclad-helm'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +4 damage on each attack after your first in a turn', bonuses: { followupDamageBonus: 4 } },
      {
        piecesRequired: 3,
        label: '3 pieces: +1 crit range (19-20), +8 temporary HP at the start of each fight',
        bonuses: { tempHpPerCombat: 8, critRangeBonus: 1 },
      },
    ],
  },
  {
    id: 'bloodrage',
    name: 'Bloodrage Wrath',
    flavor: 'Trophies from everything that failed to kill you.',
    classGate: 'barbarian',
    ascensionExclusive: true,
    pieceIds: [
      'bloodrage-fang', 'bloodrage-pelt', 'bloodrage-totem', 'bloodrage-helm',
      'bloodrage-ring', 'bloodrage-band', 'bloodrage-belt', 'bloodrage-boots',
    ],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +4 melee damage while raging', bonuses: { rageDamageBonus: 4 } },
      {
        piecesRequired: 4,
        label: '4 pieces: +1 crit range (19-20), +8 temporary HP at the start of each fight',
        bonuses: { tempHpPerCombat: 8, critRangeBonus: 1 },
      },
      {
        piecesRequired: 6,
        label: '6 pieces: +5 bleed damage a turn for 3 turns on each weapon hit, heal 6% of your weapon damage',
        bonuses: { bleedDamage: 5, lifestealPct: 6 },
      },
      {
        piecesRequired: 8,
        label: '8 pieces: +3 weapon damage, +6 melee damage while raging',
        bonuses: { rageDamageBonus: 6, damageBonus: 3 },
      },
    ],
  },
  {
    id: 'wildstalker',
    name: "Wildstalker's Garb",
    flavor: 'Hunting gear that smells like the woods.',
    classGate: 'ranger',
    ascensionExclusive: true,
    pieceIds: ['wildstalker-pelt', 'wildstalker-cowl', 'wildstalker-quiver'],
    bonuses: [
      { piecesRequired: 2, label: "2 pieces: +5 damage to your Hunter's Mark target", bonuses: { markDamageBonus: 5 } },
      { piecesRequired: 3, label: '3 pieces: heal 6% of your weapon damage', bonuses: { lifestealPct: 6 } },
    ],
  },
  {
    id: 'archmagi',
    name: 'Vestments of the Archmagi',
    flavor: 'The clothes of a mage who died of old age.',
    classGate: 'wizard',
    ascensionExclusive: true,
    pieceIds: [
      'archmagi-wand', 'archmagi-orb', 'archmagi-vestments', 'archmagi-amulet',
      'archmagi-helm', 'archmagi-ring', 'archmagi-band', 'archmagi-girdle', 'archmagi-slippers',
    ],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +4 spell damage, +1 to spell attack rolls', bonuses: { spellDamageBonus: 4, spellAttackBonus: 1 } },
      { piecesRequired: 4, label: '4 pieces: +1 spell save DC, +1 to your level 1 spell slots after a rest', bonuses: { spellDcBonus: 1, bonusSpellSlotsL1: 1 } },
      { piecesRequired: 6, label: '6 pieces: +6 spell damage', bonuses: { spellDamageBonus: 6 } },
      {
        piecesRequired: 9,
        label: '9 pieces: +2 spell save DC, +2 to spell attack rolls, +1 to your level 1 spell slots after a rest',
        bonuses: { spellDcBonus: 2, spellAttackBonus: 2, bonusSpellSlotsL1: 1 },
      },
    ],
  },
  {
    id: 'greenwarden',
    name: "Greenwarden's Mantle",
    flavor: 'Moss and bark that grew to fit you.',
    classGate: 'druid',
    ascensionExclusive: true,
    pieceIds: ['greenwarden-mantle', 'greenwarden-circlet', 'greenwarden-seed'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: heal 3 HP at the start of your next 3 turns after a weapon hit', bonuses: { regenPerTurn: 3 } },
      { piecesRequired: 3, label: '3 pieces: +4 spell damage, heal 5% of your weapon damage', bonuses: { spellDamageBonus: 4, lifestealPct: 5 } },
    ],
  },
  {
    id: 'shadowdancer',
    name: "Shadowdancer's Suite",
    flavor: 'Dark cloth your eye keeps sliding off.',
    classGate: 'rogue',
    ascensionExclusive: true,
    pieceIds: ['shadowdancer-blade', 'shadowdancer-cloak', 'shadowdancer-cowl'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +5 Sneak Attack damage', bonuses: { sneakDamageBonus: 5 } },
      { piecesRequired: 3, label: '3 pieces: +1 crit range (19-20), heal 5% of your weapon damage', bonuses: { critRangeBonus: 1, lifestealPct: 5 } },
    ],
  },
  {
    id: 'revenant',
    name: "Revenant's Resolve",
    flavor: 'Burial clothes, hardly worn.',
    ascensionExclusive: true,
    pieceIds: ['revenant-heart', 'revenant-shroud', 'revenant-chain'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +8 temporary HP at the start of each fight', bonuses: { tempHpPerCombat: 8 } },
      { piecesRequired: 3, label: '3 pieces: heal 5% of your weapon damage, heal 3 HP at the start of your next 3 turns after a weapon hit', bonuses: { regenPerTurn: 3, lifestealPct: 5 } },
    ],
  },
  {
    id: 'conqueror',
    name: "Conqueror's Wake",
    flavor: 'Made from the crowns and swords of beaten kings.',
    ascensionExclusive: true,
    pieceIds: ['conqueror-crown', 'conqueror-gauntlet', 'conqueror-sigil'],
    bonuses: [
      { piecesRequired: 2, label: '2 pieces: +5 bleed damage a turn for 3 turns on each weapon hit', bonuses: { bleedDamage: 5 } },
      { piecesRequired: 3, label: '3 pieces: +1 crit range (19-20), heal 6% of your weapon damage', bonuses: { critRangeBonus: 1, lifestealPct: 6 } },
    ],
  },
];

const SET_BY_ID = new Map(GEAR_SETS.map((s) => [s.id, s]));
const PIECE_BY_ID = new Map(SET_PIECES.map((p) => [p.id, p]));

/** Stable id list of every set piece — drop pools, validity checks. */
export const SET_PIECE_ORDER: readonly string[] = SET_PIECES.map((p) => p.id);

export function getGearSet(id: string): GearSet | undefined {
  return SET_BY_ID.get(id);
}

export function getSetPiece(id: string): SetPiece | undefined {
  return PIECE_BY_ID.get(id);
}

/** The set a piece belongs to, if any. */
export function setForPiece(pieceId: string): GearSet | undefined {
  const piece = PIECE_BY_ID.get(pieceId);
  return piece ? SET_BY_ID.get(piece.setId) : undefined;
}

/** Whether a set piece may be EQUIPPED by a character of the given class. */
export function canEquipSetPiece(id: string, classId: ClassId): boolean {
  const piece = PIECE_BY_ID.get(id);
  if (!piece) return false;
  return !piece.classGate || piece.classGate === classId;
}

/**
 * Sets a class can EARN pieces of: every universal set plus that class's own
 * bound sets, with the Ascension-exclusive (New Game+) sets folded in only when
 * `allowExclusive`. The unlock-on-find drop (metaStore.grantSetPieceDrop) picks
 * a set from here, marks it unlocked, and hands over one of its class-legal pieces.
 */
export function setDropPool(classId: ClassId, allowExclusive: boolean): GearSet[] {
  return GEAR_SETS.filter(
    (s) => (!s.classGate || s.classGate === classId) && (allowExclusive || !s.ascensionExclusive),
  );
}

/**
 * Every met set-tier bonus from the currently-equipped set-piece ids, as a flat
 * list of effect payloads (each met threshold contributes its own entry; they
 * stack).
 */
export function computeSetBonuses(activeIds: readonly string[]): AffixModifiers[] {
  const active = new Set(activeIds);
  const out: AffixModifiers[] = [];
  for (const set of GEAR_SETS) {
    const have = set.pieceIds.filter((id) => active.has(id)).length;
    if (have < 2) continue;
    for (const tier of set.bonuses) {
      if (have >= tier.piecesRequired) out.push(tier.bonuses);
    }
  }
  return out;
}

/** Total pieces that make up a set — its "size" (3 up to the grand 8/9-piece sets). */
export function setSize(set: GearSet): number {
  return set.pieceIds.length;
}

/** How many pieces of a set are in the given active-id list (set-progress UI). */
export function setProgress(set: GearSet, activeIds: readonly string[]): number {
  const active = new Set(activeIds);
  return set.pieceIds.filter((id) => active.has(id)).length;
}

/**
 * The effect payloads of the given set pieces PLUS any completed-set bonuses, as
 * a flat list. The engine calls this LIVE on the WORN pieces
 * (engine/items/setGear.equippedSetMods → characterAffixMods), folding each entry
 * into the shared affix pipeline so the effects ride every channel the engine
 * already reads. The pieces' base stats + `+N` enhancement ride the normal
 * equipment path instead. `wornIds` counts toward the bonuses when it is wider
 * than `ids` (a set weapon resting in the other hand).
 */
export function aggregateSetEffects(
  ids: readonly string[],
  wornIds: readonly string[] = ids,
): AffixModifiers[] {
  const out: AffixModifiers[] = [];
  for (const id of ids) {
    const piece = PIECE_BY_ID.get(id);
    if (piece) out.push(piece.effects);
  }
  out.push(...computeSetBonuses(wornIds));
  return out;
}
