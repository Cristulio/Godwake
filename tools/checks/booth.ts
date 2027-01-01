// A stage with its own clock, for the checks: any cast in any room, any blow, and the same picture every time it's asked.
import { Director } from '../../src/components/fight/director';
import { loadFigure } from '../../src/components/fight/figures';
import { Painter, type Picture } from '../../src/components/fight/painter';
import { FINE, placeCast, type Place } from '../../src/components/fight/places';
import { lightAt, loadRoom, roomPlan } from '../../src/components/fight/rooms';
import { foeOutfit, lightOf, heroOutfit, type Outfit } from '../../src/components/fight/wardrobe';
import { buildPlayerCharacter, presetCreationInput } from '../../src/engine/character/defaultCharacter';
import type { ClassId } from '../../src/schemas/ids';

export interface Setup { room: string; hero: ClassId; pieces?: string[]; foes: string[]; width?: number; height?: number; chapter?: number }

export async function booth({ room, hero, pieces, foes, width = 960, height = 500, chapter = 1 }: Setup) {
  const plan = roomPlan(room)!, canvas = document.createElement('canvas');
  const painter = new Painter(canvas), director = new Director(plan, false, lightAt(chapter));
  painter.resize(width, height);
  painter.setRoom(await loadRoom(room));
  const cast = placeCast(foes.map((name, i) => ({ id: `foe${i}`, name, dead: false })), plan.width, width / FINE, 0, hero !== 'fighter');
  const own = heroOutfit(buildPlayerCharacter(presetCreationInput(hero)));
  const join = async (id: string, outfit: Outfit, { x, ground, wide }: Place, side: 1 | -1) => {
    const figure = await loadFigure(outfit);
    director.add({ id, figure, sheet: painter.sheet(figure.color, figure.way), weapon: outfit.pieces.find((p) => p.startsWith('main-')) ?? 'figure', x, ground, wide, side, ...lightOf(outfit), bones: outfit.name === 'skeleton' });
  };
  await join('player', pieces ? { ...own, pieces } : own, cast.hero, 1);
  for (const [i, name] of foes.entries()) await join(`foe${i}`, foeOutfit(name)!, cast.foes.get(`foe${i}`)!, -1);

  // Everybody breathes on a fixed beat, so the same question always gets the same answer.
  [...director.actors.values()].forEach((a, i) => (a.beat = i * 230));

  let last: Picture = director.tick(0, 1, width, height);
  const tick = (ms: number, step = 16) => {
    for (let t = 0; t < ms; t += step) last = director.tick(step, 1, width, height);
    return last;
  };
  tick(700);
  /** What is on the canvas, as colors, from the top row down. */
  const pixels = (picture: Picture) => {
    painter.draw(picture);
    const flat = new OffscreenCanvas(width, height).getContext('2d')!;
    flat.drawImage(canvas, 0, 0);
    return flat.getImageData(0, 0, width, height);
  };
  const still = (scale = 3) => {
    painter.draw(last);
    const big = document.createElement('canvas');
    Object.assign(big, { width: width * scale, height: height * scale });
    const ctx = big.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, 0, 0, big.width, big.height);
    return big.toDataURL('image/png').split(',')[1];
  };
  return { director, painter, plan, cast, width, height, tick, pixels, still, now: () => last };
}

/** How different two colors look, 0 to 1 (Oklab). */
function lab(r: number, g: number, b: number): [number, number, number] {
  const f = (v: number) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const [x, y, z] = [f(r), f(g), f(b)];
  const l = Math.cbrt(0.4122 * x + 0.5363 * y + 0.0815 * z), m = Math.cbrt(0.2119 * x + 0.6807 * y + 0.1074 * z), s = Math.cbrt(0.0883 * x + 0.2817 * y + 0.63 * z);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}

/** Two sides of an outline look apart from this difference on. */
const APART = 0.055;

/**
 * How much of a body's outline can be told from what is behind it, 0 to 1.
 * It is painted white once to learn where it is, then each point of its edge is compared with what lies just outside.
 */
export function outline(b: Awaited<ReturnType<typeof booth>>, id: string): number {
  const { width: w, height: h } = b, picture = b.now(), sheet = b.director.actors.get(id)!.sheet;
  const quiet = { ...picture, dots: [], behind: [], trails: [] };
  const seen = b.pixels(quiet).data, white = b.pixels({ ...quiet, figures: quiet.figures.map((f) => (f.sheet === sheet ? { ...f, flash: 1 } : { ...f, flash: 0 })) }).data;
  const body = new Uint8Array(w * h), color: [number, number, number][] = [];
  for (let i = 0; i < w * h; i++) {
    body[i] = Math.abs(seen[i * 4] - white[i * 4]) + Math.abs(seen[i * 4 + 2] - white[i * 4 + 2]) > 6 ? 1 : 0;
    color.push(lab(seen[i * 4], seen[i * 4 + 1], seen[i * 4 + 2]));
  }
  let edge = 0, clear = 0;
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x;
      if (!body[i] || (body[i - 1] && body[i + 1] && body[i - w] && body[i + w])) continue;
      const mine = [0, 0, 0, 0], theirs = [0, 0, 0, 0];
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const j = i + dy * w + dx, to = body[j] ? mine : theirs;
          for (const k of [0, 1, 2]) to[k] += color[j][k];
          to[3]++;
        }
      edge++;
      if (Math.hypot(...[0, 1, 2].map((k) => mine[k] / mine[3] - theirs[k] / theirs[3])) > APART) clear++;
    }
  return edge ? clear / edge : 0;
}
