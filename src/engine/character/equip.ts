import type { Character, EquipmentSlots } from '../../types/character';
import type { Armor, ItemRef, Weapon } from '../../schemas/item';
import { getItem } from '../../content/items';
import { fitTo, POWER_GEAR } from '../../content/items/powers';
import { gearHp } from '../items/number';
import { SLOT_OF } from '../items/worn';
import { characterHasMechanic } from './derived';
import { isUnarmedStrikeId } from '../combat/monk';
import { beastWeaponId } from '../combat/wildShape';

export type EquipSlot = keyof EquipmentSlots;

/** The five places, in the order they are shown. */
export const EQUIP_SLOTS: EquipSlot[] = ['mainHand', 'offHand', 'helm', 'armor', 'boots'];

/** The place an item goes in, or null for what isn't worn. */
export function slotForItem(itemId: string): EquipSlot | null {
  const power = POWER_GEAR.get(itemId);
  if (power) return SLOT_OF[power.place];
  const item = getItem(itemId);
  if (item.kind === 'weapon') return 'mainHand';
  if (item.kind === 'armor') return item.category === 'shield' || item.category === 'trinket' ? 'offHand' : 'armor';
  return item.kind === 'accessory' ? item.accessorySlot : null;
}

/** Fights with a weapon in each hand: Berserker, Battle Master, Thief and Blade Dancer. */
export function canDualWield(character: Character): boolean {
  return characterHasMechanic(character, 'dual-wielder');
}

/** The Berserker holds a two-handed weapon in one hand, so the other is free for anything. */
export function takesBothHands(character: Character, itemId: string): boolean {
  const item = getItem(itemId);
  return item.kind === 'weapon' && item.properties.includes('two-handed') && !(character.classId === 'barbarian' && canDualWield(character));
}

/** Nothing in the other hand, or something that hangs from the belt. */
export function offHandIsFree(character: Readonly<Character>): boolean {
  const ref = character.equipped.offHand;
  if (!ref) return true;
  const item = getItem(ref.itemId);
  return item.kind === 'armor' && item.handsFree === true;
}

/** Wraps on the fists a monk is swinging, or claws over a beast's own: they add their damage to that weapon's. */
export function gearOverHands(character: Character, swung: Weapon): Weapon | undefined {
  const ref = character.equipped.mainHand;
  const worn = ref ? getItem(ref.itemId) : undefined;
  if (worn?.kind !== 'weapon' || !worn.overHands || worn.id === swung.id) return undefined;
  const own = worn.overHands === 'fists' ? isUnarmedStrikeId(swung.id) : swung.id === beastWeaponId(character);
  return own ? worn : undefined;
}

/** The off-hand slot's ref when it holds a WEAPON (dual wielding); else null. */
export function offHandWeaponRef(character: Character): ItemRef | null {
  const ref = character.equipped.offHand;
  if (!ref) return null;
  return getItem(ref.itemId).kind === 'weapon' ? ref : null;
}

/** True when the off-hand slot holds a shield (the gear that flavors Shield Bash). */
export function hasShieldEquipped(character: Readonly<Character>): boolean {
  const ref = character.equipped?.offHand;
  if (!ref) return false;
  const item = getItem(ref.itemId);
  return item.kind === 'armor' && item.category === 'shield';
}

/**
 * A weapon that strikes from a distance — bows, flagged by the `ammunition` property. This is
 * the same notion `playerAttack` uses to roll off DEX, and the gate for the non-spatial ranged
 * payoff (opening volley + early evasion).
 */
export function isRangedWeapon(weapon: Weapon): boolean {
  return weapon.properties.includes('ammunition');
}

/** True when the character's main hand is a bow. */
export function wieldsRangedWeapon(character: Character): boolean {
  const ref = character.equipped.mainHand;
  if (!ref) return false;
  const item = getItem(ref.itemId);
  return item.kind === 'weapon' && isRangedWeapon(item);
}

/** Gear with a power names the heroes it is for. What a hero starts with was made for them. */
export function canWear(character: Readonly<Character>, itemId: string): boolean {
  return slotForItem(itemId) !== null && (POWER_GEAR.get(itemId)?.heroes.includes(character.classId) ?? true);
}

/** The places that are left empty when this goes on: its own, and the other hand when it takes both. */
export function placesItTakes(character: Character, itemId: string): EquipSlot[] {
  const slot = slotForItem(itemId);
  if (!slot) return [];
  const { mainHand } = character.equipped;
  if (slot === 'mainHand' && takesBothHands(character, itemId) && !offHandIsFree(character)) return ['mainHand', 'offHand'];
  if (slot === 'offHand' && mainHand && takesBothHands(character, mainHand.itemId) && !hangs(itemId)) return ['offHand', 'mainHand'];
  return [slot];
}

const hangs = (itemId: string): boolean => {
  const item = getItem(itemId);
  return item.kind === 'armor' && item.handsFree === true;
};

/** What comes off when this goes on. */
export function replacedBy(character: Character, itemId: string): ItemRef[] {
  return placesItTakes(character, itemId).flatMap((slot) => character.equipped[slot] ?? []);
}

/** The same hero with other gear on, and the HP their head and feet give them now. */
export function withGear(character: Character, worn: Partial<EquipmentSlots>): Character {
  const next: Character = { ...character, equipped: { ...character.equipped, ...worn } };
  const more = gearHp(next) - gearHp(character);
  if (more === 0) return next;
  const max = next.hp.max + more;
  return { ...next, hp: { ...next.hp, max, current: Math.min(max, next.hp.current + Math.max(0, more)) } };
}

/** Puts a piece on. Whatever it takes the place of is gone: there is no pack to keep it in. */
export function wear(character: Character, ref: ItemRef): Character {
  const slot = slotForItem(ref.itemId);
  if (!slot || !canWear(character, ref.itemId)) return character;
  return withGear(character, { ...Object.fromEntries(placesItTakes(character, ref.itemId).map((s) => [s, null])), [slot]: ref });
}

/** Brings the piece in this place up to a chapter. */
export function raise(character: Character, slot: EquipSlot, chapter: number): Character {
  const ref = character.equipped[slot];
  return ref ? withGear(character, { [slot]: { ...ref, level: chapter } }) : character;
}

/** The suit a hero has on, as the kind of armor it is on them. */
export function armorWorn(character: Readonly<Character>): Pick<Armor, 'category' | 'baseAC'> | null {
  const item = character.equipped.armor ? getItem(character.equipped.armor.itemId) : null;
  return item?.kind === 'armor' ? fitTo(item, character.classId) : null;
}
