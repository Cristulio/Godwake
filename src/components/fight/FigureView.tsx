import { useEffect, useRef } from 'react';
import { wholePixel } from '../ui/pixels';
import { Director } from './director';
import { loadFigure } from './figures';
import { FINE, FRONT } from './places';
import { Painter } from './painter';
import { loadRoom, roomPlan } from './rooms';
import { lightOf, type Outfit } from './wardrobe';

const ROOM = 'ch1-combat';

/** Someone standing in a corner of the cells, breathing, dressed as asked. The size is in small pixels of the interface. */
export function FigureView({ outfit, width, height }: { outfit: Outfit; width: number; height: number }) {
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(outfit);
  useEffect(() => {
    let raf = 0, gone = false, last = 0;
    const canvas = document.createElement('canvas');
    const cell = wholePixel(2), [w, h] = [width, height].map((n) => Math.round((n * wholePixel(3)) / cell));
    Object.assign(canvas.style, { width: `${w * cell}px`, height: `${h * cell}px`, imageRendering: 'pixelated' });
    box.current!.prepend(canvas);
    const painter = new Painter(canvas);
    painter.resize(w, h);
    const plan = roomPlan(ROOM)!;
    const director = new Director(plan), under = Math.max(10, Math.round((h - 96 * FINE) / 2));
    const worn = JSON.parse(key) as Outfit;
    void Promise.all([loadRoom(ROOM), loadFigure(worn)]).then(([art, figure]) => {
      if (gone) return;
      painter.setRoom(art);
      director.add({ id: 'who', figure, sheet: painter.sheet(figure.color, figure.way), weapon: '', x: plan.width / 2, ground: FRONT, side: 1, wide: 60, ...lightOf(worn), bones: false });
      const loop = (now: number) => {
        const picture = director.tick(last ? now - last : 0, 1, w, h);
        picture.corner[1] = Math.round(FRONT * FINE) - h + under;
        painter.draw(picture);
        last = now;
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    return () => { gone = true; cancelAnimationFrame(raf); painter.dispose(); canvas.remove(); };
  }, [key, width, height]);
  return <div ref={box} className="figure-view" aria-hidden="true" />;
}
