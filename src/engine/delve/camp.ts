import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { shortRestHeal } from '../character/actions';
import { EQUIP_SLOTS, withGear, type EquipSlot } from '../character/equip';
import { healOf } from '../character/heal';
import { offerItems } from '../items/offers';
import { PLACE_IN } from '../items/worn';

/** A camp has time for one thing. */
export type CampDeed = 'rest' | 'smith' | 'gamble';

/** What has been done at a camp. It is saved with the run, so neither the gear screen nor a reload gives another go. */
export interface CampState {
  roomId: string;
  did?: CampDeed;
  /** HP the rest gave back. */
  healed?: number;
  /** The piece the smith raised last. */
  raised?: ItemRef;
  /** The piece that was staked, and where it was. */
  piece?: ItemRef;
  slot?: EquipSlot;
  /** What came up for the staked piece, until one is taken. */
  offer?: ItemRef[];
  taken?: ItemRef;
  /** The smith has worked without using up the camp (Hammer of the Deep Forge). */
  freeSmith?: boolean;
}

const REST_SHARE = 0.5, OFFER = 3;

/** HP a rest gives back. */
export const restHeals = (character: Character): number => healOf(character, Math.round(character.hp.max * REST_SHARE));

/** Half of the hero's HP, every point and slot, and no conditions. */
export const restAtCamp = (character: Character): Character => ({ ...shortRestHeal(character, restHeals(character)), conditions: [] });

/** What would come up for the piece in this place: others for the same place, from the same chapter as it. */
export function stakeOffer(character: Character, slot: EquipSlot, seed: string): ItemRef[] {
  const piece = character.equipped[slot];
  return piece ? offerItems(character, { seed: `${seed}:stake`, chapter: piece.level ?? 0, count: OFFER, place: PLACE_IN[slot] }) : [];
}

/** Worn pieces that somebody would play for. */
export const slotsToStake = (character: Character, seed: string): EquipSlot[] => EQUIP_SLOTS.filter((slot) => stakeOffer(character, slot, seed).length > 0);

/** The staked piece is gone for good, and others like it come up. */
export function stakePiece(character: Character, slot: EquipSlot, seed: string): { character: Character; offer: ItemRef[] } | null {
  const offer = stakeOffer(character, slot, seed);
  return offer.length > 0 ? { character: withGear(character, { [slot]: null }), offer } : null;
}
