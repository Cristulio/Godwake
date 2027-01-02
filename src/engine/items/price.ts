import { POWER_GEAR } from '../../content/items/powers';
import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { EQUIP_SLOTS, replacedBy, wear, type EquipSlot } from '../character/equip';
import { growth } from './number';
import { merchantPrice } from './roadRelics';

/**
 * What gear is worth. Everything follows from the price of an item of its chapter, which is
 * about half of what that chapter's fights pay: an old piece gives back a third of it and a
 * chest left alone half.
 */
const itemPrice = (chapter: number): number => Math.max(50, chapter * 150 - 50);

const PLAIN = 10;

const round5 = (gold: number): number => Math.round(gold / 5) * 5;

/** What a merchant asks for an item. `factor`: what they have heard of the hero. */
export const buyPrice = (character: Readonly<Character>, ref: ItemRef, factor = 1): number =>
  round5(merchantPrice(character, itemPrice(ref.level ?? 0) * factor));

/** The gold a piece turns into when another takes its place. */
export const tradeIn = (ref: ItemRef): number => (POWER_GEAR.has(ref.itemId) ? round5(itemPrice(ref.level ?? 0) / 3) : PLAIN + (ref.level ?? 0) * 5);

/** The gold for leaving everything in a chest. */
export const chestGold = (chapter: number): number => round5(itemPrice(chapter) / 2);

/** What comes off for this item, in gold. */
export const goldBack = (character: Character, itemId: string): number => replacedBy(character, itemId).reduce((sum, ref) => sum + tradeIn(ref), 0);

/** The item goes on, and what it takes the place of turns into gold. */
export function takeItem(character: Character, ref: ItemRef): Character {
  const gold = goldBack(character, ref.itemId);
  const next = wear(character, ref);
  return next === character ? character : { ...next, goldInPocket: next.goldInPocket + gold };
}

const RELIC_LEAST = 500, RELIC_MORE = 60;

/** A relic is for good: it costs as much as two items, and each one more than the last. */
export const relicPrice = (character: Readonly<Character>, owned: number, chapter: number, factor = 1): number =>
  round5(merchantPrice(character, (Math.max(RELIC_LEAST, 2 * itemPrice(chapter)) + owned * RELIC_MORE) * factor));

// ─── The smith ───────────────────────────────────────────────────────────────

/** What the smith asks to bring this piece up to the chapter: a tenth of a new one for each chapter it is behind, and never more than half. */
export const smithPrice = (ref: ItemRef, chapter: number): number => round5(itemPrice(chapter) * Math.min(0.5, (chapter - (ref.level ?? 0)) / 10));

/** Whether the smith can do anything for what is in this place. */
export function canRaise(character: Readonly<Character>, slot: EquipSlot, chapter: number): boolean {
  const ref = character.equipped[slot];
  return !!ref && growth(slot, ref.itemId, chapter) > growth(slot, ref.itemId, ref.level ?? 0);
}

export const raisable = (character: Readonly<Character>, chapter: number): EquipSlot[] => EQUIP_SLOTS.filter((slot) => canRaise(character, slot, chapter));
