import type { MonsterCombatant } from '../../types/combat';
import { castFrame } from './castSprites';

/**
 * Where everyone stands on the board. The battlefield (sprites) and the spell
 * overlay (bolt and impact anchors) both read this, so an effect always lands
 * on the creature it hit.
 */
export const FIELD_WIDTH = 824;
/** On a phone the board is cut narrower so everyone on it is drawn larger. */
export const FIELD_WIDTH_COMPACT = 600;
export const FIELD_HEIGHT = 420;
/** Board units per art pixel, for sprites and scenes alike. */
export const PIXEL = 2;
export const GROUND_Y = 366;

export function heroX(fieldWidth: number): number {
  return fieldWidth < FIELD_WIDTH ? 84 : 128;
}

const RIGHT_MARGIN = 18;
const MIN_SLOT = 104;
const GAP = 14;
/** Every second creature in a crowd stands this much further back. */
const BACK_ROW = 26;

export interface MonsterSlot {
  combatant: MonsterCombatant;
  /** Centre of the body. */
  x: number;
  /** Ground line under its feet. */
  ground: number;
  /** Width of the nameplate. All plates share one line, so none covers another. */
  plate: number;
  /** Paint order: nearer creatures cover farther ones. */
  depth: number;
}

export function layoutMonsterSprites(monsters: MonsterCombatant[], fieldWidth = FIELD_WIDTH): MonsterSlot[] {
  const right = fieldWidth - RIGHT_MARGIN;
  const span = right - heroX(fieldWidth) - 94;
  const slotWidth = (c: MonsterCombatant) => Math.max(MIN_SLOT, castFrame(c.instance.defId).body * PIXEL + GAP);
  // The fallen keep their place so survivors never shuffle, until a crowd needs the room.
  let room = span - monsters.reduce((n, c) => n + (c.instance.hp.current > 0 ? slotWidth(c) : 0), 0);
  const kept = new Set<MonsterCombatant>();
  for (const c of [...monsters].reverse()) {
    if (c.instance.hp.current > 0) continue;
    room -= slotWidth(c);
    if (room < 0) break;
    kept.add(c);
  }
  const shown = monsters.filter((c) => c.instance.hp.current > 0 || kept.has(c));
  const widths = shown.map(slotWidth);
  const total = widths.reduce((a, b) => a + b, 0);
  const squeeze = total > span && shown.length > 1 ? (span - widths[0]) / (total - widths[0]) : 1;
  const crowded = shown.length > 2 && squeeze < 0.95;
  // A lone creature steps in from the wall and faces the hero squarely.
  let cursor = right - Math.max(0, Math.min(90, (span - total) / 4));

  const placed = shown.map((combatant, i) => {
    const w = widths[i] * (i === 0 ? 1 : squeeze);
    const x = Math.round(cursor - w / 2);
    cursor -= w;
    const back = crowded && i % 2 === 1;
    return { combatant, x, ground: GROUND_Y - (back ? BACK_ROW : 0), depth: back ? 1 : 2 };
  });
  return placed.map((slot, i) => {
    const gaps = [placed[i - 1], placed[i + 1]].filter(Boolean).map((n) => Math.abs(n.x - slot.x));
    const wall = (right + RIGHT_MARGIN - slot.x) * 2;
    return { ...slot, plate: Math.round(Math.min(170, wall, ...gaps) - 6) };
  });
}

/** Middle of a creature's body, for effects that strike it. */
export function chestY(spriteId: string, ground: number): number {
  const f = castFrame(spriteId);
  return ground - (f.hover ?? 0) * PIXEL - Math.min(f.h * 0.52, 74) * PIXEL;
}
