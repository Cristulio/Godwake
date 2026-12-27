import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { t } from '../../i18n';
import { isPlayerParalyzed } from './holdPerson';
import { appendLog } from './log';
import { combatResult, patchActionEconomy, type CombatActionResult } from './types';
import { attachCombatVfx } from './vfx';

/** What a foe off balance takes from every hit, next to the usual. */
export const OFF_BALANCE_MULT = 2;

export function canGuard(state: CombatState, character: Readonly<Character>): boolean {
  return (
    state.status === 'active' &&
    !character.actionEconomy.actionUsed &&
    // Swings of an attack with more to come: the action is already taken.
    (state.playerAttacksThisTurn ?? 0) === 0 &&
    character.guarding !== true &&
    !isPlayerParalyzed(character)
  );
}

/**
 * Guard: the action goes into cover instead of an attack. Every blow does half
 * damage until the hero's next turn (applyDamage), and a foe that spends a
 * charged blow on the guard is off balance during that turn (monsterAttack).
 */
export function guard({
  state,
  character,
}: {
  state: CombatState;
  character: Character;
}): CombatActionResult {
  if (!canGuard(state, character)) return combatResult(state, character);
  const logged = appendLog(state, {
    id: state.log.length + 1,
    kind: 'narration',
    text: t('combat.log.guard', { name: character.name }),
  });
  return combatResult(
    attachCombatVfx(logged, 'shield', 'player'),
    { ...patchActionEconomy(character, { actionUsed: true }), guarding: true },
  );
}
