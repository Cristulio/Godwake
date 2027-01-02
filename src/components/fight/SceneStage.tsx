import { useEffect, useRef, useState } from 'react';
import { loadPicture, quiet } from '../../assets/pictures';
import { sceneBook, sceneSize, sceneUrl } from '../../assets/scenes';
import { Director } from './director';
import { loadFigure } from './figures';
import { patiently } from './keepLast';
import { openPainter } from './openPainter';
import type { Painter, Rgb, RoomArt, SheetOnCard } from './painter';
import { FINE } from './places';
import { lightAt, loadRoom, roomPlan, type RoomPlan } from './rooms';
import { lightOf, type Outfit } from './wardrobe';

/** Somebody in a painting. Where the feet are is in its pixels. */
export interface Standing {
  outfit: Outfit;
  x: number;
  y: number;
  hero: boolean;
  /** Turned the other way than it was drawn: a hero to the left, a creature to the right. */
  flip?: boolean;
  down?: boolean;
  glow?: boolean;
}

/** A painting of a place already has its light, so this leaves it as it is, a touch darker: the fires, when they flicker, give it back. */
const AS_PAINTED: Rgb = [1.3, 1.3, 1.3];
const NEAR = 60;
/** Milliseconds between two pictures. Nothing here is as quick as a blow. */
const PACE = 30;
/** How many times the card may go away before this stays with the stills. */
const LOSSES = 2;

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as Rgb;

function planOf(id: string): RoomPlan {
  const room = roomPlan(id);
  if (room) return room;
  const { lights = [], flames = [] } = sceneBook(id), [width, height] = sceneSize(id);
  return {
    width: width / FINE, height: height / FINE, floor: 0, eyes: [],
    lights: lights.filter(([, , , , , kind]) => kind !== 'storm').map(([x, y, reach, color, power, kind]) => ({ x: x / FINE, y: y / FINE, z: NEAR / FINE, reach: reach / FINE, color: rgb(color), power, flame: kind === 'flame' })),
    flames: flames.map(([x, y, big]) => [x / FINE, y / FINE, big]),
  };
}

async function loadPainted(id: string): Promise<RoomArt> {
  const paint = await createImageBitmap(await (await fetch(sceneUrl(id))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const flat = new OffscreenCanvas(paint.width, paint.height), ctx = flat.getContext('2d')!;
  // Every spot of it looks at whoever looks at it.
  ctx.fillStyle = 'rgb(128, 128, 0)';
  ctx.fillRect(0, 0, paint.width, paint.height);
  return { paint, way: flat.transferToImageBitmap(), floor: 0 };
}

/** The screen opens with its picture and a still of everybody, so what moves them can wait for whatever is small. */
const afterTheRest = (id: string) => loadPicture(sceneUrl(id)).then(quiet);

export interface SceneStageProps {
  id: string;
  people: [who: string, how: Standing][];
}

/** Draws a place again, over its picture, with everybody who stands in it. */
export function SceneStage({ id, people }: SceneStageProps) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<{ painter: Painter; director: Director; sheets: Map<string, { key: string; sheet: SheetOnCard }>; flipped: Map<SheetOnCard, number>; arrived: (what: string) => void; hold: () => void } | null>(null);
  /** Goes up when Windows takes the graphics card away, and everything is drawn anew. */
  const [life, setLife] = useState(0);

  useEffect(() => {
    if (life >= LOSSES) return;
    let raf = 0, gone = false, last = 0;
    const el = box.current!, canvas = document.createElement('canvas');
    const painter = openPainter(canvas);
    // The picture and the stills are there already.
    if (!painter) return;
    canvas.addEventListener('webglcontextlost', () => !gone && setLife((n) => n + 1));
    el.prepend(canvas);
    const [width, height] = sceneSize(id), painted = !roomPlan(id);
    const director = new Director(planOf(id), window.matchMedia('(prefers-reduced-motion: reduce)').matches, painted ? 1 : lightAt(Number(/\d+/.exec(id)?.[0] ?? 1)));
    const flipped = new Map<SheetOnCard, number>();
    painter.resize(width, height);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (last && now - last < PACE) return;
      const picture = director.tick(last ? now - last : 0, 1, width, height);
      for (const f of picture.figures) {
        const middle = flipped.get(f.sheet);
        if (middle === undefined) continue;
        Object.assign(f, { flip: true, x: 2 * middle - f.x - f.from[2] });
        if (f.shadow) f.shadow.x = 2 * middle - f.shadow.x;
      }
      painter.draw({ ...picture, corner: [0, 0], dim: 1, air: painted ? AS_PAINTED : picture.air });
      if (!last) el.dataset.ready = '';
      last = now;
    };
    const missing = new Set(['room', 'cast']);
    const arrived = (what: string) => {
      missing.delete(what);
      if (!missing.size && !gone && !raf) raf = requestAnimationFrame(loop);
    };
    /** Somebody isn't here yet, or can't come. A stage without them would only hide their still. */
    const hold = () => {
      missing.add('cast');
      cancelAnimationFrame(raf);
      raf = last = 0;
      delete el.dataset.ready;
    };
    stage.current = { painter, director, sheets: new Map(), flipped, arrived, hold };
    const load = () => (painted ? loadPainted(id) : loadRoom(id));
    void afterTheRest(id).then(load).catch(load).then((art) => {
      if (gone) return;
      painter.setRoom(art);
      arrived('room');
    }, () => {});
    return () => { gone = true; cancelAnimationFrame(raf); painter.dispose(); canvas.remove(); delete el.dataset.ready; stage.current = null; };
  }, [id, life]);

  const cast = JSON.stringify(people);
  useEffect(() => {
    let gone = false;
    const now = stage.current, wanted = JSON.parse(cast) as typeof people;
    if (!now) return;
    for (const [who, { sheet }] of [...now.sheets])
      if (!wanted.some(([id]) => id === who)) {
        now.director.actors.delete(who);
        now.sheets.delete(who);
        now.painter.forget(sheet);
      }
    if (wanted.some(([who]) => !now.sheets.has(who))) now.hold();
    void Promise.all(wanted.map(async ([who, { outfit, x, y, hero, flip, down, glow }]) => {
      const key = JSON.stringify(outfit), old = now.sheets.get(who);
      if (old?.key !== key) {
        await afterTheRest(id);
        const figure = await patiently(() => loadFigure(outfit));
        if (gone || stage.current !== now) return;
        const sheet = now.painter.sheet(figure.color, figure.way);
        now.sheets.set(who, { key, sheet });
        if (now.director.actors.has(who)) now.director.dress(who, { figure, sheet, weapon: '', ...lightOf(outfit) });
        else now.director.add({ id: who, figure, sheet, weapon: '', x: 0, ground: 0, wide: 60, side: hero ? 1 : -1, ...lightOf(outfit), bones: false });
        if (old) now.painter.forget(old.sheet);
      }
      const { sheet } = now.sheets.get(who)!;
      Object.assign(now.director.actors.get(who)!, { x: x / FINE, ground: y / FINE });
      // Only heroes know how. Everybody else goes on as in a fight.
      now.director.setIdle(who, 'stand');
      if (flip) now.flipped.set(sheet, x);
      else now.flipped.delete(sheet);
      if (down) now.director.lie(who);
      if (glow) now.director.heed(who, null);
    })).then(() => !gone && now.arrived('cast'), () => !gone && now.hold());
    return () => { gone = true; };
  }, [cast, id, life]);

  return <div ref={box} className="scene-stage" aria-hidden="true" />;
}
