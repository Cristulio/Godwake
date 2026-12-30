import { useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { pageSize, screenRatio } from './pixels';

interface VistaProps {
  picture: string;
  /** Size of the picture, and the point of it that has to stay in the window, from 0 to 1. */
  width: number;
  height: number;
  focus: [x: number, y: number];
  children?: ReactNode;
}

/** A painting that fills the window, a whole number of screen pixels to each of its own. */
export function Vista({ picture, width, height, focus: [fx, fy], children }: VistaProps) {
  const [box, setBox] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    const fit = () => {
      const page = pageSize(), ratio = screenRatio(), dot = Math.max(1, Math.ceil(Math.max((page.width * ratio) / width, (page.height * ratio) / height) - 0.01)) / ratio;
      const [w, h] = [width * dot, height * dot], place = (size: number, room: number, at: number) => Math.round(Math.min(0, Math.max(room - size, room * at - size * at)) * ratio) / ratio;
      setBox({ width: w, height: h, left: place(w, page.width, fx), top: place(h, page.height, fy) });
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [width, height, fx, fy]);
  return (
    <div className="vista" aria-hidden="true">
      <div style={box}>
        <img src={picture} alt="" draggable={false} />
        {children}
      </div>
    </div>
  );
}
