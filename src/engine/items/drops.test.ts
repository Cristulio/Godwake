import { describe, it, expect } from 'vitest';
import { createDiceRoller } from '../dice';
import { dropSourceForRoom, hasChest, rollPotionDrop, rollRelicDrop } from './drops';

describe('dropSourceForRoom', () => {
  it('maps combat room kinds and ignores the rest', () => {
    expect(dropSourceForRoom('combat')).toBe('combat');
    expect(dropSourceForRoom('elite')).toBe('elite');
    expect(dropSourceForRoom('boss')).toBe('boss');
    expect(dropSourceForRoom('rest')).toBeNull();
    expect(dropSourceForRoom('shop')).toBeNull();
    expect(dropSourceForRoom('event')).toBeNull();
  });
});

describe('what a win leaves', () => {
  it('a chest after every elite and every boss, and after nothing else', () => {
    expect(['elite', 'boss'].map(hasChest)).toEqual([true, true]);
    expect(['combat', 'rest', 'event', 'shop'].some(hasChest)).toBe(false);
  });

  it('a relic only from elites, about one in three times', () => {
    let found = 0;
    for (let i = 0; i < 2000; i++) {
      if (rollRelicDrop(createDiceRoller(`e-${i}`), 'elite')) found++;
      expect(rollRelicDrop(createDiceRoller(`b-${i}`), 'boss') || rollRelicDrop(createDiceRoller(`c-${i}`), 'combat')).toBe(false);
    }
    expect(found / 2000).toBeGreaterThan(0.31);
    expect(found / 2000).toBeLessThan(0.39);
  });
});

describe('rollPotionDrop', () => {
  const dropsOver = (roomKind: string, n = 2000): string[] =>
    Array.from({ length: n }, (_, i) => rollPotionDrop(createDiceRoller(`pot-${roomKind}-${i}`), roomKind)).filter((id) => id !== null);

  it('never drops from a non-combat room', () => {
    expect([dropsOver('rest', 50), dropsOver('shop', 50)]).toEqual([[], []]);
  });

  it('6 in 10 heal, and the rest are one of the three special ones', () => {
    const all = dropsOver('boss', 6000), share = (id: string) => all.filter((found) => found === id).length / all.length;
    expect(share('potion-of-healing')).toBeCloseTo(0.6, 1);
    for (const id of ['potion-of-strength', 'potion-of-stone', 'potion-of-clarity']) expect(share(id)).toBeCloseTo(0.133, 1);
  });

  it('drops more often from a boss than from a mob', () => {
    expect(dropsOver('boss').length).toBeGreaterThan(dropsOver('combat').length);
  });
});
