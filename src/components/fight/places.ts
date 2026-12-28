export interface Place {
  /** Middle of the feet, in room pixels. */
  x: number;
  ground: number;
  /** Room it takes on the stage, and its height, in room pixels. */
  wide: number;
  tall: number;
}

const BODY: Record<string, [wide: number, tall: number]> = { goblin: [46, 50], skeleton: [54, 82], 'plaguebound-cur': [70, 46], 'duergar-ilyich': [70, 78] };
const FRONT = 194, BACK = 184;

/** Where everyone stands. The fallen keep their place while there is room, so nobody shuffles over a death. */
export function placeCast(foes: { id: string; name: string; dead: boolean }[], room: number, seen: number): { hero: Place; foes: Map<string, Place> } {
  const middle = room / 2;
  const reach = Math.min(seen, 560) / 2;
  const hero = { x: Math.round(middle - reach * 0.5), ground: FRONT - 2, wide: 60, tall: 88 };
  const from = middle + 26, to = middle + reach - 22;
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
