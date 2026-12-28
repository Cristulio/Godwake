import manifest from './manifest.json';

/** A light that moves: x, y and radius in scene pixels, colour, and how it behaves. */
export type SceneLight = [number, number, number, string, string];

export const SCENE_W = 412;
export const SCENE_H = 210;

const LIGHTS = manifest as unknown as Record<string, SceneLight[]>;
const URLS = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });

export type SceneKind = 'combat' | 'elite' | 'boss' | 'event' | 'vista';

export function hasScene(id: string): boolean {
  return id in LIGHTS;
}

export function sceneIds(): string[] {
  return Object.keys(LIGHTS);
}

export function sceneUrl(id: string): string {
  return URLS[`./${id}.webp`];
}

export function sceneLights(id: string): SceneLight[] {
  return LIGHTS[id] ?? [];
}

/** The painted place for a chapter; chapters outside the road fall back to the first. */
export function chapterScene(chapter: number | undefined, kind: SceneKind): string {
  const id = `ch${chapter}-${kind}`;
  return hasScene(id) ? id : `ch1-${kind}`;
}

export type Air = 'embers' | 'dust' | 'motes' | 'ash' | 'rain' | 'bubbles' | 'none';

const CHAPTER_AIR: Air[] = [
  'dust', 'dust', 'motes', 'dust', 'motes', 'motes', 'bubbles',
  'ash', 'motes', 'motes', 'embers', 'embers', 'rain', 'embers',
];

const SCENE_AIR: Record<string, Air> = {
  title: 'embers', hub: 'embers', grove: 'motes', shrine: 'dust', shop: 'dust', treasure: 'dust',
  library: 'dust', souls: 'motes', omen: 'ash', fallen: 'dust',
  'intro-0': 'dust', 'intro-1': 'dust', 'intro-3': 'dust', 'intro-4': 'dust', 'intro-5': 'dust', 'intro-7': 'embers',
  'rebirth-0': 'motes', 'rebirth-1': 'motes', 'rebirth-2': 'ash', 'rebirth-3': 'embers', 'rebirth-4': 'rain',
  'end-pit': 'embers', 'end-road': 'embers', 'end-throne': 'embers', 'end-ascend': 'embers', 'end-mortal': 'motes',
};

/** What drifts through the air of a scene. */
export function sceneAir(id: string): Air {
  const m = /^(?:ch|camp-)(\d+)/.exec(id);
  if (m) return CHAPTER_AIR[Number(m[1]) - 1] ?? 'dust';
  return SCENE_AIR[id] ?? 'none';
}
