import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { t } from '../../i18n';
import { ragedHealAmount } from '../character/derived';
import { characterAffixMods } from '../items/affixMods';
import { appendLog } from './log';

const MENDING_TURNS = 3;

/**
 * Hurting an enemy restarts the clock on gear that heals each turn. turn.ts
 * pays it from everything worn, whichever blow or spell started it.
 */
export function kindleMending(state: CombatState, character: Character): CombatState {
  return appendLog(
    { ...state, playerRegenStacks: MENDING_TURNS },
    {
      id: state.log.length + 1,
      kind: 'system',
      text: t('combat.log.mendKindled', {
        name: character.name,
        n: ragedHealAmount(character, characterAffixMods(character).regenPerTurn),
      }),
    },
  );
}
