import BOOK from '../../assets/rooms/rooms.json';
import type { LightSpot, RoomArt } from './painter';
import { FINE } from './places';

const PICTURES = import.meta.glob<string>('../../assets/rooms/*.webp', { query: '?url', import: 'default', eager: true });

/** In steps. The file has it in pixels of the picture. */
export interface RoomPlan {
  width: number;
  height: number;
  floor: number;
  lights: (LightSpot & { flame: boolean })[];
  /** x, y of the base, and its size: 1 is a torch. */
  flames: [number, number, number][];
  eyes: [number, number][];
}

const inSteps = (p: RoomPlan): RoomPlan => ({
  width: p.width / FINE, height: p.height / FINE, floor: p.floor / FINE,
  lights: p.lights.map((l) => ({ ...l, x: l.x / FINE, y: l.y / FINE, z: l.z / FINE, reach: l.reach / FINE })),
  flames: p.flames.map(([x, y, big]) => [x / FINE, y / FINE, big]),
  eyes: p.eyes.map(([x, y]) => [x / FINE, y / FINE]),
});
const PLANS = Object.fromEntries(Object.entries(BOOK as unknown as Record<string, RoomPlan>).map(([id, p]) => [id, inSteps(p)]));

export const roomPlan = (id: string): RoomPlan | null => PLANS[id] ?? null;

/** Each chapter is a little further down, and a little darker. */
export const lightAt = (chapter: number) => Math.max(0.6, 1 - 0.03 * (chapter - 1));

const bitmap = async (url: string) => createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });

export async function loadRoom(id: string): Promise<RoomArt> {
  const [paint, way] = await Promise.all(['paint', 'way'].map((n) => bitmap(PICTURES[`../../assets/rooms/${id}.${n}.webp`])));
  return { paint, way, floor: PLANS[id].floor * FINE };
}
