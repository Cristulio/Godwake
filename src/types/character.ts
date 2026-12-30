import type { AbilityScores } from './abilities';
import type { ActiveCondition } from './conditions';
import type { SkillName } from './skills';
import type { ItemRef, AffixModifiers } from '../schemas/item';
import type { ClassId, RaceId } from '../schemas/ids';

/** Action economy state during a combat turn. */
export interface ActionEconomy {
  actionUsed: boolean;
  bonusActionUsed: boolean;
  reactionUsed: boolean;
}

export interface HitPoints {
  current: number;
  max: number;
  temp: number;
}

export interface HitDice {
  current: number;
  max: number;
  die: 6 | 8 | 10 | 12;
}

/**
 * What's equipped on the body right now (refs into inventory). The three combat
 * slots (main hand / off hand / body) are always present; Wave 2 adds accessory
 * slots — helm, amulet, two rings, belt, boots — that carry rolled affixes.
 * The accessory slots are optional so legacy saves rehydrate without migration
 * (an absent slot reads the same as an empty one).
 */
export interface EquipmentSlots {
  mainHand: ItemRef | null;
  offHand: ItemRef | null;
  armor: ItemRef | null;
  helm?: ItemRef | null;
  amulet?: ItemRef | null;
  ring1?: ItemRef | null;
  ring2?: ItemRef | null;
  belt?: ItemRef | null;
  boots?: ItemRef | null;
}

/** A castable spell-slot tier. Cantrips (level 0) cost no slot. */
export type SpellSlotLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/**
 * The Bard's battle songs — the always-playing auras that pulse each round.
 * Spite and Steel open at L1; the Dirge and the Reel join the book on the
 * level curve (gated by their class-feature mechanics).
 */
export type BardSongId =
  | 'song-of-spite'
  | 'song-of-steel'
  | 'leaden-dirge'
  | 'quickstep-reel';

/** Wizard spell slots by level. Missing entries treated as 0. */
export interface SpellSlots {
  1?: number;
  2?: number;
  3?: number;
  4?: number;
  5?: number;
  6?: number;
  7?: number;
  8?: number;
  9?: number;
}

