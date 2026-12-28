// A stage with its own clock, for the checks: any cast in any room, any blow, and the same picture every time it's asked.
import { Director } from '../../src/components/fight/director';
import { loadFigure } from '../../src/components/fight/figures';
import { Painter, type Picture } from '../../src/components/fight/painter';
import { placeCast, type Place } from '../../src/components/fight/places';
import { loadRoom, roomPlan } from '../../src/components/fight/rooms';
import { foeOutfit, gainOf, heroOutfit, type Outfit } from '../../src/components/fight/wardrobe';
import { buildPlayerCharacter, presetCreationInput } from '../../src/engine/character/defaultCharacter';
import type { ClassId } from '../../src/schemas/ids';

export interface Setup { room: string; hero: ClassId; pieces?: string[]; foes: string[]; width?: number; height?: number }

export async function booth({ room, hero, pieces, foes, width = 528, height = 208 }: Setup) {
  const plan = roomPlan(room)!, canvas = document.createElement('canvas');
  const painter = new Painter(canvas), director = new Director(plan);
  painter.resize(width, height);
  painter.setRoom(await loadRoom(room));
  const cast = placeCast(foes.map((name, i) => ({ id: `foe${i}`, name, dead: false })), plan.width, width);
  const own = heroOutfit(buildPlayerCharacter(presetCreationInput(hero)))!;
  const join = async (id: string, outfit: Outfit, { x, ground, wide }: Place, side: 1 | -1) => {
    const figure = await loadFigure(outfit);
    director.add({ id, figure, sheet: painter.sheet(figure.color, figure.way), weapon: outfit.pieces.find((p) => p.startsWith('main-')) ?? 'figure', x, ground, wide, side, gain: gainOf(outfit), bones: outfit.name === 'skeleton' });
  };
  await join('player', pieces ? { ...own, pieces } : own, cast.hero, 1);
  for (const [i, name] of foes.entries()) await join(`foe${i}`, foeOutfit(name)!, cast.foes.get(`foe${i}`)!, -1);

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
