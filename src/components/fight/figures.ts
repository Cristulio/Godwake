import { keepLast } from './keepLast';
import { FINE } from './places';
import type { Outfit } from './wardrobe';

export type Point = [x: number, y: number];

export interface Frame {
  /** How far along its charge the figure is: 0 at home, 1 in front of its target. */
  go: number;
  head: Point;
  hand?: Point;
  /** Four moments of a swing for each weapon: its point and the middle of its blade. */
  blade?: Record<string, [number, number, number, number][]>;
  off?: Point;
  chest?: Point;
}

type Spot = 0 | [sheetX: number, sheetY: number, w: number, h: number, x: number, y: number];

interface Book {
  side: number;
  /** `steps`: how much floor goes by in each frame of the run. */
  moves: Record<string, { at: number; frames: Frame[]; steps?: number[] }>;
  pieces: Record<string, Spot[]>;
}

/** A body with everything it wears joined into one sheet. `book` and `feet` are in steps, `spots` in pixels. */
export interface Figure {
  book: Book;
  color: OffscreenCanvas;
  way: OffscreenCanvas;
  spots: Spot[];
  /** Middle and half width of what touches the ground in each frame. */
  feet: Point[];
}

const BOOKS = import.meta.glob<Book>('../../assets/figures/*/figure.json', { import: 'default' });
const SHEETS = import.meta.glob<string>('../../assets/figures/*/*.webp', { query: '?url', import: 'default', eager: true });

/** Numbers, not colors: nothing may be blended or corrected on the way in. */
async function pixels(url: string): Promise<ImageData> {
  const bmp = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0);
  return ctx.getImageData(0, 0, bmp.width, bmp.height);
}

const SHEET_WIDTH = 2048;

/**
 * The shield is strapped to an arm that is inside it, and the knee crosses it in most poses. It covers whatever is up to
 * this much nearer (255 is five meters), so only what is clearly in front, like the sword arm, is drawn over it.
 */
const SHIELD_FIRST = 26;

/** The nearest piece wins each pixel, so a shield passes in front of the arm and a cape behind the legs without being told. */
async function dress(name: string, pieces: string[]): Promise<Figure> {
  const at = (file: string) => SHEETS[`../../assets/figures/${name}/${file}.webp`];
  const [book, ...sheets] = await Promise.all([BOOKS[`../../assets/figures/${name}/figure.json`](), ...pieces.map((p) => Promise.all([pixels(at(p)), pixels(at(`${p}.way`))]))]);
  const count = book.pieces[pieces[0]].length;
  const boxes = Array.from({ length: count }, (_, f) => {
    const all = pieces.map((p) => book.pieces[p][f]).filter((s) => s !== 0);
    if (!all.length) return null;
    const x0 = Math.min(...all.map((s) => s[4])), y0 = Math.min(...all.map((s) => s[5]));
    return [x0, y0, Math.max(...all.map((s) => s[4] + s[2])) - x0, Math.max(...all.map((s) => s[5] + s[3])) - y0];
  });
  let x = 0, y = 0, row = 0;
  const spots: Spot[] = boxes.map((b) => {
    if (!b) return 0;
    if (x + b[2] > SHEET_WIDTH) [x, y, row] = [0, y + row, 0];
    const spot: Spot = [x, y, b[2], b[3], b[0], b[1]];
    x += b[2];
    row = Math.max(row, b[3]);
    return spot;
  });
  const color = new ImageData(SHEET_WIDTH, y + row), way = new ImageData(SHEET_WIDTH, y + row);
  const from = new Uint32Array(color.data.buffer), to = new Uint8Array(way.data.buffer);
  to.fill(255);
  sheets.forEach(([c, w], i) => {
    const lean = pieces[i].startsWith('off-') ? SHIELD_FIRST : 0;
    const seen = new Uint32Array(c.data.buffer);
    book.pieces[pieces[i]].forEach((s, f) => {
      const home = spots[f];
      if (s === 0 || home === 0) return;
      for (let j = 0; j < s[3]; j++) {
        let a = (s[1] + j) * c.width + s[0];
        let b = (home[1] + s[5] - home[5] + j) * SHEET_WIDTH + home[0] + s[4] - home[4];
        for (let k = 0; k < s[2]; k++, a++, b++) {
          if (!c.data[a * 4 + 3] || w.data[a * 4 + 2] - lean >= to[b * 4 + 2]) continue;
          from[b] = seen[a];
          to[b * 4] = w.data[a * 4];
          to[b * 4 + 1] = w.data[a * 4 + 1];
          to[b * 4 + 2] = w.data[a * 4 + 2];
        }
      }
    });
  });
  const feet = spots.map((s): Point => {
    if (s === 0) return [book.side / 2 / FINE, 12];
    let low = book.side, high = 0;
    for (let j = Math.max(0, s[3] - 23); j < s[3]; j++)
      for (let k = 0; k < s[2]; k++)
        if (to[((s[1] + j) * SHEET_WIDTH + s[0] + k) * 4 + 2] < 255) [low, high] = [Math.min(low, k), Math.max(high, k)];
    return [(s[4] + (low + high) / 2) / FINE, Math.max(9, (high - low) / 2 / FINE)];
  });
  const sheet = (data: ImageData) => {
    const canvas = new OffscreenCanvas(data.width, data.height);
    canvas.getContext('2d')!.putImageData(data, 0, 0);
    return canvas;
  };
  return { book: inSteps(book), color: sheet(color), way: sheet(way), spots, feet };
}

const inSteps = (book: Book): Book => {
  const at = (p?: Point): Point | undefined => p && [p[0] / FINE, p[1] / FINE];
  const blade = (b: Frame['blade']) => b && Object.fromEntries(Object.entries(b).map(([w, all]) => [w, all.map((m) => m.map((n) => n / FINE) as typeof m)]));
  const moves = Object.entries(book.moves).map(([m, it]) => [m, { ...it, ...(it.steps ? { steps: it.steps.map((s) => s / FINE) } : {}), frames: it.frames.map((f) => ({ ...f, head: at(f.head)!, hand: at(f.hand), off: at(f.off), chest: at(f.chest), blade: blade(f.blade) })) }]);
  return { ...book, side: book.side / FINE, moves: Object.fromEntries(moves) };
};

/** A body takes about 12 MB, and a run meets a hundred of them. A fight that has begun holds on to its own. */
const MOST = 12;
const keep = keepLast<Figure>(MOST);

export const loadFigure = ({ name, pieces }: Outfit): Promise<Figure> => keep(`${name}:${pieces.join()}`, () => dress(name, pieces));

const asked = new Set<string>();

/** Brings the files of these bodies near, one at a time, without putting them together. */
export async function fetchAhead(outfits: Outfit[]): Promise<void> {
  for (const { name, pieces } of outfits)
    for (const file of pieces.flatMap((p) => [p, `${p}.way`])) {
      const url = SHEETS[`../../assets/figures/${name}/${file}.webp`];
      if (!url || asked.has(url)) continue;
      asked.add(url);
      await fetch(url, { priority: 'low' }).then((r) => r.blob()).catch(() => asked.delete(url));
    }
}
