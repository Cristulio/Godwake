import { getItem } from '../../content/items';
import type { GearRarity, ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { shortRestHeal } from '../character/actions';
import { EQUIP_SLOTS, equipItem, wornInventoryIndices, type EquipSlot } from '../character/equip';
import { healOf } from '../character/heal';
import type { DiceRoller } from '../dice';
import { rollItem } from '../items/rollItem';

/** A camp has time for one thing. */
export type CampDeed = 'rest' | 'smith' | 'gamble';

/** What has been done at a camp. It is saved with the run, so neither the pack nor a reload gives another go. */
export interface CampState {
  roomId: string;
  did?: CampDeed;
  /** HP the rest gave back. */
  healed?: number;
  /** The piece the smith raised, or the one that was staked. */
  piece?: ItemRef;
  /** What came up for the staked piece, until one is taken. */
  offer?: ItemRef[];
  taken?: ItemRef;
  /** The smith has worked for nothing here (Hammer of the Deep Forge). */
  freeSmith?: boolean;
}

const REST_SHARE = 0.5, OFFER = 3;

/** HP a rest gives back. */
export const restHeals = (character: Character): number => healOf(character, Math.round(character.hp.max * REST_SHARE));

/** Half of the hero's HP, every point and slot, and no conditions. */
export const restAtCamp = (character: Character): Character => ({ ...shortRestHeal(character, restHeals(character)), conditions: [] });

/** Worn pieces that somebody would play for. */
export const slotsToStake = (character: Character): EquipSlot[] => EQUIP_SLOTS.filter((slot) => character.equipped[slot]);

const RARITIES: readonly GearRarity[] = ['white', 'green', 'blue', 'purple'];

/** The staked piece is gone, and three others of its kind and rarity come up. */
export function stakePiece(roller: DiceRoller, character: Character, slot: EquipSlot, chapter: number): { character: Character; offer: ItemRef[] } | null {
  const piece = character.equipped[slot];
  if (!piece) return null;
  const item = getItem(piece.itemId), rarity = piece.rolled?.rarity ?? 'white';
  const like = {
    rarity: RARITIES.includes(rarity) ? rarity : ('purple' as const),
    classId: character.classId,
    depth: chapter,
    kind: item.kind === 'weapon' || item.kind === 'armor' ? item.kind : ('accessory' as const),
    ...(item.kind === 'armor' && item.category === 'shield' ? { armorCategory: 'shield' as const } : {}),
  };
  const offer: ItemRef[] = [];
  // A poor kind has few different pieces, so a repeated one is let in after enough tries.
  for (let tries = 0; offer.length < OFFER && tries < 60; tries++) {
    const ref = rollItem(roller, like);
    if (tries > 40 || !offer.some((other) => other.rolled?.name === ref.rolled?.name)) offer.push(ref);
  }
  const at = wornInventoryIndices(character).get(slot);
  return { offer, character: { ...character, equipped: { ...character.equipped, [slot]: null }, inventory: character.inventory.filter((_, i) => i !== at) } };
}

/** What is taken goes on at once. */
export const wear = (character: Character, ref: ItemRef): Character => equipItem({ ...character, inventory: [...character.inventory, ref] }, character.inventory.length);
