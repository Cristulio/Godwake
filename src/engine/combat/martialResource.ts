import type { Character } from '../../types/character';
import type { CombatState, CombatLogEntry } from '../../types/combat';
import type { ClassId } from '../../schemas/ids';
import { characterHasMechanic } from '../character/derived';
import { hasShieldEquipped } from '../character/equip';
import {
  combatResult,
  patchResources,
  type CombatActionResult,
} from './types';
import { hasPower } from '../items/worn';
import { isPlayerParalyzed } from './holdPerson';
import { moveMade } from './powers/moves';
import { canPay, pay, type Price } from './powers/pay';
import { appendLog } from './log';
import { attachCombatVfx } from './vfx';
import { t } from '../../i18n';

/**
 * The shared martial resource — the engine the Fighter, Barbarian, and Ranger
 * spend each fight to turn auto-attack turns into save-vs-spend decisions. One
 * pool, IDENTICAL rules for all three; only the flavor (pool name + ability
 * names) differs per class.
 *
 *  - A pool that REFRESHES at the start of every encounter (createCombat) AND
 *    REGENERATES one point on a cadence through the fight (regenMartialPoolForRound,
 *    ticked in endTurn), capped at the class max — so a lever stays live across the
 *    WHOLE fight, not just the opening rounds (the pool used to empty by round 3
 *    while the average fight runs ~4, so the tail reverted to auto-attack).
 *  - Three spends — OFFENSE (a heavy/aimed strike), DEFENSE (a guard that blunts
 *    the next incoming hit, costs 1), DISRUPT (a stagger that costs a telegraphing
 *    foe its next turn). DISRUPT costs 2 for ALL three classes — denying a whole
 *    turn is the pool's strongest effect, and at 2 points (against a shallow pool,
 *    slow regen, and one spend/turn) a stun lands every OTHER turn at best, never
 *    every turn: no stunlock. So the Barbarian pays 2 / 1 / 2 and the Fighter
 *    2 / 1 / 2; the Ranger's Focus is 1 / 1 / 2 — Aimed Shot is a cheap 1-point
 *    poke (half the spike) while Crippling Shot pays the full 2 (see
 *    {@link martialOffenseCost} / {@link martialDisruptCost}).
 *  - At most ONE spend per turn (`martialSpentThisTurn`), so the pool is paced
 *    across the fight's key turns rather than dumped on turn one. Cap + one-per-
 *    turn + slow regen keep it save-vs-spend (bank one or two, pick the moment),
 *    never spam.
 *  - Spending is pure upside — the only cost is a point. No accuracy/defense
 *    tax.
 *
 * The Fighter leans HARDEST on this pool — it has no Rage / Hunter's-Mark damage
 * multiplier to fall back on between spends, so the pool is its whole turn-to-turn
 * lever. All three share one depth and the same slow top-up cadence, so it stays a
 * scarce, save-it resource rather than one that refills as fast as it is spent.
 */

export const MARTIAL_POOL_MAX = 3;
/** DEFENSE costs the same single point for all three martial classes. OFFENSE
 *  and DISRUPT vary by class — see {@link martialOffenseCost} /
 *  {@link martialDisruptCost}. */
export const MARTIAL_DEFENSE_COST = 1;
/** Turns a foe felled by a DISRUPT strike loses (one whole turn). */
export const MARTIAL_DISRUPT_STAGGER_TURNS = 1;
/**
 * Rounds between mid-fight regen ticks — every OTHER round for ALL three pools.
 * The pool refreshes full at the start of each fight (createCombat); this paces
 * the mid-fight top-up so Resolve / Fury / Focus stays a scarce, save-it resource
 * rather than one that refills as fast as it is spent.
 */
export const MARTIAL_REGEN_INTERVAL = 2;

const MARTIAL_CLASSES: ReadonlySet<ClassId> = new Set(['fighter', 'barbarian', 'ranger']);

/** True for the three classes that wield the martial resource pool. */
export function isMartialClass(character: Readonly<Character>): boolean {
  return MARTIAL_CLASSES.has(character.classId);
}

/**
 * The class's pool ceiling — both the per-fight refresh target and the regen cap.
 * All three martial classes share the baseline ({@link MARTIAL_POOL_MAX}); a Battle
 * Master's Tactical Reserve (L10) deepens it by one. Zero for non-martial classes.
 */
