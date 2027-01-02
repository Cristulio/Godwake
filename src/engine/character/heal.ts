import type { Character } from '../../types/character';
import { hasPower } from '../items/worn';

const RENEWAL = 1.5, PLAGUEBOUND_POTION = 0.5, PATIENCE_LIMIT = 0.75;

/** HP that no heal goes past. */
export const healLimit = (character: Readonly<Character>): number =>
  hasPower(character, 'berserkers-patience') ? Math.floor(character.hp.max * PATIENCE_LIMIT) : character.hp.max;

export const canHeal = (character: Readonly<Character>): boolean => character.hp.current < healLimit(character);

/** What a heal of this size is worth to a hero who needs all of it, with every power that has a say in it. */
export function healSize(character: Readonly<Character>, amount: number, { potion = false }: { potion?: boolean } = {}): number {
  const times = (hasPower(character, 'eos-renewal') ? RENEWAL : 1) * (potion && hasPower(character, 'plaguebound') ? PLAGUEBOUND_POTION : 1);
  return Math.round(amount * times);
}

/** HP that it gives the hero now. */
export const healOf = (character: Readonly<Character>, amount: number, from?: { potion?: boolean }): number =>
  Math.max(0, Math.min(healLimit(character) - character.hp.current, healSize(character, amount, from)));

/** Every heal of the game goes through here. */
export function heal(character: Character, amount: number, from?: { potion?: boolean }): Character {
  const gained = healOf(character, amount, from);
  return gained === 0 ? character : { ...character, hp: { ...character.hp, current: character.hp.current + gained } };
}

/** The bigger pool stays, unless Long Morning adds them up. */
export function gainTempHp(character: Character, amount: number): Character {
  const temp = hasPower(character, 'long-morning') ? character.hp.temp + amount : Math.max(character.hp.temp, amount);
  return temp === character.hp.temp ? character : { ...character, hp: { ...character.hp, temp } };
}
