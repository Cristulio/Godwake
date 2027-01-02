import type { DiceRoller } from '../dice';
import { ALL_CONSUMABLES, consumableIdsForChapter } from '../../content/items/consumables';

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
 * Chance (percent) a cleared room also coughs up a healing draught: found potions
 * supplement the shop sink, never replace it. PROVISIONAL seeds for the economy sim pass.
 */
const POTION_DROP_CHANCE: Record<DropSource, number> = {
  combat: 8,
  elite: 20,
  boss: 30,
};

/**
 * Roll whether a cleared room drops a healing draught, and which rung. The pool
 * is the HEAL side of the consumable ladder legal at the run's current chapter
 * (CONSUMABLE_CHAPTER_GATE — the same gate the shop stock reads), so found
 * potions tier with depth exactly as bought ones do. Within the pool, weights
 * climb linearly toward the deepest rung (rung i of n weighs i+1), so a deep
 * clear usually pays in the potions worth carrying there. Buff consumables
 * (Elixir of Iron, Oil of Sharpness) never drop — they stay a pure gold sink.
 * Returns the consumable id or null. Deterministic.
 */
export function rollPotionDrop(
  roller: DiceRoller,
  roomKind: string,
  chapter = 1,
): string | null {
  const source = dropSourceForRoom(roomKind);
  if (!source) return null;
  if (roller.roll('1d100').total > POTION_DROP_CHANCE[source]) return null;
  const heals = new Set(
    ALL_CONSUMABLES.filter((c) => c.effect === 'heal').map((c) => c.id),
  );
  // consumableIdsForChapter sorts cheapest-first, so index order IS rung order.
  const pool = consumableIdsForChapter(chapter).filter((id) => heals.has(id));
  if (pool.length === 0) return null;
  const total = (pool.length * (pool.length + 1)) / 2;
  let roll = ((roller.roll('1d100').total - 1) % total) + 1;
  for (let i = 0; i < pool.length; i++) {
    if (roll <= i + 1) return pool[i];
    roll -= i + 1;
  }
  return pool[pool.length - 1];
}
