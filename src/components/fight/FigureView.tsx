import { useEffect, useRef, useState, type ReactNode } from 'react';
import { wholePixel } from '../ui/pixels';
import { Director, SOLE } from './director';
import { loadFigure } from './figures';
import { FINE, FRONT } from './places';
import { openPainter } from './openPainter';
import { loadRoom, roomPlan } from './rooms';
import { lightOf, type Outfit } from './wardrobe';

const ROOM = 'ch1-combat';

/** Someone standing in a corner of the cells, breathing, dressed as asked. `lit`: the light falls on them. The size is in small pixels of the interface. `instead`: what to show when the graphics card fails. */
export function FigureView({ outfit, width, height, lit = false, instead }: { outfit: Outfit; width: number; height: number; lit?: boolean; instead?: ReactNode }) {
  const [broken, setBroken] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(outfit);
  const stage = useRef<Director>(null);
  useEffect(() => stage.current?.heed(lit ? 'who' : null, null), [lit]);
  useEffect(() => {
    if (broken) return;
    let raf = 0, gone = false, last = 0;
    const canvas = document.createElement('canvas'), painter = openPainter(canvas);
    if (!painter) {
      setBroken(true);
      return;
    }
    canvas.addEventListener('webglcontextlost', () => !gone && setBroken(true));
    const cell = wholePixel(2), [w, h] = [width, height].map((n) => Math.round((n * wholePixel(3)) / cell));
    Object.assign(canvas.style, { width: `${w * cell}px`, height: `${h * cell}px`, imageRendering: 'pixelated' });
    box.current!.prepend(canvas);
    painter.resize(w, h);
    const plan = roomPlan(ROOM)!;
    const director = new Director(plan);
    let under = 0;
    stage.current = director;
    const worn = JSON.parse(key) as Outfit;
    void Promise.all([loadRoom(ROOM), loadFigure(worn)]).then(([art, figure]) => {
      if (gone) return;
      painter.setRoom(art);
      // In the middle, unless what they hold up would leave the picture.
      const { idle, stand = idle } = figure.book.moves;
      const tall = SOLE * FINE - Math.min(...stand.frames.map((_, k) => (figure.spots[stand.at + k] || [0, 0, 0, 0, 0, SOLE * FINE])[5]));
      under = Math.max(6, Math.min(Math.round((h - 96 * FINE) / 2), Math.round(h - tall - 5)));
      director.add({ id: 'who', figure, sheet: painter.sheet(figure.color, figure.way), weapon: '', x: plan.width / 2, ground: FRONT, side: 1, wide: 60, ...lightOf(worn), bones: false });
      director.setIdle('who', 'stand');
      const loop = (now: number) => {
        const picture = director.tick(last ? now - last : 0, 1, w, h);
        picture.corner[1] = Math.round(FRONT * FINE) - h + under;
        painter.draw(picture);
        if (!last) box.current!.dataset.ready = '';
        last = now;
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    return () => { gone = true; cancelAnimationFrame(raf); painter.dispose(); canvas.remove(); };
  }, [key, width, height, broken]);
  return broken ? instead : <div ref={box} className="figure-view" aria-hidden="true" />;
}
