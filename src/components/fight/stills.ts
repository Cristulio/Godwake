import SIZES from '../../assets/stills/stills.json';
import { foeOutfit } from './wardrobe';

const PICTURES = import.meta.glob<string>('../../assets/stills/*.webp', { eager: true, query: '?url', import: 'default' });

export interface Still {
  url: string;
  width: number;
  height: number;
  /** The middle of the head. */
  head: [x: number, y: number];
  /** The spot of the floor they stand on. */
  feet: [x: number, y: number];
}

export const stillUrls = (): string[] => Object.values(PICTURES);

/** A picture of somebody as they are in the new fights. `id`: `hero-` and the class, or the creature's. Null for whoever has no body yet. */
export function stillOf(id: string): Still | null {
  const name = id.startsWith('hero-') ? id.slice(5) : foeOutfit(id)?.name, size = (SIZES as Record<string, number[]>)[name ?? ''];
  return size ? { url: PICTURES[`../../assets/stills/${name}.webp`], width: size[0], height: size[1], head: [size[2], size[3]], feet: [size[4], size[5]] } : null;
}
