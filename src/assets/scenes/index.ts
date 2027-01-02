import BOOK from './scenes.json';

/** x, y and reach in pixels of the picture, color, power, and how it behaves. */
export type SceneLight = [x: number, y: number, reach: number, color: string, power: number, kind: 'flame' | 'still' | 'storm'];
export type Air = 'embers' | 'dust' | 'motes' | 'ash' | 'rain' | 'bubbles' | 'none';

interface SceneBook {
  /** Of the picture, when it isn't the usual one. */
  size?: [width: number, height: number];
  /** Shown whole, at any size. The others, like the rooms of the fights, are drawn at a whole number of screen pixels to each of theirs. */
  whole?: boolean;
  lights?: SceneLight[];
  /** x, y of the base, and its size: 1 is a torch. */
  flames?: [number, number, number][];
  /** Where the hero's feet go. */
  stand?: [x: number, y: number];
  /** The hero looks left here. */
  flip?: boolean;
  air?: Air;
}

const SCENES = BOOK as unknown as Record<string, SceneBook>;
const PICTURES = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });
/** The rooms of the fights, lit and small: on the map, and while the room itself loads. */
const SMALL = import.meta.glob<string>('./rooms/*.webp', { eager: true, query: '?url', import: 'default' });

/** The Grove has this many skies, and each death brings the next. */
export const SKIES = 5;

export const SCENE_W = 1246;
export const SCENE_H = 540;
/** The row of the floor where people stand, here and in the fights. */
export const FLOOR_Y = 442;

export type SceneKind = 'combat' | 'elite' | 'boss' | 'event' | 'vista';

const isRoom = (id: string) => `./rooms/${id}.webp` in SMALL;
export const hasScene = (id: string): boolean => id in SCENES || isRoom(id);
export const sceneIds = (): string[] => Object.keys(SCENES);
export const sceneUrl = (id: string): string => PICTURES[`./${id}.webp`] ?? SMALL[`./rooms/${id}.webp`];
export const sceneBook = (id: string): SceneBook => SCENES[id] ?? {};
export const sceneSize = (id: string): [width: number, height: number] => sceneBook(id).size ?? [SCENE_W, SCENE_H];

/** The painted place for a chapter; chapters outside the road fall back to the first. */
export function chapterScene(chapter: number | undefined, kind: SceneKind): string {
  const id = `ch${chapter}-${kind}`;
  return hasScene(id) ? id : `ch1-${kind}`;
}

const CHAPTER_AIR: Air[] = [
  'dust', 'dust', 'motes', 'dust', 'motes', 'motes', 'bubbles',
  'ash', 'motes', 'motes', 'embers', 'embers', 'rain', 'embers',
];

/** What drifts through the air of a scene. */
export function sceneAir(id: string): Air {
  const chapter = /^(?:ch|camp-)(\d+)/.exec(id)?.[1];
  return sceneBook(id).air ?? (chapter ? (CHAPTER_AIR[Number(chapter) - 1] ?? 'dust') : 'none');
}
