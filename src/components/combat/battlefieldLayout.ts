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

/** Art rows of the room that always show. A shorter window loses rows from the ceiling. */
const MIN_ROWS = 188;
/** Height kept for the controls under the stage on a desktop window. */
const DECK_HEIGHT = 236;

export interface StageSize {
  /** Width of the board, in board units. */
  field: number;
  /** How much the stage enlarges the board. */
  scale: number;
  /** Board units hidden at the top. */
  crop: number;
}

/** The biggest stage where every art pixel covers a whole number of screen pixels. */
export function stageSize(width: number, windowHeight: number, ratio: number): StageSize {
  const room = (windowHeight - DECK_HEIGHT) * ratio;
  const cell = Math.max(1, Math.floor(Math.min((width * ratio) / (FIELD_WIDTH / PIXEL), room / MIN_ROWS)));
  const rows = Math.min(FIELD_HEIGHT / PIXEL, Math.max(MIN_ROWS, Math.floor(room / cell)));
  return { field: FIELD_WIDTH, scale: cell / PIXEL / ratio, crop: FIELD_HEIGHT - rows * PIXEL };
}

/** Phones fill their width; they get whole pixels with their own layout. */
export function compactStageSize(width: number): StageSize {
  const field = width > 0 && width < 640 ? FIELD_WIDTH_COMPACT : FIELD_WIDTH;
  return { field, scale: width > 0 ? width / field : 1, crop: 0 };
}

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
    const x = Math.round((cursor - w / 2) / PIXEL) * PIXEL;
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
