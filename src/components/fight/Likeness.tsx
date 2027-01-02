import { CastSprite } from '../combat/CastSprite';
import { stillOf } from './stills';

/** Page units to each pixel of a figure when only the head is shown. */
const CLOSE = 1.6;

interface LikenessProps {
  /** `hero-` and the class, or the creature's id. */
  id: string;
  label: string;
  /** Show only the head, in a square this wide. */
  face?: number;
  /** Or the whole body, standing at the bottom of a box this wide and tall. */
  fit?: [width: number, height: number];
  className?: string;
}

/** Somebody as they are in the new fights. Whoever has no body yet is shown as the old ones draw them. */
export function Likeness({ id, label, face, fit = [face!, face!], className = '' }: LikenessProps) {
  const still = stillOf(id);
  if (!still) return <CastSprite id={id} label={label} face={face} fit={face ? undefined : fit} className={className} />;
  const { width, height, head } = still, [boxWidth, boxHeight] = fit, scale = face ? CLOSE : Math.min(boxWidth / width, boxHeight / height, 1);
  const place = face ? { left: face / 2 - head[0] * scale, top: face / 2 - head[1] * scale } : { left: (boxWidth - width * scale) / 2, top: boxHeight - height * scale };
  return (
    <span role="img" aria-label={label} className={`cast-crop ${className}`} style={{ width: boxWidth, height: boxHeight }}>
      <img src={still.url} alt="" draggable={false} className="likeness" style={{ ...place, width: width * scale, height: height * scale }} />
    </span>
  );
}
