import { describe, expect, it } from 'vitest';
import type { MonsterCombatant } from '../../types/combat';
import { FIELD_HEIGHT, FIELD_WIDTH, FIELD_WIDTH_COMPACT, PIXEL, heroX, layoutMonsterSprites, stageSize } from './battlefieldLayout';

function foe(id: string, defId: string, hp = 10): MonsterCombatant {
  return { id, kind: 'monster', instance: { defId, hp: { current: hp, max: 10, temp: 0 } } } as unknown as MonsterCombatant;
}
const crowd = ['drow-warrior', 'drow-crossbowman', 'spider-broodmother', 'driderling', 'driderling', 'shadow'].map((d, i) => foe(`m${i}`, d));

describe('layoutMonsterSprites', () => {
  it.each([FIELD_WIDTH, FIELD_WIDTH_COMPACT])('keeps a crowd on the board and off the hero at width %i', (width) => {
    for (const slot of layoutMonsterSprites(crowd, width)) {
      expect(slot.x).toBeLessThan(width);
      expect(slot.x).toBeGreaterThan(heroX(width) + 60);
    }
  });

  it('never lets two nameplates overlap', () => {
    const slots = layoutMonsterSprites(crowd);
    for (let i = 1; i < slots.length; i++) {
      expect(slots[i - 1].x - slots[i].x).toBeGreaterThanOrEqual((slots[i - 1].plate + slots[i].plate) / 2);
    }
  });

  it('leaves survivors where they stood when one falls', () => {
    const before = layoutMonsterSprites([foe('a', 'goblin'), foe('b', 'goblin'), foe('c', 'goblin')]);
    const after = layoutMonsterSprites([foe('a', 'goblin'), foe('b', 'goblin', 0), foe('c', 'goblin')]);
    const x = (slots: typeof before, id: string) => slots.find((s) => s.combatant.id === id)?.x;
    expect(x(after, 'a')).toBe(x(before, 'a'));
    expect(x(after, 'c')).toBe(x(before, 'c'));
  });

  it('gives a fallen place away once the crowd needs it', () => {
    const slots = layoutMonsterSprites([foe('dead', 'goblin', 0), ...crowd]);
    expect(slots.some((s) => s.combatant.id === 'dead')).toBe(false);
  });
});

describe('stageSize', () => {
  const WINDOWS: [number, number, number][] = [
    [1280, 720, 1], [1280, 800, 1], [1366, 768, 1], [1440, 840, 1], [1440, 900, 1], [1920, 950, 1], [1920, 1009, 1], [1920, 1080, 1], [2560, 1440, 1], [3440, 1440, 1],
    [1536, 864, 1.25], [1280, 720, 1.5], [2048, 1152, 1.25], [1707, 960, 1.5], [1920, 1080, 2],
  ];

  it.each(WINDOWS)('draws whole pixels and fits a %i x %i window at %sx', (width, height, ratio) => {
    const { field, scale, crop } = stageSize(width, height, ratio);
    const cell = scale * PIXEL * ratio;
    expect(cell).toBeCloseTo(Math.round(cell), 6);
    expect(field * scale).toBeLessThanOrEqual(width);
    expect((FIELD_HEIGHT - crop) * scale).toBeLessThanOrEqual(height - 236);
    expect(crop % PIXEL).toBe(0);
    expect(crop).toBeLessThanOrEqual(44);
  });

  it('shows the whole room when there is space', () => {
    expect(stageSize(1920, 950, 1)).toEqual({ field: FIELD_WIDTH, scale: 1.5, crop: 0 });
  });

  it('gives up a little ceiling for a bigger picture', () => {
    expect(stageSize(1280, 800, 1)).toEqual({ field: FIELD_WIDTH, scale: 1.5, crop: 44 });
  });
});
