import type { Character } from '../../types/character';
import type { ItemRef } from '../../schemas/item';
import type { EquipSlot } from '../character/equip';
import { EQUIP_SLOTS, wornInventoryIndices } from '../character/equip';
import { getItem } from '../../content/items';
import { depthEnhanceCap } from '../items/rollItem';

/**
 * The smith at a camp: raises a worn piece's flat +N to the number its chapter
 * gives at best. It rides the SAME enhancement axis a dropped +N item uses, read
 * by playerAttack (attack + damage), computeAC (armour / shield), and
 * scaleSpellDamage (a caster's main-hand).
 */

/** The best number gear has in this chapter. */
export const chapterNumber = (chapter: number): number => depthEnhanceCap(chapter);

export const numberOf = (ref: ItemRef | null | undefined): number => ref?.rolled?.enhancement ?? 0;

/**
 * Whether the +N on the item in this slot is actually READ by the combat / AC /
 * spell pipeline — the only items worth raising. A robe, a caster ORB off-hand,
 * and every accessory carry no +N the engine reads.
 */
export function slotTakesNumber(character: Character, slot: EquipSlot): boolean {
  const ref = character.equipped[slot];
  if (!ref) return false;
  const item = getItem(ref.itemId);
  if (slot === 'mainHand') return item.kind === 'weapon';
  if (slot === 'armor') return item.kind === 'armor' && item.category !== 'robe';
  if (slot === 'offHand') return item.kind === 'armor' && item.category === 'shield';
  return false;
}

/** The worn pieces the smith can still do something for in this chapter. */
export const slotsToRaise = (character: Character, chapter: number): EquipSlot[] =>
  EQUIP_SLOTS.filter((slot) => slotTakesNumber(character, slot) && numberOf(character.equipped[slot]) < chapterNumber(chapter));

/** Puts another ref in a worn slot and in its place of the pack, so the two never drift apart. */
function swapWorn(character: Character, slot: EquipSlot, ref: ItemRef): Character {
  const at = wornInventoryIndices(character).get(slot);
  return { ...character, equipped: { ...character.equipped, [slot]: ref }, inventory: character.inventory.map((r, i) => (i === at ? ref : r)) };
}

/** Raises the piece in this slot to the chapter's number. The same hero comes back when there is nothing to raise. */
export function raisePiece(character: Character, slot: EquipSlot, chapter: number): Character {
  const old = character.equipped[slot];
  if (!old || !slotsToRaise(character, chapter).includes(slot)) return character;
  const rolled = old.rolled ?? { baseId: old.itemId, rarity: 'white' as const, affixes: [], name: getItem(old.itemId).name };
  return swapWorn(character, slot, { ...old, rolled: { ...rolled, enhancement: chapterNumber(chapter) } });
}
