import { getItem } from '../../content/items';
import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { characterHasMechanic } from '../character/derived';
import type { EquipSlot } from '../character/equip';

/**
 * The one number of a piece of gear. It belongs to a chapter, `ItemRef.level`: found deeper
 * it is bigger, and the smith brings an old piece up to the chapter the hero is in.
 */
export type Stat = 'damage' | 'armor' | 'hp';

export function statOf(slot: EquipSlot, itemId: string): Stat {
  if (slot === 'helm' || slot === 'boots') return 'hp';
  const item = getItem(itemId);
  return item.kind === 'armor' && item.category !== 'trinket' ? 'armor' : 'damage';
}

/** What its chapter adds to a piece worn in this place. */
export function growth(slot: EquipSlot, itemId: string, level: number): number {
  switch (statOf(slot, itemId)) {
    case 'damage':
      return slot === 'mainHand' ? level : Math.ceil(level / 2);
    case 'armor':
      return Math.ceil(level / 3);
    case 'hp':
      return level * 3;
  }
}

/** What a place gives for the chapter its piece comes from, when that is what the piece gives. */
function given({ equipped }: Readonly<Character>, slot: EquipSlot, stat: Stat): number {
  const ref: ItemRef | null | undefined = equipped[slot];
  return ref && statOf(slot, ref.itemId) === stat ? growth(slot, ref.itemId, ref.level ?? 0) : 0;
}

/** Armor from the suit and the shield, for their chapter. */
export const armorBonus = (c: Readonly<Character>): number => given(c, 'armor', 'armor') + given(c, 'offHand', 'armor');

/**
 * Damage that the gear adds to a swing of the weapon in this hand. What the off hand holds helps
 * the main hand, unless it is a second weapon that strikes on its own.
 */
export function swingBonus(c: Readonly<Character>, hand: 'mainHand' | 'offHand' = 'mainHand'): number {
  const offHand = c.equipped.offHand;
  const strikes = offHand && getItem(offHand.itemId).kind === 'weapon' && characterHasMechanic(c, 'dual-wielder');
  return given(c, hand, 'damage') + (hand === 'mainHand' && !strikes ? given(c, 'offHand', 'damage') : 0);
}

/** Damage that the gear adds to a spell: the staff in one hand and the orb in the other. */
export const spellBonus = (c: Readonly<Character>): number => swingBonus(c);

/** Max HP from the head and the feet. */
export const gearHp = (c: Readonly<Character>): number => given(c, 'helm', 'hp') + given(c, 'boots', 'hp');
