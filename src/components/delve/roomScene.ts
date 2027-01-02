import type { RoomSpec } from '../../types/delve';
import { chapterScene, FLOOR_Y, hasScene, sceneBook, sceneSize } from '../../assets/scenes';

/** The painting a room is played in. */
export function roomScene(room: Partial<Pick<RoomSpec, 'kind' | 'chapter'>> | undefined): string {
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
  y: number;
  flip?: boolean;
  /** Which part of the painting stays in frame when the window is narrow. */
  focus: number;
}

/** In the rooms of the fights: far enough from the left for what is written there. */
const IN_A_ROOM = 430;
/** Beside the widest column, in any painting. */
export const FAR_RIGHT = 745;

export function sceneSpot(id: string): Spot {
  const { stand: [x, y] = [IN_A_ROOM, FLOOR_Y], flip } = sceneBook(id);
  return { x, y, flip, focus: x / sceneSize(id)[0] };
}
