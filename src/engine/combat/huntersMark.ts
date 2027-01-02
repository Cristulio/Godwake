import type { Character } from '../../types/character';
import type { CombatState, CombatLogEntry, MonsterCombatant } from '../../types/combat';
import { characterHasMechanic } from '../character/derived';
import {
  combatResult,
  patchActionEconomy,
  type CombatActionResult,
} from './types';
import { appendLog } from './log';
import { hasPower } from '../items/worn';
import { isMarked } from './powers/damage';
import { livingFoes, recall, remember } from './powers/memory';
import { moveMade } from './powers/moves';
import { attachCombatVfx } from './vfx';
import { t } from '../../i18n';

export interface HuntersMarkContext {
  character: Character;
  state: CombatState;
  targetId: string;
}

/** The d6 a marked target takes per hit: 1, then 2 with Improved Mark (L11) and 4 with Foe Slayer (L20). Doubled on a crit. */
export const huntersMarkDice = (character: Readonly<Character>): number =>
  1 + (characterHasMechanic(character, 'improved-mark') ? 1 : 0) + (characterHasMechanic(character, 'foe-slayer') ? 2 : 0);

/** Ranger Blade Dancer — Twin Rend (L10): flat bonus damage EACH blade deals to
 *  the Hunter's Mark quarry. The off-hand follow runs the same swing path, so a
 *  dual-wielding blade dancer lands it twice on the marked foe. Sim-tuned — a
 *  per-blade bite set ~half the other conclaves' single-hit L10 (it applies
 *  twice). Read in playerAttack beside the mark dice. */
export const RANGER_TWIN_REND_BONUS = 3;

/**
 * Ranger Hunter's Mark. Bonus action: brand a living enemy as the quarry. Every
 * weapon hit the ranger lands on the marked target deals the extra {@link
 * huntersMarkDice} (resolved in playerAttack). Re-casting moves the mark to a
 * new target (the cost: another bonus action), so when the quarry falls the
 * ranger re-brands the next threat.
 */
export function useHuntersMark(ctx: HuntersMarkContext): CombatActionResult {
  const { character, state, targetId } = ctx;
  if (character.classId !== 'ranger') return combatResult(state, character);
  if (!characterHasMechanic(character, 'hunters-mark')) return combatResult(state, character);
  if (character.actionEconomy.bonusActionUsed) return combatResult(state, character);

  const target = state.combatants.find(
    (c): c is MonsterCombatant =>
      c.kind === 'monster' && c.id === targetId && c.instance.hp.current > 0,
  );
  if (!target) return combatResult(state, character);
  if (isMarked(state, targetId)) return combatResult(state, character);

  const nextCharacter = patchActionEconomy(character, { bonusActionUsed: true });
  const log: CombatLogEntry = {
    id: state.log.length + 1,
    kind: 'narration',
    text: t('combat.log.huntersMark', {
      name: nextCharacter.name,
      target: target.instance.displayName,
    }),
  };
  const marked = combatResult(
    attachCombatVfx(
      appendLog(putMark(state, character, targetId), log),
      'hunters-mark',
      'player',
      targetId,
    ),
    nextCharacter,
  );
  return moveMade(ctx, marked, 'hunters-mark');
}

/** Marks the Wolfpack Kit still lets the ranger put on enemies that have none. */
export function marksLeft(state: CombatState, character: Readonly<Character>): number {
  if (!hasPower(character, 'wolfpack-kit-3')) return 0;
  const foes = livingFoes(state), marked = foes.filter((foe) => isMarked(state, foe.id)).length;
  return Math.min(2 - marked, foes.length - marked);
}

/** The Wolfpack Kit keeps two marks: a new one goes beside the last, and the older of two makes room. */
function putMark(state: CombatState, character: Readonly<Character>, targetId: string): CombatState {
  const alive = (id: string | undefined) => livingFoes(state).some((foe) => foe.id === id);
  const { secondMark } = recall(state);
  if (!hasPower(character, 'wolfpack-kit-3') || !alive(state.huntersMarkTargetId)) return { ...state, huntersMarkTargetId: targetId };
  const kept = alive(secondMark) ? secondMark : state.huntersMarkTargetId;
  return remember({ ...state, huntersMarkTargetId: kept }, { secondMark: targetId });
}
