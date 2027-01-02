import type { DiceRoller } from '../dice';
import { SPECIAL_POTIONS } from '../../content/items/consumables';

export type DropSource = 'combat' | 'elite' | 'boss';

/** Map a room kind to a drop source, or null for non-combat rooms. */
export function dropSourceForRoom(kind: string): DropSource | null {
  return kind === 'boss' || kind === 'elite' || kind === 'combat' ? kind : null;
}

/** Elites and bosses always leave a chest to choose an item from. */
export const hasChest = (roomKind: string): boolean => roomKind === 'elite' || roomKind === 'boss';

/** Percent of elites that leave a relic. Taking the risk is the only way to win one. */
const RELIC_CHANCE = 35;

export const rollRelicDrop = (roller: DiceRoller, roomKind: string): boolean => roomKind === 'elite' && roller.roll('1d100').total <= RELIC_CHANCE;

/**
/** Chance (percent) a cleared room also leaves a potion, apart from the gear. */
const POTION_DROP_CHANCE: Record<DropSource, number> = {
  combat: 8,
  elite: 20,
  boss: 30,
};

/** Percent of the potions found that heal. The rest are one of the special ones. */
const HEALS = 60;

/** Whether a cleared room drops a potion, and which one. */
export function rollPotionDrop(roller: DiceRoller, roomKind: string): string | null {
  const source = dropSourceForRoom(roomKind);
  if (!source || roller.roll('1d100').total > POTION_DROP_CHANCE[source]) return null;
  if (roller.roll('1d100').total <= HEALS) return 'potion-of-healing';
  return SPECIAL_POTIONS[(roller.roll('1d100').total - 1) % SPECIAL_POTIONS.length];
}
