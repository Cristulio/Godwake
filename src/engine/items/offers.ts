import { getItem } from '../../content/items';
import { POWER_GEAR, type Place, type PowerGear } from '../../content/items/powers';
import { RELICS, type RelicPower } from '../../content/relics';
import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import type { DiceRoller } from '../dice';
import { createRng, hashString, type SeededRng } from '../dice/rng';
import { characterHasMechanic } from '../character/derived';
import { canDualWield, EQUIP_SLOTS, isRangedWeapon, placesItTakes, slotForItem, wieldsRangedWeapon, type EquipSlot } from '../character/equip';
import { setPiecesWorn } from './worn';

/**
 * What a chest or a merchant has for this hero.
 *
 * Every room has its own fixed order of everything the hero could find, and offers the first
 * things in it that make sense today. So the map can say what an elite will offer and be right,
 * reloading changes nothing, and a change of gear only moves what it has to.
 */

const shuffled = <T>(things: readonly T[], rng: SeededRng): T[] => {
  const left = [...things];
  for (let i = left.length - 1; i > 0; i--) {
    const k = Math.floor(rng.next() * (i + 1));
    [left[i], left[k]] = [left[k], left[i]];
  }
  return left;
};

const isWorn = (character: Character, itemId: string): boolean => EQUIP_SLOTS.some((slot) => character.equipped[slot]?.itemId === itemId);

/** Whether this is worth offering today: it isn't on already, and it doesn't leave the hero without a weapon. */
function makesSense(character: Character, { item, place }: PowerGear): boolean {
  if (isWorn(character, item.id)) return false;
  if (item.id === 'hollow-quiver' && !wieldsRangedWeapon(character)) return false;
  if (place === 'off') {
    // A second blade is for whoever attacks twice in a turn.
    const idle = item.kind === 'weapon' && !canDualWield(character) && !characterHasMechanic(character, 'extra-attack');
    return !idle && !placesItTakes(character, item.id).includes('mainHand');
  }
  // The free opening shot, Archery and the enemies kept at a distance all need a bow. A Blade Dancer has left it behind.
  return !(character.classId === 'ranger' && item.kind === 'weapon' && isRangedWeapon(item) === canDualWield(character));
}

/** Everything the hero could find, in the order this room has it. */
const lineUp = (character: Character, seed: string): PowerGear[] =>
  shuffled([...POWER_GEAR.values()].filter((gear) => gear.heroes.includes(character.classId)), createRng(hashString(`${seed}:items`))).filter((gear) => makesSense(character, gear));

/** How good what a place holds is: nothing, then something plain, then by chapter. */
function strength(character: Character, slot: EquipSlot): number {
  const ref = character.equipped[slot];
  if (!ref) return -1;
  return (ref.level ?? 0) + (POWER_GEAR.has(ref.itemId) ? 1 : 0);
}

/** The places that need something the most. */
export function weakestPlaces(character: Character): EquipSlot[] {
  const least = Math.min(...EQUIP_SLOTS.map((slot) => strength(character, slot)));
  return EQUIP_SLOTS.filter((slot) => strength(character, slot) === least);
}

/** The pieces that are missing from a set the hero has begun. */
const missingPieces = (character: Character, gear: PowerGear[]): PowerGear[] => gear.filter((g) => g.set && setPiecesWorn(character, g.set) > 0);

export interface Offer {
  /** What makes this room different from the rest: the run's seed and the room's id. */
  seed: string;
  chapter: number;
  count: number;
  /** A boss has the next piece of a set the hero has begun. */
  boss?: boolean;
  /** Only things for this place. */
  place?: Place;
}

/** Items for the hero to choose from, each for a different place. One of them is always for the weakest place. */
export function offerItems(character: Character, { seed, chapter, count, boss, place }: Offer): ItemRef[] {
  const line = lineUp(character, seed).filter((gear) => !place || gear.place === place);
  const picked: PowerGear[] = [];
  const slotOf = (g: PowerGear) => slotForItem(g.item.id)!;
  const isFree = (g: PowerGear) => picked.every((p) => slotOf(p) !== slotOf(g));
  const take = (from: PowerGear[], most: number) => {
    for (const gear of from) if (picked.length < most && isFree(gear)) picked.push(gear);
  };
  if (boss) take(missingPieces(character, line), 1);
  const weak = weakestPlaces(character).filter((slot) => line.some((g) => slotOf(g) === slot));
  const fillsWeak = () => picked.some((g) => weak.includes(slotOf(g)));
  take(line, count - 1);
  take(weak.length > 0 && !fillsWeak() ? line.filter((g) => weak.includes(slotOf(g))) : line, count);
  // Fewer places than things to offer: a second one for a place will do.
  for (const gear of line) if (picked.length < count && !picked.includes(gear)) picked.push(gear);
  const order = new Map(line.map((g, i) => [g, i]));
  return picked.sort((a, b) => order.get(a)! - order.get(b)!).map(({ item }) => ({ itemId: item.id, level: chapter }));
}

/** Percent of merchants that have a relic to sell, by chapter. */
const relicChance = (chapter: number): number => Math.min(45, 6 + chapter * 3);

/** The relic a merchant has, if any: always one the hero doesn't own. */
export function relicForSale(seed: string, chapter: number, owned: readonly string[]): RelicPower | null {
  const rng = createRng(hashString(`${seed}:relic`));
  if (rng.next() * 100 >= relicChance(chapter)) return null;
  return shuffled(RELICS, rng).find((id) => !owned.includes(id)) ?? null;
}

/** A relic the hero doesn't own yet, or null when they own them all. */
export function findRelic(roller: DiceRoller, owned: readonly string[]): RelicPower | null {
  const left = RELICS.filter((id) => !owned.includes(id));
  return left.length > 0 ? left[(roller.roll('1d100').total - 1) % left.length] : null;
}

/** Whether it takes both hands, for whoever has to say so. */
export const isTwoHanded = (itemId: string): boolean => {
  const item = getItem(itemId);
  return item.kind === 'weapon' && item.properties.includes('two-handed');
};
