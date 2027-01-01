import { ALL_CONSUMABLES } from '../../content/items/consumables';
import type { Character } from '../../types/character';
import { potionPrice } from '../delve/eventGoldScale';
import { carry, potionRoom } from './potions';

/** What the simulated players do at a merchant's potions: one of each kind while the gold lasts, healing first. A person does their own shopping. */
export function buyShopConsumables(character: Character, chapter: number | undefined): Character {
  return ALL_CONSUMABLES.reduce((hero, potion) => {
    const cost = Math.round(potionPrice(potion, chapter ?? 1) * (hero.gift === 'cursed-coin' ? 1.3 : 1));
    return cost <= hero.goldInPocket && potionRoom(hero) > 0 ? { ...carry(hero, { itemId: potion.id }), goldInPocket: hero.goldInPocket - cost } : hero;
  }, character);
}