export function martialPoolMax(character: Readonly<Character>): number {
  if (!isMartialClass(character)) return 0;
  // Battle Master Tactical Reserve (L10): one deeper point of Resolve. The
  // Grove's martial node (permanentBonuses.martialPool) deepens the well further.
  const grove = character.permanentBonuses?.martialPool ?? 0;
  return (
    MARTIAL_POOL_MAX +
    (characterHasMechanic(character as Character, 'tactical-reserve') ? 1 : 0) +
    grove
  );
}

/**
 * Mid-fight pool regen. Called at the start of each of the hero's turns (endTurn).
 * Adds one point on a regen-tick round, capped at the class max. The pool already
 * refreshes full on round 1 (createCombat), so ticks begin on rounds 3,5,7,… for
 * every martial class ({@link MARTIAL_REGEN_INTERVAL}). Returns the SAME reference
 * when nothing changes, so callers can cheaply detect a real top-up.
 */
export function regenMartialPoolForRound(
  character: Readonly<Character>,
  round: number,
): Character {
  const self = character as Character;
  if (!isMartialClass(character)) return self;
  // Normal cadence regenerates on rounds 3,5,7,… Battle Master Tactical Reserve
  // (L10) also tops up on round 2, so the early fight refills every round before
  // settling back to the every-other pace.
  const tacticalEarly =
    characterHasMechanic(self, 'tactical-reserve') && round === 2;
  if (!tacticalEarly && (round <= 1 || (round - 1) % MARTIAL_REGEN_INTERVAL !== 0)) return self;
  const max = martialPoolMax(character);
  const current = martialPointsLeft(character);
  if (current >= max) return self;
  return patchResources(self, { martialPointsRemaining: current + 1 });
}

export interface MartialFlavor {
  /** The pool's in-world name. */
  pool: string;
  offense: string;
  defense: string;
  disrupt: string;
}

const FLAVOR_CLASSES: ReadonlySet<ClassId> = new Set(['fighter', 'barbarian', 'ranger']);

/** The class's martial flavor strings, or null for a non-martial class. Resolved
 *  through t() each call so a language switch re-localizes the pool + ability
 *  names live (ActionBar/HUD read these as button + pip labels). */
export function martialFlavor(character: Readonly<Character>): MartialFlavor | null {
  const cls = character.classId;
  if (!FLAVOR_CLASSES.has(cls)) return null;
  // The Fighter's disrupt is named for the gear that drives it: a Shield Bash
  // with a shield up, a Pommel Strike when both hands hold steel (dual wield) or
  // a two-hander. Same staggering effect — it never gated on a shield, only the
  // name did. Barbarian (Knockdown) / Ranger (Crippling Shot) read gear-neutral.
  // The Blade Dancer ranger fights melee, so its Focus spends read as blade-work
  // (Rending Strike / Hamstring) rather than the bow-flavored Aimed Shot /
  // Crippling Shot — same Focus mechanics, only the names change (the dual-wielder
  // mechanic uniquely tags the conclave; Set Stance reads fine for melee).
  const isBladeDancer = cls === 'ranger' && characterHasMechanic(character as Character, 'dual-wielder');
  const disrupt =
    cls === 'fighter' && !hasShieldEquipped(character)
      ? t('combat.martial.fighter.disruptNoShield')
      : isBladeDancer
        ? t('combat.martial.ranger.disruptBlade')
        : t(`combat.martial.${cls}.disrupt`);
  return {
    pool: t(`combat.martial.${cls}.pool`),
    offense: isBladeDancer
      ? t('combat.martial.ranger.offenseBlade')
      : t(`combat.martial.${cls}.offense`),
    defense: t(`combat.martial.${cls}.defense`),
    disrupt,
  };
}

export function martialPointsLeft(character: Readonly<Character>): number {
  return character.resources.martialPointsRemaining ?? 0;
}

/**
 * Pool cost to declare an OFFENSE strike. The Fighter and Barbarian pay 2 for
 * the heavy spike; the Ranger's Aimed Shot is a cheap 1-point poke that lands
 * for half the spike ({@link martialOffenseDamage}) — a small recurring bite,
 * not a 2-point burst.
 */
