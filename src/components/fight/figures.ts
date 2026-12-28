import type { Character } from '../../types/character';
import { attackWeaponId } from '../../engine/combat/attack/playerAttack';
import { getItem } from '../../content/items';

export type Point = [x: number, y: number];

export interface Frame {
  /** How far along its charge the figure is: 0 at home, 1 in front of its target. */
  go: number;
  head: Point;
  hand?: Point;
  off?: Point;
  chest?: Point;
}

type Spot = 0 | [sheetX: number, sheetY: number, w: number, h: number, x: number, y: number];

interface Book {
  side: number;
  moves: Record<string, { at: number; frames: Frame[] }>;
  pieces: Record<string, Spot[]>;
}

/** A body with everything it wears joined into one sheet. */
export interface Figure {
  book: Book;
  color: OffscreenCanvas;
  way: OffscreenCanvas;
  spots: Spot[];
}

const BOOKS = import.meta.glob<Book>('../../assets/figures/*/figure.json', { import: 'default' });
const SHEETS = import.meta.glob<string>('../../assets/figures/*/*.webp', { query: '?url', import: 'default', eager: true });

export const FIGURES = new Set(Object.keys(BOOKS).map((p) => p.split('/').at(-2)!));

/** Numbers, not colors: nothing may be blended or corrected on the way in. */
async function pixels(url: string): Promise<ImageData> {
  const bmp = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0);
  return ctx.getImageData(0, 0, bmp.width, bmp.height);
}

const SHEET_WIDTH = 2048;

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
    const seen = new Uint32Array(c.data.buffer);
    book.pieces[pieces[i]].forEach((s, f) => {
      const home = spots[f];
      if (s === 0 || home === 0) return;
      for (let j = 0; j < s[3]; j++) {
        let a = (s[1] + j) * c.width + s[0];
        let b = (home[1] + s[5] - home[5] + j) * SHEET_WIDTH + home[0] + s[4] - home[4];
        for (let k = 0; k < s[2]; k++, a++, b++) {
          if (!c.data[a * 4 + 3] || w.data[a * 4 + 2] >= to[b * 4 + 2]) continue;
          from[b] = seen[a];
          to[b * 4] = w.data[a * 4];
          to[b * 4 + 1] = w.data[a * 4 + 1];
          to[b * 4 + 2] = w.data[a * 4 + 2];
        }
      }
    });
  });
  const sheet = (data: ImageData) => {
    const canvas = new OffscreenCanvas(data.width, data.height);
    canvas.getContext('2d')!.putImageData(data, 0, 0);
    return canvas;
  };
  return { book, color: sheet(color), way: sheet(way), spots };
}

const ready = new Map<string, Promise<Figure>>();

export function loadFigure({ name, pieces }: Outfit): Promise<Figure> {
  const key = `${name}:${pieces.join()}`;
  if (!ready.has(key)) ready.set(key, dress(name, pieces));
  return ready.get(key)!;
}

export interface Outfit {
  name: string;
  pieces: string[];
}

const HEAVY = /plate|splint/;
const CHAIN = /chain|scale|ring|half/;

/** What the hero wears, as pieces. Classes without a wardrobe yet wear their one outfit. */
export function heroOutfit(c: Character): Outfit | null {
  if (c.classId === 'ranger') return { name: 'ranger', pieces: ['figure', 'cape'] };
  if (c.classId === 'wizard') return { name: 'wizard', pieces: ['figure'] };
  if (c.classId !== 'fighter') return null;
  const worn = (slot: keyof Character['equipped']) => c.equipped[slot]?.itemId ?? '';
  const armor = worn('armor'), off = worn('offHand'), weapon = attackWeaponId(c) ?? '';
  const body = armor === 'widows-plate' ? 'body-widow' : HEAVY.test(armor) ? 'body-plate' : CHAIN.test(armor) ? 'body-chain' : 'body-leather';
  const plated = body === 'body-plate' || body === 'body-widow';
  const item = weapon ? getItem(weapon) : null;
  const both = item?.kind === 'weapon' && item.properties.includes('two-handed');
  return {
    name: 'fighter',
    pieces: [
      body,
      plated ? 'boots-plate' : 'boots-leather',
      worn('helm') ? 'head-helm' : body === 'body-chain' ? 'head-coif' : 'head-bare',
      ...(off === 'tollgate' ? ['off-tollgate'] : off.includes('buckler') ? ['off-buckler'] : off.includes('shield') && !both ? ['off-shield'] : []),
      weapon === 'headsman' ? 'main-headsman' : both ? 'main-zweihander' : 'main-longsword',
      'cape-red',
    ],
  };
}

const FOES: Record<string, Outfit> = {
  goblin: { name: 'goblin', pieces: ['figure'] },
  skeleton: { name: 'skeleton', pieces: ['figure'] },
  'plaguebound-cur': { name: 'cur', pieces: ['figure'] },
  'duergar-ilyich': { name: 'karzok', pieces: ['figure', 'cape'] },
};

export const foeOutfit = (defId: string): Outfit | null => FOES[defId] ?? null;
