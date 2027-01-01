import { POWER_GEAR } from '../../content/items/powers';
import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { EQUIP_SLOTS, replacedBy, wear, type EquipSlot } from '../character/equip';
import { growth } from './number';
import { merchantPrice } from './roadRelics';

/**
 * What gear is worth. Everything follows from the price of an item of its chapter:
 * an old piece pays back a third of it, a chest left alone half, and the smith asks
 * for part of the difference between two chapters.
 */
const itemPrice = (chapter: number): number => 60 + chapter * 60;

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

const RELIC_BASE = 500, RELIC_MORE = 60;

/** A relic is for good, so each one costs more than the last. */
export const relicPrice = (character: Readonly<Character>, owned: number, factor = 1): number =>
  round5(merchantPrice(character, (RELIC_BASE + owned * RELIC_MORE) * factor));

// ─── The smith ───────────────────────────────────────────────────────────────

const SMITH_SHARE = 0.5;

/** What the smith asks to bring this piece up to the chapter. */
export const smithPrice = (ref: ItemRef, chapter: number): number => round5((itemPrice(chapter) - itemPrice(ref.level ?? 0)) * SMITH_SHARE);

/** Whether the smith can do anything for what is in this place. */
export function canRaise(character: Readonly<Character>, slot: EquipSlot, chapter: number): boolean {
  const ref = character.equipped[slot];
  return !!ref && growth(slot, ref.itemId, chapter) > growth(slot, ref.itemId, ref.level ?? 0);
}

export const raisable = (character: Readonly<Character>, chapter: number): EquipSlot[] => EQUIP_SLOTS.filter((slot) => canRaise(character, slot, chapter));