/** Per-class run-state resources (Second Wind charges, Action Surge uses, rage, etc.). */
export interface ClassResources {
  /** Fighter: Second Wind (1 use per short rest). */
  secondWindAvailable?: boolean;
  /**
   * Fighter: extra Second Wind charges granted by the Wellspring Vigil
   * Grove upgrade. Initialized at delve start; consumed BEFORE the boolean
   * `secondWindAvailable` flips so rest-refreshes still get the L1 charge.
   * Not refreshed by short/long rest — these are per-delve charges.
   */
  secondWindBonusRemaining?: number;
  /** Fighter: Action Surge (1 use at lv2, 2 at lv17). */
  actionSurgeRemaining?: number;
  /**
   * Martial resource pool (Fighter Resolve / Barbarian Fury / Ranger Focus).
   * The shared per-fight currency these three classes spend on their OFFENSE /
   * DEFENSE / DISRUPT abilities. Refreshes to {@link MARTIAL_POOL_MAX} at the
   * start of every encounter (createCombat); at most one point's-worth is spent
   * per turn (see `martialSpentThisTurn`).
   */
  martialPointsRemaining?: number;
  /** Rogue: Sneak Attack already fired this turn (true once spent, reset on turn change). */
  sneakAttackUsedThisTurn?: boolean;
  /** Rogue: Cunning Action uses left this combat. 1 base, 2 for Thief subclass. Refreshes on encounter start + short/long rest. */
  cunningActionUsesRemaining?: number;
  /** Wizard: current spell slots remaining by level. Refreshes on long rest. */
  spellSlots?: SpellSlots;
  /** Wizard: spell ids the wizard has prepared/known and can cast. Cantrips included; cantrips don't consume a slot. */
  knownSpells?: string[];
  /** Wizard: Mage Armor active this combat (+4 AC). Clears at combat end. */
  mageArmorActive?: boolean;
  /** Wizard: Shield reaction-buff active for the next monster turn (+5 AC). Cleared at start of player's next turn. */
  shieldActive?: boolean;
  /**
   * Wizard: whether Shield auto-fires as a reaction when it would flip a hit to
   * a miss. Default ON (undefined = true). Player can toggle off in the HUD to
   * preserve slots — the toggle persists in character resources across combats.
   */
  shieldAutoFire?: boolean;
  /** Wizard: Misty Step bonus-action displacement active (+2 AC). Cleared at start of player's next turn. */
  mistyStepActive?: boolean;
  /** Wizard: Blur rounds left. While > 0, attackers roll against the player at disadvantage. Decrements at the start of each player turn; reset at combat start. */
  blurRoundsRemaining?: number;
  /** Wizard: Mirror Image duplicates left. Each absorbs one blow that would otherwise hit the player; cleared at combat start. */
  mirrorImages?: number;
  /**
   * Wizard: rounds the Apotheosis transformation holds (9th-level capstone).
   * While > 0 the caster is ascendant — every attack (weapon and spell) bites
   * for {@link APOTHEOSIS_BONUS_DAMAGE} more and AC rises by 2. Decrements at
   * the start of each player turn; reset to 0 at combat start.
   */
  ascendantRoundsRemaining?: number;
  /**
   * Wizard: free player turns banked by Time Stop (9th-level). While > 0 the
   * world is frozen — when the player's turn would end, the turn returns to the
   * player and this decrements instead of advancing to any enemy. No buff
   * durations tick on these free turns. Reset to 0 at combat start.
   */
  extraTurnsRemaining?: number;
  /**
   * Wizard: rounds the Shape Change (dragon) form holds (9th-level). While > 0
   * the caster is a dragon — it makes {@link DRAGON_CLAW_ATTACKS} claw strikes
   * per Attack action with the dragon-claws natural weapon (+3/+3). Decrements
   * at the start of each player turn; reverts (temp HP persists) when it hits 0.
   * Reset to 0 at combat start.
   */
  dragonFormRoundsRemaining?: number;
  /**
   * Druid: rounds the Avatar of the Wilds (Great Bear) form holds (9th-level
   * capstone). While > 0 the druid is a primal bear — it makes
   * {@link BEAR_CLAW_ATTACKS} claw strikes per Attack with the worldbear-claws
   * natural weapon (+3/+3) and wears thick hide (+AC). Decrements at the start of
   * each player turn; reverts (temp HP persists) when it hits 0. Reset to 0 at
   * combat start. Distinct from the shared `ascendantRoundsRemaining` buff.
   */
  bearFormRoundsRemaining?: number;
  /**
   * Barbarian: rounds the current Rage holds. While > 0 the barbarian is
   * raging (physical-damage resistance + bonus melee damage). Decrements at the
   * start of each player turn; reset to 0 at combat start.
   */
  rageRoundsRemaining?: number;
  /**
   * Barbarian: Rage charges left to spend before a rest. Entering a Rage costs
   * one (L20 capstone rages free — see `rageChargesMax`/`isRageUnlimited`). The
   * pool is rationed across the delve: it does NOT refill per fight (createCombat
   * leaves it alone), only at a short/long rest. Seeded full at L1 by
   * `classStartingResources`. Optional so legacy saves rehydrate without
   * migration; an absent value reads as 0 until the first rest tops it up.
   */
  rageChargesRemaining?: number;
  /**
   * Druid: rounds the current Wild Shape holds. While > 0 the druid wears a
   * beast form — it fights with a natural claw/bite profile and carries the
   * beast's vitality as temp HP. Decrements at the start of each player turn;
   * reverts when it hits 0 or the beast vitality (temp HP) is spent. Reset to 0
   * at combat start.
   */
  wildShapeRoundsRemaining?: number;
  /**
   * Druid: Wild Shape uses left this combat. 1 base, 2 for Circle of the Moon.
   * Refreshes at the start of every encounter (createCombat), like the Fighter's
   * Second Wind and the Rogue's Cunning Action.
   */
  wildShapeUsesRemaining?: number;
  /**
   * Druid (Regrowth): player turns of healing left, and the HP knit at the
   * start of each. The cast heals once immediately, then ticks for
   * {@link regrowthTurnsRemaining} more player-turn-starts (turn.ts). The
   * Druid's only sustain. Both reset to 0 at combat start (createCombat).
   */
  regrowthTurnsRemaining?: number;
  regrowthHealPerTurn?: number;
  /**
   * Potion of Vitality (regen draught): player turns of healing left, and the HP
   * knit at the start of each. The drink heals once immediately (the potion's
   * `healDice`), then ticks for {@link vitalityRegenTurnsRemaining} more
   * player-turn-starts (turn.ts) for {@link vitalityRegenHealPerTurn} each. Runs
   * independently of the Druid's Regrowth and the Mending affix — all three can
   * be live at once. Suppressed (but not consumed) while raging, like Mending.
   * Both reset to 0 at combat start (createCombat), for every class.
   */
  vitalityRegenTurnsRemaining?: number;
  vitalityRegenHealPerTurn?: number;
  /**
   * Druid (Spirit Beast): player turns the summoned companion keeps mauling,
   * and the damage it deals to a live foe at the start of each. The cast strikes
   * once immediately, then ticks for {@link spiritBeastTurnsRemaining} more
   * player-turn-starts (turn.ts). A persistent-effect companion — no ally
   * combatant entity. Both reset to 0 at combat start (createCombat).
   */
  spiritBeastTurnsRemaining?: number;
  spiritBeastDamagePerTurn?: number;
  /**
   * Monk: Ki points left. The whole monk economy — Flurry of Blows, Patient
   * Defense, and Stunning Strike each spend from this pool. Refreshes to its max
   * (monkKiMax — the monk's level, +2 at the L20 capstone) at the start of every
   * encounter (createCombat), like the Fighter's Second Wind.
   */
  kiPointsRemaining?: number;
  /**
   * Bard: Bardic Inspiration dice left. The pool the Bard spends on its OWN rolls
   * — banked onto the next attack roll (core/Lore) or weapon damage (Valor
   * Combat Inspiration), and consumed defensively by Lore's Cutting Words
   * reaction. Refreshes to its max (bardInspirationMax — CHA mod, deeper at the
   * college L10 + capstone) at the start of every encounter (createCombat), like
   * the Monk's Ki. The die SIZE scales with level (bardInspirationDieSize).
   */
  inspirationDiceRemaining?: number;
  /**
   * Paladin: HP points left in the Lay on Hands pool. The renewable self-heal
   * well the Paladin pours into its own wounds (a bonus-action chunk per spend).
   * Refreshes to its max (layOnHandsMax — scales with level + CHA, deeper at the
   * L20 capstone) at the start of every encounter (createCombat), like the
   * Fighter's Second Wind and the Monk's Ki.
   */
  layOnHandsRemaining?: number;
}

