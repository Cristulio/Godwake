import SIZES from '../../assets/stills/stills.json';
import { CastSprite } from '../combat/CastSprite';
import { foeOutfit } from './wardrobe';

const STILLS = import.meta.glob<string>('../../assets/stills/*.webp', { eager: true, query: '?url', import: 'default' });
/** Page units to each pixel of a figure when only the head is shown. */
const CLOSE = 1.6;

const nameOf = (id: string) => (id.startsWith('hero-') ? id.slice(5) : foeOutfit(id)?.name) ?? '';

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

/** A still of somebody as they are in the new fights. Whoever has no body yet is shown as the old ones draw them. */
export function Likeness({ id, label, face, fit = [face!, face!], className = '' }: LikenessProps) {
  const name = nameOf(id), size = (SIZES as Record<string, number[]>)[name];
  if (!size) return <CastSprite id={id} label={label} face={face} fit={face ? undefined : fit} className={className} />;
  const [width, height, headX, headY] = size, [boxWidth, boxHeight] = fit, scale = face ? CLOSE : Math.min(boxWidth / width, boxHeight / height, 1);
  const place = face ? { left: face / 2 - headX * scale, top: face / 2 - headY * scale } : { left: (boxWidth - width * scale) / 2, top: boxHeight - height * scale };
  return (
    <span role="img" aria-label={label} className={`cast-crop ${className}`} style={{ width: boxWidth, height: boxHeight }}>
      <img src={STILLS[`../../assets/stills/${name}.webp`]} alt="" draggable={false} className="likeness" style={{ ...place, width: width * scale, height: height * scale }} />
    </span>
  );
}
