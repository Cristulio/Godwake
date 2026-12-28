import BOOK from '../../assets/rooms/rooms.json';
import type { LightSpot, Rgb, RoomArt } from './painter';

const PICTURES = import.meta.glob<string>('../../assets/rooms/*.webp', { query: '?url', import: 'default', eager: true });

export interface RoomPlan {
  width: number;
  height: number;
  floor: number;
  ramps: Rgb[][];
  lights: (LightSpot & { flame: boolean })[];
  /** x, y of the base, and 1 for a big one. */
  flames: [number, number, number][];
  eyes: [number, number][];
}

const PLANS = BOOK as unknown as Record<string, RoomPlan>;

export const roomPlan = (id: string): RoomPlan | null => PLANS[id] ?? null;

const bitmap = async (url: string) => createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });

export async function loadRoom(id: string): Promise<RoomArt> {
  const [what, way] = await Promise.all(['what', 'way'].map((n) => bitmap(PICTURES[`../../assets/rooms/${id}.${n}.webp`])));
  return { what, way, ramps: PLANS[id].ramps, floor: PLANS[id].floor };
}
