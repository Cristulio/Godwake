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
  function dropsOver(roomKind: string, chapter: number, n = 800): string[] {
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      const id = rollPotionDrop(createDiceRoller(`pot-${roomKind}-${chapter}-${i}`), roomKind, chapter);
      if (id) out.push(id);
    }
    return out;
  }

  it('never drops from a non-combat room', () => {
    for (let i = 0; i < 20; i++) {
      expect(rollPotionDrop(createDiceRoller(`pr-${i}`), 'rest', 9)).toBeNull();
      expect(rollPotionDrop(createDiceRoller(`ps-${i}`), 'shop', 9)).toBeNull();
    }
  });

  it('only drops healing draughts the chapter already stocks — the CONSUMABLE_CHAPTER_GATE gate', () => {
    // Ch1: the basic potion only (no Greater before its gate, no buffs ever).
    expect(new Set(dropsOver('boss', 1))).toEqual(new Set(['potion-of-healing']));
    // Ch7: mid rungs reachable, deep rungs still gated.
    const ch7 = new Set(dropsOver('boss', 7));
    expect(ch7.has('potion-of-superior-healing')).toBe(false);
    expect(ch7.has('potion-of-vigor')).toBe(false);
    // Ch11+: the full heal ladder is in the pool.
    const ch11 = new Set(dropsOver('boss', 11, 2000));
    expect(ch11.has('potion-of-superior-healing')).toBe(true);
    expect(ch11.has('potion-of-vigor')).toBe(true);
  });

  it('never drops the buff consumables — Elixir of Iron / Oil of Sharpness stay a pure gold sink', () => {
    const all = dropsOver('boss', 14, 2000);
    expect(all).not.toContain('elixir-of-iron');
    expect(all).not.toContain('oil-of-sharpness');
  });

  it('drops more often from a boss than from a mob', () => {
    expect(dropsOver('boss', 6).length).toBeGreaterThan(dropsOver('combat', 6).length);
  });

  it('weights climb toward the deepest rung — a Ch11 drop is usually a deep draught', () => {
    const drops = dropsOver('boss', 11, 2000);
    const basic = drops.filter((id) => id === 'potion-of-healing').length;
    const vigor = drops.filter((id) => id === 'potion-of-vigor').length;
    expect(vigor).toBeGreaterThan(basic);
  });
});
