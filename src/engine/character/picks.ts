import type { BlessingId } from '../../content/blessings';
import type { GiftId } from '../../content/gifts';
import type { Character } from '../../types/character';
import { restAtCamp, restHeals } from '../delve/camp';
import type { DiceRoller } from '../dice';
import { raisable, takeItem } from '../items/price';
import { giveBlessing, offerBlessings } from './blessings';
import { combatLean } from './combatLean';
import { raise } from './equip';
import { firstItems, offerGifts, takeGift } from './gifts';

/** How much each blessing is worth to a hero who plays by himself. Only for the simulated players: a person picks with their own eyes. */
const WORTH: Record<BlessingId, number> = {
  'tyche-coin': 7, 'tyche-wink': 7, 'tyche-gambit': 9, 'tyche-purse': 6,
  'argus-aegis': 2, 'argus-vigil': 4, 'argus-rampart': 2, 'argus-watch': 6,
  'ares-fury': 5, 'ares-bloodfury': 6, 'ares-march': 6, 'ares-hunger': 5,
  'hecate-acuity': 7, 'hecate-surge': 9, 'hecate-echo': 6, 'hecate-reserve': 6,
  'eos-dawn': 9, 'eos-mantle': 5, 'eos-ember': 9, 'eos-renewal': 5,
  'selene-clarity': 7, 'selene-beacon': 6, 'selene-veil': 5, 'selene-tide': 4,
  'atlas-crown': 9, 'atlas-forbearance': 8, 'atlas-shoulders': 7, 'atlas-patience': 4,
  'silvanus-thorn': 5, 'silvanus-root': 5, 'silvanus-communion': 7, 'silvanus-venom': 8,
  'winning-streak': 7, hedge: 4, 'new-moon': 9, 'long-morning': 6,
};

/** Hits that come from a weapon: many small ones, or the crits of one. */
const FOR_WEAPONS: readonly BlessingId[] = ['tyche-coin', 'tyche-wink', 'ares-hunger', 'winning-streak', 'silvanus-venom', 'selene-beacon'];

export function chooseBlessing(offer: readonly BlessingId[], character: Character): BlessingId | undefined {
  const worth = (id: BlessingId) => WORTH[id] + (combatLean(character) === 'martial' && FOR_WEAPONS.includes(id) ? 2 : 0);
  return [...offer].sort((a, b) => worth(b) - worth(a))[0];
}

const GIFT_WORTH: Record<GiftId, number> = {
  glassbone: 5, stonehide: 5, 'cursed-coin': 6, 'old-soldier': 6, 'magpies-eye': 7, 'berserkers-patience': 5,
  plaguebound: 4, 'gamblers-soul': 6, featherlight: 4, 'iron-stomach': 4, 'silver-tongue': 3, 'empty-purse': 6,
};

export const chooseGift = (offer: readonly GiftId[]): GiftId => [...offer].sort((a, b) => GIFT_WORTH[b] - GIFT_WORTH[a])[0];

/** Rest when it gives enough back, else have a piece raised, else rest all the same. */
export function campDeed(character: Character, chapter: number): 'rest' | 'smith' {
  return restHeals(character) < character.hp.max * 0.3 && raisable(character, chapter).length > 0 ? 'smith' : 'rest';
}

/** A whole camp of a simulated player. */
export const campAlone = (character: Character, chapter: number): Character =>
  campDeed(character, chapter) === 'rest' ? restAtCamp(character) : raise(character, raisable(character, chapter)[0], chapter);

/** The gift of a simulated player, and the item or the blessing that comes with some of them. */
export function wakeUpAlone(roller: DiceRoller, character: Character, seed = ''): Character {
  const gift = chooseGift(offerGifts(roller, character)), hero = takeGift(character, gift);
  if (gift === 'magpies-eye') return takeItem(hero, firstItems(hero, seed)[0]);
  return gift === 'empty-purse' ? giveBlessing(hero, chooseBlessing(offerBlessings(roller, hero), hero)!) : hero;
}
