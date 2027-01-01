import { POWER_GEAR, POWER_SETS, type ItemPower, type Place, type PowerSetId } from '../../content/items/powers';
import type { RelicPower } from '../../content/relics';
import type { Character } from '../../types/character';
import type { EquipSlot } from '../character/equip';

export type SetPower = `${PowerSetId}-${2 | 3}`;
/** Whatever a hero wears that does something: an item, a relic, or two or three pieces of a set. */
export type Power = ItemPower | RelicPower | SetPower;

export const SLOT_OF: Record<Place, EquipSlot> = { weapon: 'mainHand', off: 'offHand', head: 'helm', body: 'armor', boots: 'boots' };
const FIVE_SLOTS = Object.values(SLOT_OF);

const SET_POWERS = new Map<string, { set: PowerSetId; pieces: number }>(
  (Object.keys(POWER_SETS) as PowerSetId[]).flatMap((set) => [2, 3].map((pieces) => [`${set}-${pieces}`, { set, pieces }] as const)),
);

export function setPiecesWorn(character: Readonly<Character>, set: PowerSetId): number {
  return FIVE_SLOTS.filter((slot) => POWER_GEAR.get(character.equipped[slot]?.itemId ?? '')?.set === set).length;
}

export function hasPower(character: Readonly<Character>, power: Power): boolean {
  const gear = POWER_GEAR.get(power);
  if (gear) return character.equipped[SLOT_OF[gear.place]]?.itemId === power;
  const bonus = SET_POWERS.get(power);
  return bonus ? setPiecesWorn(character, bonus.set) >= bonus.pieces : character.powerRelics?.includes(power) === true;
}

/** False for a hero with only what they started with, and then no other question about powers is worth asking. */
export function wearsPowers(character: Readonly<Character>): boolean {
  return (character.powerRelics?.length ?? 0) > 0 || FIVE_SLOTS.some((slot) => POWER_GEAR.has(character.equipped[slot]?.itemId ?? ''));
}

/** The id the texts and the stage know a power by: the pieces of a set answer to the set. */
export const powerName = (power: Power): string => SET_POWERS.get(power)?.set ?? power;
