import SIZES from '../../assets/figures/sizes.json';
import { foeOutfit } from './wardrobe';

/** Everything on the stage is placed, moved and sized in steps. The picture has this many pixels to a step. */
export const FINE = 1.625;

export interface Place {
  /** Middle of the feet, in steps. */
  x: number;
  ground: number;
  /** Room it takes on the stage, and its height, in steps. */
  wide: number;
  tall: number;
  /** In the second row of a crowd: its feet are behind somebody, so what is written about it goes over its head. */
  behind?: boolean;
}

const BODY: Record<string, [wide: number, tall: number]> = { goblin: [46, 62], skeleton: [54, 82], 'plaguebound-cur': [70, 46], 'duergar-ilyich': [84, 70], 'duergar-taskmaster': [84, 70] };
/** Everybody else, as the packer measured them standing still. A blow and a breath need some floor around them. */
const bodyOf = (name: string): [number, number] => {
  const [wide, tall] = (SIZES as Record<string, number[]>)[foeOutfit(name)?.name ?? ''] ?? [38, 70];
  return BODY[name] ?? [Math.min(150, Math.max(44, wide + 16)), tall];
};
export const FRONT = 272;
const BACK = 262;
/** The two rows of a crowd. */
const NEAR = 284, FAR = 250;
/** From this many on they stand in two rows. */
export const CROWD = 4;

/** The most floor a fight takes: on a very wide window they still stand close enough to be looked at together. */
const WIDEST = 480, WIDEST_SHOOTING = 580;
/** Floor between the hero and the first enemy, when there is room: whoever shoots keeps further away. */
const APART = 135, APART_SHOOTING = 215;

/** Where everyone stands, in what the menu leaves free. The fallen keep their place while there is room, so nobody shuffles over a death. */
export function placeCast(foes: { id: string; name: string; dead: boolean }[], room: number, seen: number, menu = 0, shoots = false): { hero: Place; foes: Map<string, Place> } {
  const free = seen - menu, wide = Math.min(free, shoots ? WIDEST_SHOOTING : WIDEST), start = room / 2 - seen / 2 + menu + (free - wide) / 2, end = start + wide - 12;
  const hero = { x: Math.round(start + 60), ground: FRONT, wide: 60, tall: 96 };
  const total = foes.reduce((n, f) => n + bodyOf(f.name)[0], 0), crowd = foes.length >= CROWD, need = crowd ? 48 * (Math.ceil(foes.length / 2) + 0.5) : foes.length > 1 ? total * 0.8 : total;
  const from = hero.x + Math.max(72, Math.min(shoots ? APART_SHOOTING : APART, end - hero.x - need));
  return { hero, foes: crowd ? twoRows(foes, from, end) : oneRow(foes, from, end, total) };
}

function oneRow(foes: { id: string; name: string }[], from: number, end: number, total: number): Map<string, Place> {
  const gap = foes.length > 1 ? Math.min(30, (end - from - total) / (foes.length - 1)) : 0;
  // In the middle of the floor that is left, so who shoots keeps the advantage.
  let x = from + Math.max(0, end - from - total - gap * (foes.length - 1)) * 0.5;
  return new Map(foes.map((f, i) => {
    const [wide, tall] = bodyOf(f.name), at = Math.round(x + wide / 2);
    x += wide + gap;
    return [f.id, { x: at, ground: foes.length > 1 && i % 2 ? BACK : FRONT, wide, tall }];
  }));
}

/** The tallest go behind, each in the gap between two in front, so every head can be seen and pointed at. */
function twoRows(foes: { id: string; name: string }[], from: number, end: number): Map<string, Place> {
  const back = new Set([...foes].sort((a, b) => bodyOf(b.name)[1] - bodyOf(a.name)[1]).slice(0, Math.floor(foes.length / 2)).map((f) => f.id));
  const columns = Math.ceil(foes.length / 2), step = Math.min(84, (end - from) / (columns + 0.5)), left = from + (end - from - step * (columns + 0.5)) * 0.6;
  const next = { near: 0, far: 0 };
  return new Map(foes.map((f) => {
    const behind = back.has(f.id), [, tall] = bodyOf(f.name), at = behind ? next.far++ + 1 : next.near++ + 0.5;
    return [f.id, { x: Math.round(left + at * step), ground: behind ? FAR : NEAR, wide: Math.round(step - 5), tall, behind }];
  }));
}
