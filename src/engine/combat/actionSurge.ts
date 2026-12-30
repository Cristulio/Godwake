import type { Character } from '../../types/character';
import type { CombatState, CombatLogEntry } from '../../types/combat';
import {
  combatResult,
  patchActionEconomy,
  patchResources,
  type CombatActionResult,
} from './types';
import { hasPower } from '../items/worn';
import { isPlayerParalyzed } from './holdPerson';
import { martialPoolMax } from './martialResource';
import { moveMade } from './powers/moves';
import { worked } from './powers/memory';
import { appendLog } from './log';
import { attachCombatVfx } from './vfx';
import { t } from '../../i18n';

export interface ActionSurgeContext {
  character: Character;
  state: CombatState;
}

/**
 * Fighter L2. Takes a free Action this turn — clears `actionUsed` so the
 * player can Attack/Item again — and burns one Action Surge charge.
 * Refreshes on short or long rest (handled in actions.ts).
 *
 * Resets `playerAttacksThisTurn` too so a Fighter L5 with Extra Attack still
 * gets their full two-attack swing on the surged Action.
 */
export function useActionSurge(ctx: ActionSurgeContext): CombatActionResult {
  const { character, state } = ctx;
  if ((character.resources.actionSurgeRemaining ?? 0) <= 0) return combatResult(state, character);
  if (!character.actionEconomy.actionUsed) return combatResult(state, character);
  // A hold spends the action to lock the turn; surging would hand it back.
  if (isPlayerParalyzed(character)) return combatResult(state, character);

  let nextCharacter: Character = character;
  nextCharacter = patchResources(nextCharacter, {
    actionSurgeRemaining: (nextCharacter.resources.actionSurgeRemaining ?? 0) - 1,
  });
  nextCharacter = patchActionEconomy(nextCharacter, { actionUsed: false });
  const refills = hasPower(nextCharacter, 'warlords-panoply-3');
  if (refills) nextCharacter = patchResources(nextCharacter, { martialPointsRemaining: martialPoolMax(nextCharacter) });

  const log: CombatLogEntry = {
    id: state.log.length + 1,
    kind: 'narration',
    text: t('combat.log.actionSurge', { name: nextCharacter.name }),
  };

  const surged = combatResult(
    attachCombatVfx(
      appendLog(
        {
          ...(refills ? worked(state, 'warlords-panoply-3') : state),
          playerAttacksThisTurn: 0,
          sneakAttackUsedThisTurn: false,
        },
        log,
      ),
      'action-surge',
      'player',
    ),
    nextCharacter,
  );
  return moveMade(ctx, surged, 'action-surge');
}