export function martialOffenseCost(character: Readonly<Character>): number {
  return character.classId === 'ranger' || hasPower(character, 'warlords-panoply-2') ? 1 : 2;
}

/**
 * Pool cost to arm a DISRUPT strike — a uniform 2 for all three martial classes
 * (Barbarian Knockdown, Fighter Shield Bash, Ranger Crippling Shot). Denying a
 * foe a whole turn is the pool's strongest effect, so it always pays the top
 * price: at 2 points against a shallow pool, slow regen, and one spend/turn, a
 * stun lands every OTHER turn at best — never every turn, so no recoverable
 * resource buys an every-turn stunlock.
 */
export function martialDisruptCost(_character: Readonly<Character>): number {
  return 2;
}

/**
 * Flat bonus damage an OFFENSE strike adds to EACH weapon strike this turn,
 * applied per strike so it rides Extra Attack.
 *
 * The Fighter's Power Attack is the reliability spend — it trades the big flat
 * spike for a small +2 bite paired with a +2 to-hit ({@link
 * martialOffenseAttackBonus}). A class that misses often wants the blow to LAND
 * surer, not just hit harder. The Barbarian (Savage Cleave) keeps the full
 * level-scaled spike at its 2-point cost. The Ranger's Aimed Shot is a cheap
 * 1-point poke ({@link martialOffenseCost}), so it lands for HALF that spike.
 */
export function martialOffenseDamage(character: Readonly<Character>): number {
  if (character.classId === 'fighter') return 2;
  const spike = 6 + Math.floor(character.level / 2);
  return character.classId === 'ranger' ? Math.floor(spike / 2) : spike;
}

/**
 * To-hit bonus the OFFENSE strike adds to every swing this turn. Only the
 * Fighter's Power Attack carries one (+2) — its whole point is reliability. The
 * Barbarian/Ranger OFFENSE keeps no accuracy axis (Savage Cleave spills a second
 * blow; Aimed Shot rides the flat spike), so they read zero.
 */
export function martialOffenseAttackBonus(character: Readonly<Character>): number {
  return character.classId === 'fighter' ? 2 : 0;
}

/** Damage a DEFENSE guard blunts off the next incoming hit. */
export function martialDefenseReduction(character: Readonly<Character>): number {
  return 4 + Math.floor(character.level / 2);
}

export interface MartialContext {
  character: Character;
  state: CombatState;
}

/** Each move goes by the name of the mechanic behind it. */
function canSpend({ state, character }: MartialContext, price: Price): boolean {
  if (!isMartialClass(character)) return false;
  if (!characterHasMechanic(character, price.move)) return false;
  if (character.martialSpentThisTurn === true) return false;
  return canPay(state, character, price);
}

/**
 * The Fighter's Power Attack / Brace also spend the turn's bonus action — a real
 * opportunity cost: heave the heavy swing OR Second Wind, not both. The
 * Barbarian (Savage Cleave / Bloodied Guard) and Ranger (Aimed Shot / Set
 * Stance) keep their spends free of the action economy — their bonus action is
 * already claimed by Rage / Hunter's Mark, so taxing it would dead-lock the kit.
 * DISRUPT (Shield Bash) stays free for everyone.
 */
function martialSpendCostsBonusAction(character: Readonly<Character>): boolean {
  return character.classId === 'fighter';
}

/**
 * OFFENSE — a heavy/aimed strike. A free stance declared before the swing:
 * spends {@link martialOffenseCost} points to add {@link martialOffenseDamage}
 * to every strike this turn (read in playerAttack). For the Barbarian the same
 * declaration also cleaves a glancing blow into a second foe.
 */
