import type { CombatState } from '../../../types/combat';
import type { Character } from '../../../types/character';
import { hasPower, wearsPowers } from '../../items/worn';
import { t } from '../../../i18n';
import { announce } from '../attack/monsterIntent';
import { patchActionEconomy, type CombatActionResult } from '../types';
import { grantTurn } from './extraTurn';
import { isSpent, recall, recallTurn, remember, rememberTurn, spend, tell, withId, worked } from './memory';

const MOVES_FOR_A_TURN = 4;

/**
 * Every move of the hero ends here, with its id and the fight as it was before.
 * A move the engine refused comes back as it went in.
 */
export function moveMade<R extends CombatActionResult>(before: { state: CombatState; character: Character }, after: R, move: string): R {
  if (after.state === before.state && after.character === before.character) return after;
  let { state, character } = after;
  // The first power of a hero who had none is a potion of strength or stone.
  if (!wearsPowers(before.character)) return wearsPowers(character) && state.status === 'active' ? { ...after, state: announce(state, character) } : after;

  if (recallTurn(state).secondAction && state.status === 'active' && !before.character.actionEconomy.actionUsed && character.actionEconomy.actionUsed) {
    state = tell(worked(rememberTurn({ ...state, playerAttacksThisTurn: 0 }, { secondAction: false }), 'waiting-shoes'), t('combat.log.secondAction', { name: character.name }));
    character = patchActionEconomy(character, { actionUsed: false });
  }
  if (hasPower(character, 'hunters-eye') && !recall(state).preySettled) state = remember(state, { preySettled: true });
  if (hasPower(character, 'jacks-cap') && !isSpent(state, 'jacks-cap')) {
    const moves = withId(recall(state).moves, move);
    state = remember(state, { moves });
    const given = moves.length >= MOVES_FOR_A_TURN ? grantTurn(state, character, 'jacks-cap') : { state, character };
    if (given.state !== state) ({ state, character } = { ...given, state: spend(given.state, 'jacks-cap') });
  }
  return { ...after, state: state.status === 'active' ? announce(state, character) : state, character };
}
