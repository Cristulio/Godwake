import { getMonster } from '../../content/monsters';
import { withResetActionEconomy } from '../../engine/character/actions';
import { equipItem } from '../../engine/character/equip';
import { createCombat } from '../../engine/combat';
import { forecastAttack } from '../../engine/combat/forecast';
import { createDiceRoller } from '../../engine/dice';
import type { Character } from '../../types/character';

/** What a blow of theirs does, asked to the rules themselves. */
export function blowOf(c: Character): [number, number] {
  const { state, character } = createCombat({ roller: createDiceRoller('blow'), character: withResetActionEconomy(c), monsters: [{ def: getMonster('goblin') }] });
  const foe = state.combatants.find((q) => q.kind === 'monster')!;
  return forecastAttack(character, { ...state, currentTurnIndex: state.turnOrder.indexOf('player') }, foe.id)?.damage ?? [0, 0];
}

/** Into the bag and on. Whatever can't be worn with it stays in the bag. */
export function wear(c: Character, itemId: string): Character {
  const inventory = [...c.inventory, { itemId, quantity: 1 }];
  return equipItem({ ...c, inventory }, inventory.length - 1);
}
