import { describe, expect, it } from 'vitest';
import type { MonsterCombatant } from '../../types/combat';
import { FIELD_WIDTH, FIELD_WIDTH_COMPACT, heroX, layoutMonsterSprites } from './battlefieldLayout';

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
