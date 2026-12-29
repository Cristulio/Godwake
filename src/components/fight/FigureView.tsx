import { useEffect, useRef } from 'react';
import { wholePixel } from '../ui/pixels';
import { Director } from './director';
import { loadFigure } from './figures';
import { Painter } from './painter';
import { loadRoom, roomPlan } from './rooms';
import { gainOf, type Outfit } from './wardrobe';

const ROOM = 'ch1-combat';

/** Someone standing in a corner of the cells, breathing, dressed as asked. */
export function FigureView({ outfit, width, height }: { outfit: Outfit; width: number; height: number }) {
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(outfit);
  useEffect(() => {
    let raf = 0, gone = false, last = 0;
    const canvas = document.createElement('canvas');
    const cell = wholePixel(3);
    Object.assign(canvas.style, { width: `${width * cell}px`, height: `${height * cell}px`, imageRendering: 'pixelated' });
    box.current!.prepend(canvas);
    const painter = new Painter(canvas);
    painter.resize(width, height);
    const plan = roomPlan(ROOM)!;
    const director = new Director(plan);
    const worn = JSON.parse(key) as Outfit;
    void Promise.all([loadRoom(ROOM), loadFigure(worn)]).then(([art, figure]) => {
      if (gone) return;
      painter.setRoom(art);
      director.add({ id: 'who', figure, sheet: painter.sheet(figure.color, figure.way), weapon: '', x: plan.width / 2, ground: plan.height - Math.max(6, Math.round((height - 92) / 2)), side: 1, wide: 60, gain: gainOf(worn), bones: false });
      const loop = (now: number) => {
        painter.draw(director.tick(last ? now - last : 0, 1, width, height));
        last = now;
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    return () => { gone = true; cancelAnimationFrame(raf); painter.dispose(); canvas.remove(); };
  }, [key, width, height]);
  return <div ref={box} className="figure-view" aria-hidden="true" />;
}
