/** Everything on the stage is placed, moved and sized in steps. The picture has this many pixels to a step. */
export const FINE = 1.625;

export interface Place {
  /** Middle of the feet, in steps. */
  x: number;
  ground: number;
  /** Room it takes on the stage, and its height, in steps. */
  wide: number;
  tall: number;
}

const BODY: Record<string, [wide: number, tall: number]> = { goblin: [46, 62], skeleton: [54, 82], 'plaguebound-cur': [70, 46], 'duergar-ilyich': [84, 70] };
export const FRONT = 272;
const BACK = 262;

/** The most floor a fight takes: on a very wide window they still stand close enough to be looked at together. */
const WIDEST = 440;

/** Where everyone stands, in what the menu leaves free. The fallen keep their place while there is room, so nobody shuffles over a death. */
export function placeCast(foes: { id: string; name: string; dead: boolean }[], room: number, seen: number, menu = 0): { hero: Place; foes: Map<string, Place> } {
  const free = seen - menu, wide = Math.min(free, WIDEST), start = room / 2 - seen / 2 + menu + (free - wide) / 2;
  const hero = { x: Math.round(start + wide * 0.22), ground: FRONT, wide: 60, tall: 96 };
  const from = hero.x + 44 + wide * 0.06, to = start + wide - 14;
  const total = foes.reduce((n, f) => n + (BODY[f.name] ?? [54, 70])[0], 0);
  const spare = Math.max(-0.35 * total, to - from - total) / (foes.length + 1);
  const gap = Math.min(spare, 26);
  let x = from + (to - from - total - gap * (foes.length - 1)) / 2;
  const places = new Map<string, Place>();
  foes.forEach((f, i) => {
    const [wide, tall] = BODY[f.name] ?? [54, 70];
    places.set(f.id, { x: Math.round(x + wide / 2), ground: foes.length > 1 && i % 2 ? BACK : FRONT, wide, tall });
    x += wide + gap;
  });
  return { hero, foes: places };
}
