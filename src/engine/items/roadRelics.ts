import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { patchDelveBudgets } from '../combat/types';
import { hasPower } from './worn';

/**
 * The six Road relics work between fights, so the run asks here: how many
 * items an elite offers, whether a room can be skipped, what a merchant charges.
 */

/** Items an elite or a boss lets the hero choose from. Magpie's Eye costs one of them. */
export const itemsToChooseFrom = (character: Readonly<Character>): number =>
  (hasPower(character, 'idol-of-the-threefold-hunt') ? 4 : 3) - (hasPower(character, 'magpies-eye') ? 1 : 0);

/** Pieces of gear the smith improves for nothing at each camp. */
export const freeUpgradesAtCamp = (character: Readonly<Character>): number => (hasPower(character, 'hammer-of-the-deep-forge') ? 1 : 0);

export const mapShowsItems = (character: Readonly<Character>): boolean => hasPower(character, 'codex-of-the-veiled-star');

/** Blessings to pick at a shrine, for a hero who has been at `visited` of them in this run. */
export const blessingsAtShrine = (character: Readonly<Character>, visited: number): number =>
  visited === 0 && hasPower(character, 'the-last-oath') ? 2 : 1;

export const canSkipRoom = (character: Readonly<Character>, chapter: number): boolean =>
  hasPower(character, 'cloak-of-the-nightwind') && !character.delveBudgets?.skippedIn?.includes(chapter);

export function skipRoom(character: Character, chapter: number): Character {
  if (!canSkipRoom(character, chapter)) return character;
  return patchDelveBudgets(character, { skippedIn: [...(character.delveBudgets?.skippedIn ?? []), chapter] });
}

export const canSteal = (character: Readonly<Character>): boolean => hasPower(character, 'serpent-fang-ring') && !character.delveBudgets?.robbed;

/** Into the bag for nothing. Every merchant hears about it. */
export function steal(character: Character, item: ItemRef): Character {
  if (!canSteal(character)) return character;
  return patchDelveBudgets({ ...character, inventory: [...character.inventory, item] }, { robbed: true });
}

const GRUDGE = 1.25;
export const merchantPrice = (character: Readonly<Character>, price: number): number =>
  character.delveBudgets?.robbed ? Math.round(price * GRUDGE) : price;