export function useMartialOffense(ctx: MartialContext): CombatActionResult {
  const { character, state } = ctx;
  if (character.martialOffenseActive === true) return combatResult(state, character);
  if (character.actionEconomy.actionUsed) return combatResult(state, character);
  const costsBonus = martialSpendCostsBonusAction(character);
  if (costsBonus && character.actionEconomy.bonusActionUsed) return combatResult(state, character);
  const price: Price = { move: 'martial-offense', purse: 'martial', cost: martialOffenseCost(character) };
  if (!canSpend(ctx, price)) {
    return combatResult(state, character);
  }
  const flavor = martialFlavor(character)!;
  const paid = pay(state, character, price);
  let next: Character = { ...paid.character, martialOffenseActive: true, martialSpentThisTurn: true };
  if (costsBonus) {
    next = { ...next, actionEconomy: { ...next.actionEconomy, bonusActionUsed: true } };
  }
  const offenseText =
    next.classId === 'fighter'
      ? t('combat.log.offenseFighter', {
          name: next.name,
          offense: flavor.offense,
          hit: martialOffenseAttackBonus(next),
          dmg: martialOffenseDamage(next),
        })
      : t('combat.log.offenseOther', {
          name: next.name,
          offense: flavor.offense,
          dmg: martialOffenseDamage(next),
        });
  const log: CombatLogEntry = {
    id: paid.state.log.length + 1,
    kind: 'narration',
    text: offenseText,
  };
  return moveMade(ctx, combatResult(attachCombatVfx(appendLog(paid.state, log), 'reckless', 'player'), next), 'martial-offense');
}

/**
 * DEFENSE — a guard set against a telegraphed blow. Free: spends {@link
 * MARTIAL_DEFENSE_COST} point to blunt the next incoming hit by {@link
 * martialDefenseReduction}. Folds onto the shared one-shot `incomingDamageReduction`
 * field (taking the larger of any pending reduction) so it never silently
 * overwrites a Rogue's Disengage.
 */
export function useMartialDefense(ctx: MartialContext): CombatActionResult {
  const { character, state } = ctx;
  if (isPlayerParalyzed(character)) return combatResult(state, character);
  const costsBonus = martialSpendCostsBonusAction(character);
  if (costsBonus && character.actionEconomy.bonusActionUsed) return combatResult(state, character);
  const price: Price = { move: 'martial-defense', purse: 'martial', cost: MARTIAL_DEFENSE_COST };
  if (!canSpend(ctx, price)) {
    return combatResult(state, character);
  }
  const flavor = martialFlavor(character)!;
  const reduction = martialDefenseReduction(character);
  const paid = pay(state, character, price);
  let next: Character = {
    ...paid.character,
    incomingDamageReduction: Math.max(character.incomingDamageReduction ?? 0, reduction),
    martialSpentThisTurn: true,
  };
  if (costsBonus) {
    next = { ...next, actionEconomy: { ...next.actionEconomy, bonusActionUsed: true } };
  }
  const log: CombatLogEntry = {
    id: paid.state.log.length + 1,
    kind: 'narration',
    text: t('combat.log.defense', { name: next.name, defense: flavor.defense, reduction }),
  };
  return moveMade(ctx, combatResult(attachCombatVfx(appendLog(paid.state, log), 'shield', 'player'), next), 'martial-defense');
}

/**
 * DISRUPT — a control strike that interrupts a foe's wind-up. Free: spends
 * {@link martialDisruptCost} point(s) to arm a staggering strike. The next weapon
 * hit fells its target — it loses its next turn (resolved in playerAttack). The
 * point is spent on declaration and the strike is a ONE-SHOT that must connect:
 * a landing hit staggers, but a clean MISS burns both the stagger and the spent
 * point — the stance does not carry to the next swing.
 */
export function useMartialDisrupt(ctx: MartialContext): CombatActionResult {
  const { character, state } = ctx;
  if (character.martialDisruptActive === true) return combatResult(state, character);
  if (character.actionEconomy.actionUsed) return combatResult(state, character);
  const price: Price = { move: 'martial-disrupt', purse: 'martial', cost: martialDisruptCost(character) };
  if (!canSpend(ctx, price)) {
    return combatResult(state, character);
  }
  const flavor = martialFlavor(character)!;
  const paid = pay(state, character, price);
  const next: Character = { ...paid.character, martialDisruptActive: true, martialSpentThisTurn: true };
  const log: CombatLogEntry = {
    id: paid.state.log.length + 1,
    kind: 'narration',
    text: t('combat.log.disrupt', { name: next.name, disrupt: flavor.disrupt }),
  };
  return moveMade(ctx, combatResult(attachCombatVfx(appendLog(paid.state, log), 'reckless', 'player'), next), 'martial-disrupt');
}