/**
 * A character in the game world. Identity (race/class/abilities) is the "soul" —
 * stable across reincarnations. Body (HP, conditions, inventory) is per-life.
 */
export interface Character {
  id: string;
  name: string;

  // Identity (the "soul" — stable through reincarnations)
  raceId: RaceId;
  classId: ClassId;
  subclassId: string | null;
  /** Standard array values assigned at character creation. Never changes. */
  baseAbilityScores: AbilityScores;
  /**
   * Additive ability-score gains from in-run ASIs (level-up picks). Run-scoped:
   * cleared by startDelve and reincarnateSoul so they never compound across
   * lives. effectiveAbilityScores folds these on top of baseAbilityScores so all
   * downstream reads (attack, AC, saves, HP) pick them up within the run.
   * Optional so old saves rehydrate without migration.
   */
  runAsiGains?: Partial<AbilityScores>;

  // Progression — run-scoped. Resets to 1/0 in gameStore.startDelve;
  // wiped back to 1/0 in finishDelve. Persists through combat ticks but
  // not between delves.
  level: number;
  xp: number;

  // Skills picked at character creation
  skillProficiencies: SkillName[];
  expertSkills: SkillName[];

  // Body (per-incarnation)
  hp: HitPoints;
  hitDice: HitDice;
  conditions: ActiveCondition[];

  // Gear
  inventory: ItemRef[];
  equipped: EquipmentSlots;
  /** The relics with powers worn in this run, by id: one of each kind (content/relicPowers). */
  powerRelics?: string[];

  // Resources (per-class)
  resources: ClassResources;

  // Combat ephemera (cleared at end of combat)
  actionEconomy: ActionEconomy;

