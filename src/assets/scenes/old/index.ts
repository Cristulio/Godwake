import lights from './lights.json';

/** A light that moves: x, y and radius in pixels of the room, color, and how it behaves. */
export type OldLight = [number, number, number, string, string];

const LIGHTS = lights as unknown as Record<string, OldLight[]>;
const URLS = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });

export const OLD_ROOM = { width: 412, height: 210 };
export const oldRoomUrl = (id: string): string => URLS[`./${id}.webp`];
export const oldRoomLights = (id: string): OldLight[] => LIGHTS[id] ?? [];
