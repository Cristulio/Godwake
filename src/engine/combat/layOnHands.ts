import type { Character } from '../../types/character';
import type { CombatLogEntry } from '../../types/combat';
import { characterHasMechanic } from '../character/derived';
import { hasPower } from '../items/worn';
import { isPlayerParalyzed } from './holdPerson';
import { appendLog } from './log';
import { isPaladin, layOnHandsChunk, layOnHandsLeft, type PaladinContext } from './paladin';
import { healedSelf } from './powers/healing';
import { moveMade } from './powers/moves';
import { combatResult, patchActionEconomy, patchHp, patchResources, type CombatActionResult } from './types';
import { attachCombatVfx } from './vfx';
import { t } from '../../i18n';

// Lives apart from paladin.ts on purpose: a heal can hurt (Oathbound Regalia), so it
// needs applyDamage, and applyDamage needs paladin.ts. Same split as fourElements.ts.

/** Oathbound Regalia: two pieces and it takes no bonus action. */
export const layOnHandsIsFree = (character: Readonly<Character>): boolean => hasPower(character, 'oathbound-regalia-2') && !isPlayerParalyzed(character);

/**
 * Lay on Hands. Bonus action: spend a chunk of the renewable pool to heal the
 * Paladin itself. Heals the lesser of the chunk, the pool left, and the wound to
 * close — so it never overheals or overspends. Returns the patched combat state +
 * character, or the inputs unchanged when it can't fire (no pool, no bonus action,
 * already at full HP).
 */
export function useLayOnHands(ctx: PaladinContext): CombatActionResult {
  const { character, state } = ctx;
  if (!isPaladin(character)) return combatResult(state, character);
  if (!characterHasMechanic(character, 'lay-on-hands')) return combatResult(state, character);
  const free = layOnHandsIsFree(character);
  if (character.actionEconomy.bonusActionUsed && !free) return combatResult(state, character);
  const pool = layOnHandsLeft(character);
  if (pool <= 0) return combatResult(state, character);
  const missing = character.hp.max - character.hp.current;
  if (missing <= 0) return combatResult(state, character);

  const heal = Math.min(pool, layOnHandsChunk(character), missing);
  if (heal <= 0) return combatResult(state, character);

  let nextCharacter: Character = patchHp(character, { current: character.hp.current + heal });
  nextCharacter = patchResources(nextCharacter, { layOnHandsRemaining: pool - heal });
  if (!free) nextCharacter = patchActionEconomy(nextCharacter, { bonusActionUsed: true });

  const log: CombatLogEntry = {
    id: state.log.length + 1,
    kind: 'narration',
    text: t('combat.log.layOnHands', { name: nextCharacter.name, amount: heal }),
  };
  return moveMade(ctx, healedSelf(attachCombatVfx(appendLog(state, log), 'second-wind', 'player'), nextCharacter, heal), 'lay-on-hands');
}
