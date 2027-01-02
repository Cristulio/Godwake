import type { Character } from '../../types/character';
import { hasPower } from '../items/worn';

/** What gifts and blessings add to every d20 the hero attacks with, and to what an enemy needs to resist a spell. One point is 5%. */
export const aimOf = (character: Readonly<Character>): number =>
  (hasPower(character, 'selene-clarity') ? 2 : 0) - (hasPower(character, 'stonehide') ? 3 : 0);

/** Armor from gifts and blessings that doesn't depend on who is in the fight. */
export const armorOf = (character: Readonly<Character>): number =>
  (hasPower(character, 'stonehide') ? 3 : 0) -
  (hasPower(character, 'featherlight') ? 3 : 0) +
  (hasPower(character, 'argus-vigil') && character.hp.current >= character.hp.max ? 3 : 0);

/** More numbers of the d20 that are a crit. */
export const critsMore = (character: Readonly<Character>): number =>
  (hasPower(character, 'tyche-wink') ? 2 : 0) + (hasPower(character, 'gamblers-soul') ? 3 : 0);
