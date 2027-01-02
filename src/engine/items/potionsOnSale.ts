import { ALL_CONSUMABLES } from '../../content/items/consumables';
import type { Consumable } from '../../schemas/item';
import { createDiceRoller, draw } from '../dice';

/** What a merchant has to drink: healing, and one of the special ones. `key` is the run and the room, so it stays the same. */
export function potionsOnSale(key: string): Consumable[] {
  const [healing, ...special] = ALL_CONSUMABLES;
  return [healing, draw(createDiceRoller(`potions-${key}`), special)];
}
