import { GIFTS, type GiftId } from '../../content/gifts';
import { POWER_GEAR, type Place } from '../../content/items/powers';
import type { Character } from '../../types/character';
import { draw, type DiceRoller } from '../dice';
import { critRange } from './derived';
import { canEquip } from './equip';
import { xpForLevel } from './leveling';
import { fitMaxHp } from './maxHp';
import { dropExtraPotions } from './potions';

const OFFER = 3, WITH_BRIGHT_THREAD = 4;

/** The gifts a life can pick from: three of them, or four with the Grove's Bright Thread. */
export function offerGifts(roller: DiceRoller, character: Pick<Character, 'wheelturnerUnlocked'>): GiftId[] {
  const offer: GiftId[] = [];
  while (offer.length < (character.wheelturnerUnlocked ? WITH_BRIGHT_THREAD : OFFER)) offer.push(draw(roller, GIFTS.filter((id) => !offer.includes(id))));
  return offer;
}

/** Whether this life has still to pick its gift. */
export const choosesGift = (character: Readonly<Character>): boolean => character.gift === undefined && (character.giftOffer?.length ?? 0) > 0;

export const CURSED_COIN = { gold: 200, dearer: 30 } as const;
const OLD_SOLDIER_LEVEL = 3;

/** What a gift gives and takes the moment it is picked. Everything else asks for it when it matters. */
export function takeGift(character: Character, gift: GiftId): Character {
  const hero = { ...character, gift };
  switch (gift) {
    case 'glassbone': return fitMaxHp(hero);
    case 'cursed-coin': return { ...hero, goldInPocket: hero.goldInPocket + CURSED_COIN.gold };
    case 'old-soldier': return { ...hero, xp: Math.max(hero.xp, xpForLevel(OLD_SOLDIER_LEVEL)) };
    case 'iron-stomach': return dropExtraPotions(hero);
    default: return hero;
  }
}

/** What a run leaves behind when it ends, however it ends. */
export const NOTHING_GAINED = {
  gift: undefined,
  blessings: [],
  drunk: undefined,
  maxHp: undefined,
  delveAttackBonus: 0,
  delveSpellAttackBonus: 0,
  bossIntel: {},
  boldApproachBosses: [],
} satisfies Partial<Character>;

const FIRST_ITEMS = 3;

/** Magpie's Eye: three items with a power for this hero to start with one of them, each for a different place. */
export function firstItems(roller: DiceRoller, character: Character): string[] {
  const offer: { id: string; place: Place }[] = [];
  const usable = [...POWER_GEAR.values()].filter((gear) => gear.power && gear.heroes.includes(character.classId) && canEquip(character, gear.item.id));
  while (offer.length < FIRST_ITEMS) {
    const left = usable.filter((gear) => !offer.some(({ id, place }) => id === gear.item.id || place === gear.place));
    if (left.length === 0) break;
    const { item, place } = draw(roller, left);
    offer.push({ id: item.id, place });
  }
  return offer.map(({ id }) => id);
}

/** The numbers a gift says to this hero. */
export function giftNumbers(character: Character): Record<string, number> {
  const crit = critRange(character)[0];
  return { was: character.hp.max, hp: takeGift(character, 'glassbone').hp.max, from: crit - 3, crit };
}
