import type { ItemRef } from '../../schemas/item';
import { getItem } from '../../content/items';
import type { Character, LastingPotion } from '../../types/character';

/** Iron Stomach: what the other heroes carry has no limit. */
const IRON_STOMACH_CARRIES = 2;

export const isPotion = (ref: ItemRef): boolean => getItem(ref.itemId).kind === 'consumable';

/** How many more potions this hero can take. */
export const potionRoom = (character: Readonly<Character>): number =>
  character.gift === 'iron-stomach' ? Math.max(0, IRON_STOMACH_CARRIES - character.inventory.filter(isPotion).length) : Infinity;

/** Puts something in the pack, unless it is a potion too many. */
export const carry = (character: Character, ref: ItemRef): Character =>
  isPotion(ref) && potionRoom(character) < 1 ? character : { ...character, inventory: [...character.inventory, ref] };

/** What is over the limit stays behind. */
export function dropExtraPotions(character: Character): Character {
  let left = character.gift === 'iron-stomach' ? IRON_STOMACH_CARRIES : Infinity;
  const inventory = character.inventory.filter((ref) => !isPotion(ref) || left-- > 0);
  return inventory.length === character.inventory.length ? character : { ...character, inventory };
}

/** One turn less of a potion that goes on working. */
export function wearOff(character: Character, potion: LastingPotion): Character {
  const left = character.drunk?.[potion];
  if (!left) return character;
  const drunk = { ...character.drunk, [potion]: left > 1 ? left - 1 : undefined };
  return { ...character, drunk: Object.values(drunk).some(Boolean) ? drunk : undefined };
}
