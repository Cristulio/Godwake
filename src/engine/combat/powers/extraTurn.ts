import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import type { Power } from '../../items/worn';
import { combatResult, patchResources, type CombatActionResult } from '../types';
import { attachCombatVfx } from '../vfx';
import { nameOf, recall, remember, tell, worked } from './memory';

/** Another turn after this one, or two in a row next time. One a round at most, whatever is worn. */
export function grantTurn(state: CombatState, character: Character, power: Power): CombatActionResult {
  const comesThisRound = state.turnOrder.indexOf('player') >= state.currentTurnIndex;
  const round = comesThisRound ? state.round : state.round + 1;
  if (state.status !== 'active' || character.hp.current <= 0 || recall(state).extraTurn?.round === round) return combatResult(state, character);
  const next = remember(attachCombatVfx(worked(state, power), 'action-surge', 'player'), { extraTurn: { round, waiting: true } });
  return combatResult(
    tell(next, t('combat.log.secondBreath', { item: nameOf(power), name: character.name })),
    patchResources(character, { extraTurnsRemaining: (character.resources.extraTurnsRemaining ?? 0) + 1 }),
  );
}
