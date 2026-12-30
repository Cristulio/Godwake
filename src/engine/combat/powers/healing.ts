import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import { hasPower } from '../../items/worn';
import { applyDamage, evaluateCombatEnd } from '../attack/damage';
import { combatResult, type CombatActionResult } from '../types';
import { livingFoes, nameOf, tell, worked } from './memory';

/** The hero healed himself, with a move or with what a move left going. Oathbound Regalia: every enemy takes as much. */
export function healedSelf(state: CombatState, character: Character, amount: number): CombatActionResult {
  if (amount <= 0 || state.status !== 'active' || !hasPower(character, 'oathbound-regalia-3')) return combatResult(state, character);
  let next = worked(state, 'oathbound-regalia-3'), hero = character;
  for (const foe of livingFoes(state)) {
    const burnt = applyDamage(next, foe.id, [{ amount, type: 'radiant' }], hero, { settled: true });
    next = tell(burnt.state, t('combat.log.alsoHits', { item: nameOf('oathbound-regalia-3'), target: foe.displayName, dmg: burnt.landed }) + burnt.note, 'damage');
    hero = burnt.character;
  }
  return evaluateCombatEnd(next, hero);
}
