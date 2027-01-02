import { describe, expect, it } from 'vitest';
import { sceneUrl } from '../assets/scenes';
import { oldRoomUrl } from '../assets/scenes/old';
import type { RoomSpec } from '../types/delve';
import { artAhead } from './useArtAhead';

const at = (chapter: number) => ({ rooms: [{ id: 'a', kind: 'combat', chapter } as RoomSpec], currentRoomIdx: 0 });

describe('artAhead', () => {
  it('has the rooms of the old fights of this chapter and the next', () => {
    const ahead = artAhead(at(3));
    for (const room of ['ch3-combat', 'ch3-elite', 'ch3-boss', 'ch4-combat', 'ch4-elite', 'ch4-boss']) expect(ahead, room).toContain(oldRoomUrl(room));
  });

  it('has every place a road can lead to', () => {
    expect(['shop', 'shrine', 'treasure', 'fallen'].filter((id) => !artAhead(at(1)).includes(sceneUrl(id)))).toEqual([]);
  });

  it('has the throne only for whoever can choose how hard it hits', () => {
    expect(artAhead(null, 3)).not.toContain(sceneUrl('end-throne'));
    expect(artAhead(null, 3, true)).toContain(sceneUrl('end-throne'));
  });
});