  // Run-state additions
  quirks: string[];
  blessings: string[];
  /**
   * Camp Boon ids active for the current delve. Each Camp room offers a
   * Hades-style "Mirror of Night" pick of 3 small permanent buffs scoped to
   * the run. Mirrored from `delve.campBoons` for fast derived reads; cleared
   * on delve end alongside blessings.
   */
  campBoons?: string[];
  /**
   * Per-delve mutable budgets (Tyche's Eye reroll counter, etc.). Optional so
   * legacy saves rehydrate without migration; treat undefined fields as 0.
   * Initialized in startDelve, mutated in combat, dropped at delve end.
   */
  delveBudgets?: {
    quirkRerollMissesRemaining?: number;
    /**
     * Stabilise charges already spent this delve. Available charges =
     * 1 (free) + extraStabiliseCharges (from blessings) - stabilisesUsed.
     * Recomputed on every applyDamage call so mid-delve Atlas pickups count.
     */
    stabilisesUsed?: number;
    /** The Ring of the Restless Lich already brought the hero back in this run. */
    cameBack?: boolean;
    /** Chapters whose one skipped room is spent (Cloak of the Nightwind). */
    skippedIn?: number[];
    /** A merchant was robbed in this run (Serpent-Fang Ring). */
    robbed?: boolean;
  };

  // Currencies. goldInPocket is RUN-SCOPED (resets at delve start/end);
  // renown is the only currency that survives the wheel.
  goldInPocket: number;
  renown: number;

