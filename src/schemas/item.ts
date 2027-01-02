import { z } from 'zod';
import { DamageTypeSchema, RaritySchema } from './ids';

export const WeaponPropertySchema = z.enum([
  'light',
  'heavy',
  'finesse',
  'two-handed',
  'versatile',
  'reach',
  'ammunition',
  'loading',
  'special',
]);
export type WeaponProperty = z.infer<typeof WeaponPropertySchema>;

const DiceExpressionStringSchema = z
  .string()
  .regex(/^(\d+)?d(\d+)(?:\s*[+-]\s*\d+)?$/i, 'Expected dice expression like "1d8" or "2d6+3"');

export const WeaponSchema = z.object({
  id: z.string(),
  kind: z.literal('weapon'),
  name: z.string(),
  category: z.enum(['simple', 'martial']),
  damage: DiceExpressionStringSchema,
  damageType: DamageTypeSchema,
  properties: z.array(WeaponPropertySchema),
  /** Damage dice when wielded two-handed (only for versatile weapons). */
  versatileDamage: DiceExpressionStringSchema.optional(),
  /** Range in feet for ranged or thrown weapons: [normal, long]. */
  range: z.tuple([z.number(), z.number()]).optional(),
  /**
   * A CHA caster-weapon (the Bard's War Lute): its attack AND damage scale off
   * the wielder's spellcasting modifier (Charisma for the Bard) instead of
   * STR/DEX — the "wand" the caster-leaning Bard strikes with. Read in
   * playerAttack; ignored by classes that don't cast off the spellcasting mod.
   */
  casterWeapon: z.boolean().optional(),
  /**
   * Inherent to-hit modifier — the accuracy lever. The accurate weapon of a
   * redundant pair carries +N here in exchange for a smaller damage die (the
   * shortbow trades the longbow's larger die for +2 to hit).
   */
  attackMod: z.number().optional(),
  /**
   * Inherent flat damage modifier — the damage lever. The hard-hitting weapon
   * of a pair carries +N here (the longbow over the more accurate shortbow).
   */
  damageMod: z.number().optional(),
  /** The plain weapon it handles like: its swing, its sound, and what a class can do with it. */
  countsAs: z.string().optional(),
  /**
   * Goes on the hands and leaves the hero's own strikes in place, with its
   * damageMod on top: a monk's fists always, a druid's claws in Wild Shape.
   */
  overHands: z.enum(['fists', 'claws']).optional(),
});
export type Weapon = z.infer<typeof WeaponSchema>;

export const ArmorSchema = z.object({
  id: z.string(),
  kind: z.literal('armor'),
  name: z.string(),
  /**
   * A robe sets no Armor of its own, so the bare-skin guard of a monk, a barbarian or a
   * wizard still counts under it. A trinket is whatever goes in the other hand and is
   * neither a shield nor a blade: an orb, a book, a bell.
   */
  category: z.enum(['light', 'heavy', 'shield', 'robe', 'trinket']),
  /** Armor: the whole of it for a suit, what it adds for a shield, 0 for a robe or a trinket. */
  baseAC: z.number(),
  /** Made to whoever wears it: each class gets the armor it is used to (`fitTo`). */
  fitted: z.boolean().optional(),
  /** Hangs off the belt or the back, so it goes with a weapon that takes both hands. */
  handsFree: z.boolean().optional(),
});
export type Armor = z.infer<typeof ArmorSchema>;

export const ConsumableSchema = z.object({
  id: z.string(),
  kind: z.literal('consumable'),
  name: z.string(),
  /** What category of effect — drives UI grouping. */
  effect: z.enum(['heal', 'buff', 'utility']),
  /** Heal expression like "2d4+2". Only present if effect='heal'. */
  healDice: DiceExpressionStringSchema.optional(),
  /**
   * Regen tail (Potion of Vitality). On top of the immediate `healDice`, knit
   * `regenPerTurnDice` HP at the start of each of the next `regenTurns` player
   * turns — rolled once on drink and applied flat each tick (mirrors the Druid's
   * Regrowth HOT). Present together or not at all; absent = a plain one-shot heal.
   */
  regenPerTurnDice: DiceExpressionStringSchema.optional(),
  regenTurns: z.number().int().positive().optional(),
  /**
   * Percentage heal: restores this percent (0–100) of max HP on drink. The
   * deep-ladder rungs (Superior Healing, Vigor) use this instead of flat dice —
   * a percent scales with the drinker forever, no level-band math to mistune.
   * Stacks additively with `healDice` if both are present.
   */
  healPercent: z.number().min(0).max(100).optional(),
  /**
   * Temp HP granted on drink, as a percent (0–100) of max HP (Potion of Vigor's
   * over-shield). Temp HP never stacks — the drinker keeps the larger of this
   * grant and any pool already up.
   */
  tempHpPercent: z.number().min(0).max(100).optional(),
  /**
   * Flat incoming-damage reduction for the rest of THIS combat (Elixir of
   * Iron). Read in applyDamage beside the paladin aura / Song of Steel shaves;
   * cleared in combat resolution like Antitoxin's immunity.
   */
  encounterDamageReduction: z.number().optional(),
  /**
   * Flat bonus to weapon attack rolls / weapon damage for the rest of THIS
   * combat (Oil of Sharpness). Read in playerAttack; cleared in combat
   * resolution like Antitoxin's immunity.
   */
  encounterAttackBonus: z.number().optional(),
  encounterDamageBonus: z.number().optional(),
  /** Cost in gp when bought. */
  cost: z.number(),
  rarity: RaritySchema,
  /** Action economy required: 'action' or 'bonus'. */
  actionCost: z.enum(['action', 'bonus']),
  description: z.string().optional(),
});
export type Consumable = z.infer<typeof ConsumableSchema>;

/** What goes on the head or the feet. */
export const AccessorySchema = z.object({
  id: z.string(),
  kind: z.literal('accessory'),
  name: z.string(),
  accessorySlot: z.enum(['helm', 'boots']),
});
export type Accessory = z.infer<typeof AccessorySchema>;

export const ItemSchema = z.discriminatedUnion('kind', [
  WeaponSchema,
  ArmorSchema,
  ConsumableSchema,
  AccessorySchema,
]);
export type Item = z.infer<typeof ItemSchema>;

/** One thing a hero carries or wears. */
export interface ItemRef {
  itemId: string;
  /**
   * Gear only: the chapter its number belongs to (`engine/items/number.ts`). What a hero
   * starts with has none, which is chapter 0.
   */
  level?: number;
}
