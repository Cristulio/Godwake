import { GIFTS, type GiftId } from '../../content/gifts';
import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { draw, type DiceRoller } from '../dice';
import { critRange } from './derived';
import { offerItems } from '../items/offers';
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

/** Magpie's Eye: three items for this hero to start with one of them, each for a different place. */
export const firstItems = (character: Character, seed: string): ItemRef[] => offerItems(character, { seed: `${seed}:gift`, chapter: 1, count: 3 });

/** The numbers a gift says to this hero, who may have taken it already. */
export function giftNumbers(character: Character): Record<string, number> {
  const crit = critRange({ ...character, gift: undefined })[0];
  return { was: character.hp.max, hp: takeGift(character, 'glassbone').hp.max, from: crit - 3, crit };
}
