import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { t } from '../../i18n';
import { hasPower } from '../items/worn';
import { isPlayerParalyzed } from './holdPerson';
import { appendLog } from './log';
import { heroesTurn, isSpent, recallTurn, remember, spend, worked } from './powers/memory';
import { moveMade } from './powers/moves';
import { combatResult, patchActionEconomy, type CombatActionResult } from './types';
import { attachCombatVfx } from './vfx';

/** What a foe off balance takes from every hit, next to the usual. */
export const OFF_BALANCE_MULT = 2;

/** Dead Man's Boots: after a kill, for the rest of that turn. */
export function guardIsFree(state: CombatState, character: Readonly<Character>): boolean {
  return (recallTurn(state).kills ?? 0) > 0 && heroesTurn(state) && hasPower(character, 'dead-mans-boots');
}

export function canGuard(state: CombatState, character: Readonly<Character>): boolean {
  return (
    state.status === 'active' &&
    // Swings of an attack with more to come: the action is already taken.
    (guardIsFree(state, character) || (!character.actionEconomy.actionUsed && (state.playerAttacksThisTurn ?? 0) === 0)) &&
    character.guarding !== true &&
    !isPlayerParalyzed(character)
  );
}

/**
 * Guard: the action goes into cover instead of an attack. Every blow does half
 * damage until the hero's next turn (applyDamage), and a foe that spends a
 * charged blow on the guard is off balance during that turn (monsterAttack).
 */
export function guard(ctx: { state: CombatState; character: Character }): CombatActionResult {
  const { state, character } = ctx;
  if (!canGuard(state, character)) return combatResult(state, character);
  const free = guardIsFree(state, character);
  const logged = appendLog(state, {
    id: state.log.length + 1,
    kind: 'narration',
    text: t('combat.log.guard', { name: character.name }),
  });
  let guarded = attachCombatVfx(free ? worked(logged, 'dead-mans-boots') : logged, 'shield', 'player');
  if (hasPower(character, 'the-patient-man')) guarded = remember(guarded, { afterGuard: true });
  if (hasPower(character, 'ironheart-brooch') && !isSpent(guarded, 'ironheart-brooch')) {
    guarded = remember(spend(worked(guarded, 'ironheart-brooch'), 'ironheart-brooch'), { fullGuard: true });
  }
  return moveMade(
    ctx,
    combatResult(guarded, { ...(free ? character : patchActionEconomy(character, { actionUsed: true })), guarding: true }),
    'guard',
  );
}
