import { z } from 'zod';
import { SkillSchema } from './ids';
import { GearRaritySchema } from './item';

export const EventEffectSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('hp_delta'), amount: z.number() }),
  z.object({ kind: z.literal('temp_hp'), amount: z.number().positive() }),
  z.object({ kind: z.literal('gold_delta'), amount: z.number() }),
  z.object({ kind: z.literal('grant_blessing'), random: z.literal(true).optional() }),
  /** The first of `ids` this character can use and doesn't hold yet, else a random new blessing. */
  z.object({ kind: z.literal('grant_blessing_id'), ids: z.array(z.string()).min(1) }),
  /**
   * Hand the character a piece of gear: a fixed item id, or a loot roll of the
   * given rarity that is always legal for the character's class. It lands in the
   * pack unequipped.
   */
  z.object({
    kind: z.literal('grant_item'),
    item: z.union([
      z.string(),
      z.object({
        rarity: GearRaritySchema,
        kind: z.enum(['weapon', 'armor', 'accessory']).optional(),
      }),
    ]),
  }),
  /**
   * Bonus gold scaled by the character's effective CHA modifier, so a silver
   * tongue is worth more than the binary gate. Grants `perPoint × max(0, chaMod)` gold (a positive value can
   * also offset an upfront cost, i.e. "haggle the price down").
   */
  z.object({ kind: z.literal('cha_scaled_gold'), perPoint: z.number().int().positive() }),
  /** Swap one bane for a random quirk. A character with no bane gets a little gold instead. */
  z.object({ kind: z.literal('grant_quirk_reroll') }),
  z.object({ kind: z.literal('apply_attack_bonus_run'), amount: z.number().positive() }),
  z.object({ kind: z.literal('spawn_ambush'), monsterDefIds: z.array(z.string()) }),
  /**
   * Ready a tactical edge against an upcoming chapter boss. `weak-spot` (free)
   * is a minor opener advantage; `battle-plan` (paid) is a bigger gird + brace.
   * The buff is stored on the character keyed by boss def id and consumed at
   * the boss fight in `createCombat`. Buff magnitudes live in `bossIntel.ts`.
   */
  z.object({
    kind: z.literal('grant_boss_buff'),
    bossDefId: z.string(),
    tier: z.union([z.literal('weak-spot'), z.literal('battle-plan')]),
  }),
  z.object({ kind: z.literal('mark_bold_approach'), bossDefId: z.string() }),
  /** Somebody will remember this: a favour to call in, or a grudge that waits further on. See `content/bonds`. */
  z.object({ kind: z.literal('bond'), who: z.string(), as: z.enum(['friend', 'foe']) }),
  /** Word gets around: the next merchants charge `percent` more, or less when it's negative. */
  z.object({ kind: z.literal('shop_prices'), percent: z.number().int() }),
]);
export type EventEffect = z.infer<typeof EventEffectSchema>;

export const EventOutcomeSchema = z.object({
  resolution: z.string(),
  effects: z.array(EventEffectSchema),
});
export type EventOutcome = z.infer<typeof EventOutcomeSchema>;

export const EventChoiceSchema = z.object({
  id: z.string(),
  label: z.string(),
  /** The player is told that nobody knows what this does. Every other choice says it, worked out by `foretellChoice`. */
  mystery: z.literal(true).optional(),
  requiresGold: z.number().optional(),
  /**
   * Probability in [0,1] that `outcome` fires. When undefined, the choice is
   * deterministic and `outcome` always fires. When set, the UI shows a chance
   * chip and the engine rolls: pass → `outcome`, fail → `failureOutcome`
   * (or an empty outcome if none is supplied).
   */
  successChance: z.number().min(0).max(1).optional(),
  /**
   * Roll-based skill gate: d20 + the skill's ability modifier + proficiency
   * (see `skillCheck`) against `dc`. When set, the option is always offerable
   * (no hidden floor) and the engine rolls on pick — pass → `outcome`, fail →
   * `failureOutcome`. This is what makes a skill proficiency (persuasion,
   * deception, athletics, …) actually pay off in play. Distinct from the flat
   * `successChance` lottery, which ignores the character sheet.
   */
  skillCheck: z
    .object({
      skill: SkillSchema,
      dc: z.number().int().positive(),
    })
    .optional(),
  outcome: EventOutcomeSchema,
  failureOutcome: EventOutcomeSchema.optional(),
});
export type EventChoice = z.infer<typeof EventChoiceSchema>;

/**
 * What kind of beat an event is.
 */
export const EVENT_TYPES = [
  'shrine',
  'omen',
  'treasure',
  'beast',
  'stranger',
  'bargain',
  'lore',
  'ruin',
] as const;
export const EventTypeSchema = z.enum(EVENT_TYPES);
export type EventType = z.infer<typeof EventTypeSchema>;

export const EventTemplateSchema = z.object({
  id: z.string(),
  title: z.string(),
  flavor: z.string(),
  minChapter: z.number().int().positive().optional(),
  /** Last chapter this can turn up in, for events tied to a place. Unset = anywhere from `minChapter` on. */
  maxChapter: z.number().int().positive().optional(),
  eventType: EventTypeSchema.default('omen'),
  /** Only happens to a run that made this friend or enemy, in place of the event a room would have had. */
  sequelTo: z.object({ who: z.string().optional(), as: z.enum(['friend', 'foe']) }).optional(),
  choices: z.array(EventChoiceSchema).min(2).max(4),
});
export type EventTemplate = z.infer<typeof EventTemplateSchema>;
