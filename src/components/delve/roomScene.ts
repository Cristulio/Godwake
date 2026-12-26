import type { RoomSpec } from '../../types/delve';
import { chapterScene, hasScene } from '../../assets/scenes';

/** The painting a room is played in. */
export function roomScene(room: Pick<RoomSpec, 'kind' | 'chapter'> | undefined): string {
  const chapter = room?.chapter;
  switch (room?.kind) {
    case 'combat':
      return chapterScene(chapter, 'combat');
    case 'elite':
      return chapterScene(chapter, 'elite');
    case 'boss':
      return chapterScene(chapter, 'boss');
    case 'camp':
      return hasScene(`camp-${chapter}`) ? `camp-${chapter}` : 'camp-1';
    case 'shop':
      return 'shop';
    case 'shrine':
      return 'shrine';
    case 'treasure':
      return 'treasure';
    case 'event':
    case 'rest':
      return chapterScene(chapter, 'event');
    default:
      return chapterScene(chapter, 'vista');
  }
}

export interface Spot {
  /** Where the hero's feet go, in scene pixels. */
  x: number;
  y?: number;
  flip?: boolean;
  /** Which part of the painting stays in frame when the window is narrow. */
  focus: number;
}

const SPOTS: Record<string, Spot> = {
  shrine: { x: 142, focus: 0.45 },
  shop: { x: 163, y: 197, focus: 0.49 },
  treasure: { x: 138, focus: 0.45 },
  'ch1-event': { x: 258, focus: 0.86 },
  'ch2-event': { x: 216, focus: 0.8 },
  'ch3-event': { x: 104, focus: 0.18 },
  'ch4-event': { x: 172, focus: 0.5 },
  'ch5-event': { x: 246, y: 190, focus: 0.84 },
  'ch6-event': { x: 196, y: 196, focus: 0.62 },
  'ch7-event': { x: 142, focus: 0.45 },
  'ch8-event': { x: 158, focus: 0.45 },
  'ch9-event': { x: 142, flip: true, focus: 0.1 },
  'ch10-event': { x: 148, y: 194, focus: 0.45 },
  'ch11-event': { x: 152, focus: 0.45 },
  'ch12-event': { x: 152, focus: 0.45 },
  'ch13-event': { x: 190, focus: 0.5 },
  'ch14-event': { x: 158, y: 188, focus: 0.45 },
};

export function sceneSpot(id: string): Spot {
  if (SPOTS[id]) return SPOTS[id];
  if (id.startsWith('camp-')) return { x: 164, focus: 0.46 };
  if (id.endsWith('-vista')) return { x: 120, y: 200, focus: 0.35 };
  return { x: 150, focus: 0.48 };
}
