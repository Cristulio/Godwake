export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const GAP = 8;

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** Empty space between two boxes. */
const distance = (a: Box, b: Box) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));

/**
 * The spot for a note about `anchor`: the closest one, inside the window, that
 * covers neither the anchor nor any of `others`. If there is none, the one that covers least.
 */
export function placeNote(anchor: Box, width: number, height: number, others: Box[], view: { width: number; height: number }): { left: number; top: number } {
  const blocks = [anchor, ...others];
  const lefts = [(anchor.left + anchor.right - width) / 2, anchor.left, anchor.right - width];
  const tops = [(anchor.top + anchor.bottom - height) / 2, anchor.top, anchor.bottom - height];
  for (const b of blocks) {
    lefts.push(b.right + GAP, b.left - GAP - width);
    tops.push(b.bottom + GAP, b.top - GAP - height);
  }
  const inside = (list: number[], size: number, whole: number) => [...new Set(list.map((n) => Math.round(Math.max(GAP, Math.min(whole - size - GAP, n)))))];

  let best = { left: GAP, top: GAP, covered: Infinity, far: Infinity };
  for (const left of inside(lefts, width, view.width)) {
    for (const top of inside(tops, height, view.height)) {
      const note = { left, top, right: left + width, bottom: top + height };
      const far = distance(note, anchor);
      let covered = 0;
      for (const b of blocks) covered += overlap(note, b);
      if (covered < best.covered || (covered === best.covered && far < best.far)) best = { left, top, covered, far };
    }
  }
  return { left: best.left, top: best.top };
}
