import type { Consumable } from '../../schemas/item';
import type { Character, LastingPotion, SpellSlotLevel } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { getItem } from '../../content/items';
import { getLocalized, t } from '../../i18n';
import { ragedHealAmount } from '../character/derived';
import { heal, healOf } from '../character/heal';
import { bestSpentSlot, hasSlots, pointsOf } from '../character/purse';
import type { DiceRoller } from '../dice';
import { hasPower } from '../items/worn';
import { isPlayerParalyzed } from './holdPerson';
import { appendLog } from './log';
import { healedSelf } from './powers/healing';
import { isSpent, nameOf, spend, worked } from './powers/memory';
import { moveMade } from './powers/moves';
import { combatResult, patchActionEconomy, patchResources, patchSpellSlots, type CombatActionResult } from './types';

export interface UseItemContext {
  roller: DiceRoller;
  character: Character;
  state: CombatState;
}

interface Drunk {
  character: Character;
  says: string;
  healed?: number;
}

/** What a potion does to the hero, or nothing when it would be wasted. */
function drink(character: Character, item: Consumable, times: number): Drunk | null {
  if (item.healPercent) {
    // Rage halves what a potion gives back.
    const amount = ragedHealAmount(character, Math.ceil((character.hp.max * item.healPercent * times) / 100));
    const healed = healOf(character, amount, { potion: true });
    return healed > 0 ? { character: heal(character, amount, { potion: true }), healed, says: t('combat.log.drinkHeals', { n: healed }) } : null;
  }
  if (item.lastsTurns) {
    const id = item.id as LastingPotion, turns = item.lastsTurns * times;
    return { character: { ...character, drunk: { ...character.drunk, [id]: Math.max(turns, character.drunk?.[id] ?? 0) } }, says: t(`combat.log.drink.${id}`, { n: turns }) };
  }
  const points = pointsOf(character);
  if (!hasSlots(character) && points) {
    return points.left < points.max ? { character: patchResources(character, { [points.field]: points.max }), says: t('combat.log.drinkPoints', { name: t(`gifts.points.${points.name}`) }) } : null;
  }
  const back: SpellSlotLevel[] = [];
  let hero = character;
  for (let n = 0; n < times; n++) {
    const level = bestSpentSlot(hero);
    if (!level) break;
    hero = patchSpellSlots(hero, { [level]: (hero.resources.spellSlots?.[level] ?? 0) + 1 });
    back.push(level);
  }
  return back.length > 0 ? { character: hero, says: t('combat.log.drinkSlot', { level: back.join(', ') }) } : null;
}

/** Drunkard's Hat: the first potion of the fight costs nothing and does twice as much. */
export function firstPotionIsDouble(state: CombatState, character: Readonly<Character>): boolean {
  return hasPower(character, 'drunkards-hat') && !isSpent(state, 'drunkards-hat') && !isPlayerParalyzed(character);
}

/** Whether a potion takes the quick action of the turn. */
export const potionIsFree = (state: CombatState, character: Readonly<Character>): boolean =>
  firstPotionIsDouble(state, character) || (hasPower(character, 'iron-stomach') && !isPlayerParalyzed(character));

/** Whether this potion can be drunk now and would do something. */
export function canDrink(state: CombatState, character: Character, itemId: string): boolean {
  const item = getItem(itemId);
  if (item.kind !== 'consumable' || (!potionIsFree(state, character) && character.actionEconomy.bonusActionUsed)) return false;
  return drink(character, item, firstPotionIsDouble(state, character) ? 2 : 1) !== null;
}

/** What a healing potion gives this hero now, and what it would give one who is badly hurt. */
export function potionHeals(state: CombatState, character: Character): { gives: number; whole: number } {
  const item = getItem('potion-of-healing'), times = firstPotionIsDouble(state, character) ? 2 : 1;
  const from = (hero: Character) => (item.kind === 'consumable' ? (drink(hero, item, times)?.healed ?? 0) : 0);
  return { gives: from(character), whole: from({ ...character, hp: { ...character.hp, current: 1 } }) };
}

/** Drinks the potion at this place of the pack. One that would do nothing stays there. */
export function useConsumable(ctx: UseItemContext, inventoryIndex: number): CombatActionResult {
  const { character, state } = ctx;
  const item = character.inventory[inventoryIndex] && getItem(character.inventory[inventoryIndex].itemId);
  if (item?.kind !== 'consumable' || !canDrink(state, character, item.id)) return combatResult(state, character);
  const doubled = firstPotionIsDouble(state, character), free = potionIsFree(state, character);
  const drunk = drink(character, item, doubled ? 2 : 1)!;
  const hero: Character = {
    ...(free ? drunk.character : patchActionEconomy(drunk.character, { bonusActionUsed: true })),
    inventory: character.inventory.filter((_, i) => i !== inventoryIndex),
  };
  const text = [
    t('combat.log.useItem', { name: character.name, item: getLocalized('items', item.id, 'name', item.name) }),
    drunk.says,
    ...(doubled ? [t('combat.log.twiceAsMuch', { item: nameOf('drunkards-hat') })] : []),
  ].join(' ');
  const logged = appendLog(state, { id: state.log.length + 1, kind: 'narration', text });
  const told = doubled ? spend(worked(logged, 'drunkards-hat'), 'drunkards-hat') : free ? worked(logged, 'iron-stomach') : logged;
  return moveMade(ctx, healedSelf(told, hero, drunk.healed ?? 0), 'potion');
}
