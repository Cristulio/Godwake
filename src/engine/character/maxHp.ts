import type { Character } from '../../types/character';

const GLASSBONE = 0.7, CROWN = 1.15;

/** Max HP is a stored number, so what multiplies it looks at the blessing itself: sealing it for a fight takes no HP away. */
const timesOf = (character: Readonly<Character>): number =>
  (character.gift === 'glassbone' ? GLASSBONE : 1) * (character.blessings.includes('atlas-crown') ? CROWN : 1);

/** Works out max HP again. What it gains the hero has at once, and what it loses only takes HP above the new limit. */
export function fitMaxHp(character: Character, grow: { bare?: number; extra?: number } = {}): Character {
  const bare = (character.maxHp?.bare ?? character.hp.max) + (grow.bare ?? 0), extra = (character.maxHp?.extra ?? 0) + (grow.extra ?? 0);
  const times = timesOf(character), max = Math.max(1, Math.round(bare * times) + extra);
  const gained = Math.max(0, max - character.hp.max);
  return {
    ...character,
    hp: { ...character.hp, max, current: Math.min(max, character.hp.current + gained) },
    maxHp: times === 1 && extra === 0 ? undefined : { bare, extra },
  };
}
