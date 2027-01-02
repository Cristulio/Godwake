import { isBlessing, type BlessingId } from '../../content/blessings';
import { isGift, type GiftId } from '../../content/gifts';
import { POWER_GEAR, POWER_SETS, type ItemPower, type Place, type PowerSetId } from '../../content/items/powers';
import type { RelicPower } from '../../content/relics';
import type { Character, LastingPotion } from '../../types/character';
import type { EquipSlot } from '../character/equip';

export type SetPower = `${PowerSetId}-${2 | 3}`;
/** Whatever changes the rules for a hero: an item, a relic, two or three pieces of a set, a blessing, the gift of this life, or a potion that still works. */
export type Power = ItemPower | RelicPower | SetPower | BlessingId | GiftId | LastingPotion;

export const SLOT_OF: Record<Place, EquipSlot> = { weapon: 'mainHand', off: 'offHand', head: 'helm', body: 'armor', boots: 'boots' };
export const PLACE_IN = Object.fromEntries(Object.entries(SLOT_OF).map(([place, slot]) => [slot, place])) as Record<EquipSlot, Place>;
const FIVE_SLOTS = Object.values(SLOT_OF);

const SET_POWERS = new Map<string, { set: PowerSetId; pieces: number }>(
  (Object.keys(POWER_SETS) as PowerSetId[]).flatMap((set) => [2, 3].map((pieces) => [`${set}-${pieces}`, { set, pieces }] as const)),
);

export function setPiecesWorn(character: Readonly<Character>, set: PowerSetId): number {
  return FIVE_SLOTS.filter((slot) => POWER_GEAR.get(character.equipped[slot]?.itemId ?? '')?.set === set).length;
}

const isPotion = (power: string): power is LastingPotion => power === 'potion-of-strength' || power === 'potion-of-stone';

export function hasPower(character: Readonly<Character>, power: Power): boolean {
  if (isBlessing(power)) return character.blessings.includes(power) && !character.blessingsSealed;
  if (isGift(power)) return character.gift === power;
  if (isPotion(power)) return (character.drunk?.[power] ?? 0) > 0;
  const gear = POWER_GEAR.get(power);
  if (gear) return character.equipped[SLOT_OF[gear.place]]?.itemId === power;
  const bonus = SET_POWERS.get(power);
  return bonus ? setPiecesWorn(character, bonus.set) >= bonus.pieces : character.powerRelics?.includes(power) === true;
}

/** False for a hero with nothing at all, and then no other question about powers is worth asking. */
export function wearsPowers(character: Readonly<Character>): boolean {
  return (
    character.gift !== undefined ||
    character.blessings.length > 0 ||
    character.drunk !== undefined ||
    (character.powerRelics?.length ?? 0) > 0 ||
    FIVE_SLOTS.some((slot) => POWER_GEAR.has(character.equipped[slot]?.itemId ?? ''))
  );
}

/** The id the texts and the stage know a power by: the pieces of a set answer to the set. */
export const powerName = (power: Power): string => SET_POWERS.get(power)?.set ?? power;
