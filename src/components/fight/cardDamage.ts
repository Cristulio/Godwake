import { casterSpellSlots, withResetActionEconomy } from '../../engine/character/actions';
import { forecastAttack, forecastSpell } from '../../engine/combat/forecast';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';

type Range = [number, number];

/**
 * The same fight with enemies nothing can kill and a hero who hasn't moved yet: a card says all the damage a move does,
 * not only what the next enemy can still lose, and says the same before and after using it.
 */
function calm(character: Character, state: CombatState): [Character, CombatState] {
  const rested = withResetActionEconomy(character);
  return [
    { ...rested, conditions: [], resources: { ...rested.resources, spellSlots: { ...casterSpellSlots(character) } } },
    {
      ...state, status: 'active', currentTurnIndex: state.turnOrder.indexOf('player'), playerAttacksThisTurn: 0,
      combatants: state.combatants.map((c) => (c.kind === 'monster' ? { ...c, instance: { ...c.instance, hp: { max: 9999, current: 9999, temp: 0 } } } : c)),
    },
  ];
}

let last: { character: Character; state: CombatState; target: string; damage: Range | null } | null = null;

/** The next swing. Asked again on every repaint, so the last answer is kept. */
export function attackDamage(character: Character, state: CombatState, target: string): Range | null {
  if (last?.character !== character || last.state !== state || last.target !== target) {
    const [c, s] = calm(character, state);
    last = { character, state, target, damage: forecastAttack({ ...c, martialOffenseActive: character.martialOffenseActive }, s, target)?.damage ?? null };
  }
  return last.damage;
}

/** Working out a spell means playing it hundreds of times, and it only changes with what the hero is and wears. */
const known = new Map<string, Range | null>();

export function spellDamage(character: Character, state: CombatState, spellId: string, target: string): Range | null {
  const key = [spellId, character.classId, character.subclassId, character.level, JSON.stringify(character.baseAbilityScores), JSON.stringify(character.equipped), character.blessings.join()].join('|');
  if (!known.has(key)) {
    const [c, s] = calm(character, state);
    known.set(key, forecastSpell(c, s, spellId, target)?.damage ?? null);
  }
  return known.get(key)!;
}
