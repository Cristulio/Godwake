import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import type { ConditionName } from '../../../types/conditions';
import { hasPower, type Power } from '../../items/worn';
import { applyDamage } from '../attack/damage';
import { strikeOnce, type AttackContext } from '../attack/playerAttack';
import { combatResult, type CombatActionResult } from '../types';
import { foeOf, isSpent, nameOf, patchFoe, recall, remember, spend, tell, withId, worked } from './memory';
import { mostFromOneHit } from './toll';

/** Fencer's Coat: whether this is the first attack of the round, which misses whatever its die says. */
export const isFirstAttack = (state: CombatState, character: Readonly<Character>): boolean =>
  hasPower(character, 'fencers-coat') && recall(state).fencedRound !== state.round;

export const firstAttackMissed = (state: CombatState): CombatState =>
  tell(remember(worked(state, 'fencers-coat'), { fencedRound: state.round }), t('combat.log.firstAttackMisses', { item: nameOf('fencers-coat') }));

/** What the hero wears for himself, once his own resistance has had its say. */
export function soften(state: CombatState, character: Readonly<Character>, amount: number, isHit: boolean): { state: CombatState; amount: number; by: Power[] } {
  if (isHit && amount > 0 && hasPower(character, 'bulwark-sigil') && !isSpent(state, 'bulwark-sigil')) {
    return { state: spend(worked(state, 'bulwark-sigil'), 'bulwark-sigil'), amount: 0, by: ['bulwark-sigil'] };
  }
  const most = mostFromOneHit(character);
  return amount > most ? { state: worked(state, 'wardstone-of-the-unbroken'), amount: most, by: ['wardstone-of-the-unbroken'] } : { state, amount, by: [] };
}

/** Old Grudge: it was this enemy. */
export const holdGrudge = (state: CombatState, character: Readonly<Character>, attackerId: string, damage: number): CombatState =>
  damage > 0 && hasPower(character, 'old-grudge') ? remember(state, { grudge: attackerId }) : state;

/** An enemy's attack has hit. Briar Coat: on a raised guard it takes the same. */
export function afterBeingHit(state: CombatState, character: Character, attackerId: string, damage: number): CombatActionResult {
  const foe = foeOf(state, attackerId);
  if (!character.guarding || damage <= 0 || character.hp.current <= 0 || !foe || foe.hp.current <= 0 || !hasPower(character, 'briar-coat')) {
    return combatResult(state, character);
  }
  const pricked = applyDamage(worked(state, 'briar-coat'), attackerId, damage, character, { settled: true });
  return combatResult(tell(pricked.state, t('combat.log.alsoHits', { item: nameOf('briar-coat'), target: foe.displayName, dmg: pricked.landed }), 'damage'), pricked.character);
}

/** An enemy's attack has missed. Low Door leaves it open next turn, and Open Door strikes it at once. */
export function afterBeingMissed(ctx: AttackContext, attackerId: string): CombatActionResult {
  const { state, character } = ctx, foe = foeOf(state, attackerId);
  if (!foe || foe.hp.current <= 0 || character.hp.current <= 0) return combatResult(state, character);
  if (character.guarding && hasPower(character, 'low-door')) {
    return combatResult(
      tell(remember(worked(state, 'low-door'), { open: withId(recall(state).open, attackerId) }), t('combat.log.leftOpen', { item: nameOf('low-door'), target: foe.displayName })),
      character,
    );
  }
  if (!hasPower(character, 'open-door')) return combatResult(state, character);
  const struck = strikeOnce({ ...ctx, state: tell(worked(state, 'open-door'), t('combat.log.answersMiss', { item: nameOf('open-door'), target: foe.displayName })) }, attackerId, { sure: true });
  // The blow the screens are waiting to show is still the enemy's.
  return combatResult({ ...struck.state, lastAttack: state.lastAttack }, struck.character);
}

const CATCHING: readonly ConditionName[] = ['poisoned', 'blinded', 'frightened'];

/** Plague Mask: what an enemy does to the hero happens to it as well, for as long. */
export function catchToo(state: CombatState, character: Readonly<Character>, attackerId: string, name: ConditionName, rounds: number): CombatState {
  const foe = foeOf(state, attackerId);
  if (!foe || !CATCHING.includes(name) || !hasPower(character, 'plague-mask')) return state;
  const conditions = [...foe.conditions.filter((c) => c.name !== name), { name, duration: { kind: 'rounds' as const, value: rounds } }];
  return tell(worked(patchFoe(state, attackerId, { conditions }), 'plague-mask'), t(`combat.log.catches.${name}`, { item: nameOf('plague-mask'), target: foe.displayName }));
}