  /**
   * Permanent stat bonuses baked in from Druid Grove upgrades. Optional so
   * legacy saves rehydrate without migration; treat any undefined key as 0.
   * Consolidated from 11 top-level `permanentXxxBonus` fields in the v3
   * save migration.
   */
  permanentBonuses?: {
    ac?: number;
    attack?: number;
    damage?: number;
    /** Crit-range widening (Killer's Eye): default 20-only becomes (20-N)-20. */
    critRange?: number;
    hp?: number;
    spellAttack?: number;
    spellDc?: number;
    spellDamage?: number;
    /** Rogue Shadowstep: +N extra Cunning Action uses per combat. */
    cunningAction?: number;
    /** Rogue Knife in the Dark: +N bonus Sneak Attack dice. */
    sneakAttackDice?: number;
    /** Monk Brimming Well: +N max Ki points per combat (folded into monkKiMax). */
    kiPoints?: number;
    /** Druid Primal Reservoir: +N Wild Shape uses per combat (folded into wildShapeUsesMax). */
    wildShapeUses?: number;
    /** Martial Grove node (Fighter/Barbarian/Ranger): +N to the Resolve/Fury/Focus pool ceiling (folded into martialPoolMax). */
    martialPool?: number;
    /** Bard Grove node: +N to the Bardic Inspiration pool (folded into bardInspirationMax). */
    inspirationDice?: number;
    /** Paladin Grove node: +N HP to the Lay on Hands well (folded into layOnHandsMax). */
    layOnHands?: number;
    /** Caster Wellspring of Mysteries / Deep Roots: +N extra 1st-level spell slot (folded into wizardSpellSlots + delve-start seed). */
    bonusSpellSlotsL1?: number;
    /** Coin in the Pocket: seed gold at delve start. Read by delveStore.startDelve. */
    startingGold?: number;
    /** Coin in the Pocket: gold credited each time a chapter boss falls. Read by creditChapterClearGold (stacks with Quartermaster's Stipend's `chapterClearGoldBonus`). */
    chapterClearGold?: number;
  };
  /**
   * Effect payloads of the player's EQUIPPED legendary relics (hub-managed,
   * cross-delve persistent boons). Pure effects — no AC, no weapon damage. Baked
   * on by `applyRelicLoadout` and carried across the wheel; folded into the affix
   * pipeline by `characterAffixMods`. Optional; undefined = no relics equipped.
   */
  legendaryEffects?: AffixModifiers[];
  /** Grove upgrade: +N damage on the first attack of each combat. */
  permanentFirstAttackDamage?: number;
  /** Grove upgrade: +N damage against wounded targets (HP at half or less). */
  permanentWoundedTargetDamage?: number;
  /** Grove upgrade: +N damage on critical hits (added after dice doubling). */
  permanentCritDamageBonus?: number;
  /** Grove upgrade: extra fraction of renown per bane-quirk on top of soul-mark. */
  permanentRenownBonusPerBane?: number;
  /** Grove upgrade: unlocks the on-reincarnation quirk picker. */
  wheelturnerUnlocked?: boolean;
  /**
   * Grove upgrade: extra stabilise charges per delve (Hardier Soul). Stacks
   * with Atlas's Patience (blessing). Reset at delve start.
   */
  delveStabiliseBonus?: number;
  /**
   * Grove upgrade: extra blessing options offered at each shrine room.
   * Set at delve start, read by ShrineRoom.
   */
  shrineOptionBonus?: number;
  /**
   * Grove upgrade: gold awarded each time the player enters a shrine room.
   * Set at delve start, paid out by ShrineRoom on mount.
   */
  shrineTitheGold?: number;
  /**
   * Grove upgrade: gold awarded each time a chapter boss falls (Quartermaster's
   * Stipend). Set at delve start, paid out by the boss-clear branch in
   * DelveScreen.
   */
  chapterClearGoldBonus?: number;
  /**
   * Per-delve attack bonus granted by camp choices (Sharpen the Blade adds
   * +1). Stacks with `permanentBonuses.attack`. Cleared in `finishDelve`.
   */
  delveAttackBonus?: number;
  /**
   * Per-delve spell-attack bonus granted by the wizard-flavored camp choice
   * "Whet the Mind". Mirrors `delveAttackBonus` for spell attack rolls so
   * Sharpen-the-Blade has a class-appropriate analogue for casters. Cleared
   * in `finishDelve`.
   */
  delveSpellAttackBonus?: number;
  /**
   * One-shot advantage on the player's next attack roll. Set true by Rogue's
   * Cunning Action: Hide (and cleared when that attack resolves). Optional so
   * legacy saves rehydrate without migration.
   */
  nextAttackAdvantage?: boolean;
  /**
   * One-shot advantage on the player's next saving throw. Set by Rogue's
   * Cunning Action: Steel Yourself and as a side effect of Wizard's Misty
   * Step. Consumed by the next save roll regardless of outcome. Persists
   * across turns until used; cleared on combat start.
   */
  nextSaveAdvantage?: boolean;
  /**
   * One-shot guaranteed Sneak Attack on the player's next weapon strike. Set by
   * Rogue's Cunning Action: Feint — the next attack lands Sneak even with no
   * advantage, no wound, and no dagger, and even through a dice tilt that would
   * cancel a Hide. Consumed on the next attack roll (hit or miss). Cleared on
   * combat start.
   */
  nextAttackForceSneak?: boolean;
  /**
   * Rogue Opportunist (L12): once-per-round flag for the reaction Sneak-Attack
   * riposte fired when a foe swings at the rogue and misses. Independent of the
   * normal reaction (so Uncanny Dodge can still answer a hit the same round).
   * Reset at the start of the rogue's turn (in `endTurn`); cleared on combat start.
   */
  opportunistUsedThisRound?: boolean;
  /**
   * One-shot +N bonus added to the player's next attack roll. Reserved for
   * future buffs that need flat-to-hit; Dash no longer uses it. Consumed on
   * the actual attack roll, hit or miss. Stacks with nextAttackAdvantage.
   */
  nextAttackBonus?: number;
  /**
   * Barbarian Reckless Attack stance. Set true when the barbarian declares a
   * reckless turn: their melee attacks roll with advantage, and attacks against
   * them roll with advantage until the start of their next turn (when it is
   * cleared in `endTurn`). Cleared on combat start.
   */
  recklessActive?: boolean;
  /**
   * Martial OFFENSE stance (Fighter/Barbarian/Ranger). Set true when a martial
   * spends from the pool on a heavy/aimed strike: this turn's weapon strikes
   * land for {@link martialOffenseDamage} more (and the Barbarian's swing also
   * cleaves into a second foe). Free to declare; cleared at the start of the
   * next turn (in `endTurn`) and on combat start.
   */
  martialOffenseActive?: boolean;
  /**
   * Martial DISRUPT stance (Fighter/Barbarian/Ranger). Set true when a martial
   * spends from the pool to arm a staggering strike: the next weapon hit fells
   * the target (it loses its next turn), resolved in playerAttack. The point is
   * already spent on declaration; cleared on the connecting hit, at the start of
   * the next turn, and on combat start.
   */
  martialDisruptActive?: boolean;
  /**
   * True once a martial point has been spent this turn (OFFENSE / DEFENSE /
   * DISRUPT). Caps the pool to one spend per turn so it is paced across the
   * fight rather than dumped at once. Cleared at the start of the player's next
   * turn and on combat start.
   */
  martialSpentThisTurn?: boolean;
  /**
   * Monk Flurry of Blows. Extra unarmed strikes funded by Ki and spent after the
   * Attack action: while > 0 the monk can keep striking even with the action
   * spent (each swing decrements it in playerAttack). 2 base, 3 at L9, 4 at the
   * L20 capstone. Cleared at turn end and on combat start.
   */
  flurryStrikesRemaining?: number;
  /**
   * Monk Patient Defense stance. Set when the monk spends Ki on a flowing guard:
   * attacks against the monk roll at disadvantage until the start of its next
   * turn (read in monsterAttack), when it is cleared in `endTurn`. Cleared on
   * combat start.
   */
  patientDefenseActive?: boolean;
  /** Features this hero has or lacks whatever their class and level say. */
  mechanics?: Record<string, boolean>;
  /**
   * Guard, the move every class has: blows do half damage until the hero's next
   * turn. Set by guard(), cleared when that turn starts and on combat start.
   */
  guarding?: boolean;
  /**
   * Monk Stunning Strike stance. Set when the monk arms a staggering blow with
   * Ki: the next unarmed hit forces a CON save or the target is staggered (loses
   * its next turn) — resolved and cleared on the connecting hit in playerAttack.
   * A clean miss leaves it armed. Cleared at the start of the next turn and on
   * combat start.
   */
  stunningStrikeActive?: boolean;
  /**
   * Bard Songs currently playing (the always-on performance). Seeded at combat
   * start (createCombat keeps the carried tune or strikes up Song of Spite) and
   * re-pointed by startBardSong (bonus action + 1 inspiration die). One song at
   * a time; the Lore college's L10 Duet holds two. Persists between fights —
   * the bard is never not performing — and is ignored for non-bards.
   */
  activeSongIds?: BardSongId[];
  /** Songs that were changed and still play for a while (Encore), with the turns they have left. */
  fadingSongs?: { songId: BardSongId; turns: number }[];
  /**
   * Paladin Divine Smite stance. Set true when the Paladin arms a smite (a free
   * declaration): the next weapon hit that connects spends the cheapest spell
   * slot for radiant damage (resolved + cleared in playerAttack). A banked smite
   * persists until it lands; cleared on combat start.
   */
  smiteArmed?: boolean;
  /**
   * One-shot extra attack this turn, funded by Rogue's Cunning Action: Quick
   * Strike. When set, the player can swing again even after the Action is spent.
   * The Sneak Attack once-per-turn gate (`sneakAttackUsedThisTurn`) still
   * applies, so the bonus swing carries Sneak only if the main strike hasn't
   * already spent it. Cleared on use or at turn end.
   */
  bonusAttackAvailable?: boolean;
  /**
   * One-shot damage reduction applied to the next incoming hit on the player.
   * Set by the martial DEFENSE spend (Fighter/Barbarian/Ranger — braces against
   * a telegraphed blow). Read and cleared inside applyDamage. Subtracts from raw
   * damage before temp HP absorbs the rest; can reduce a hit to 0 but not below.
   */
  incomingDamageReduction?: number;
  /**
   * Per-combat poison immunity. Set true when the player drinks Antitoxin;
   * cleared in combat resolution (player-victory or player-defeat). Stacks
   * with the Iron Stomach quirk's permanent immunity — either is enough.
   */
  poisonImmuneEncounter?: boolean;
  /** Sealed Wards twist: no blessing counts for the rest of THIS combat. */
  blessingsSealed?: boolean;
  /**
   * Flat incoming-damage reduction for the rest of THIS combat — Elixir of
   * Iron. Read in applyDamage beside the paladin aura / Song of Steel shaves
   * (it stacks with both); cleared in combat resolution and at combat start,
   * mirroring `poisonImmuneEncounter`. Unlike `incomingDamageReduction` (the
   * one-shot martial brace) it persists hit after hit until the room is done.
   */
  damageReductionEncounter?: number;
  /**
   * Flat bonus to weapon attack rolls / weapon damage for the rest of THIS
   * combat — Oil of Sharpness on the wielded weapon. Read in playerAttack;
   * cleared in combat resolution and at combat start.
   */
  attackBonusEncounter?: number;
  damageBonusEncounter?: number;
  /**
   * Tactical edge readied against a chapter boss this delve, keyed by boss
   * monster def id. `weak-spot` is the free minor opener advantage; `battle-plan`
   * is the paid gird + brace. Set by the pre-boss intel room, consumed at the
   * boss fight in `createCombat`. Cleared at delve end.
   */
  bossIntel?: Record<string, 'weak-spot' | 'battle-plan'>;
  /**
   * Bosses the player chose to walk past without intel. Each entry grants a
   * +10% gold bonus on that specific boss's drop ("the gods reward the bold").
   * Cleared at delve end.
   */
  boldApproachBosses?: string[];
}
