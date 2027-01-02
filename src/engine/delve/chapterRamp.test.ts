import { describe, it, expect } from 'vitest';
import { chapterRamp } from './chapterRamp';

describe('chapterRamp', () => {
  it('is a little softer in chapter 1', () => {
    expect(chapterRamp(1, 'fighter')).toEqual({ hpMult: 0.9, damageMult: 0.75 });
  });

  it('is exactly neutral (1.0/1.0) from chapter 2 through 4: the early grind never moves', () => {
    for (const ch of [2, 3, 4]) {
      const r = chapterRamp(ch, 'fighter');
      expect(r.hpMult).toBe(1);
      expect(r.damageMult).toBe(1);
    }
  });

  it('treats non-positive / non-finite chapters as neutral', () => {
    for (const ch of [0, -1, NaN, Infinity, -Infinity]) {
      const r = chapterRamp(ch, 'fighter');
      expect(r.hpMult).toBe(1);
      expect(r.damageMult).toBe(1);
    }
  });

  it('grows past chapter 4 — Ch5 already carries a ramp on both axes', () => {
    const r = chapterRamp(5, 'fighter');
    expect(r.hpMult).toBeGreaterThan(1);
    expect(r.damageMult).toBeGreaterThan(1);
  });

  it('climbs at the pace of each hero from chapter 5 on, in health and not in damage', () => {
    const at = (chapter: number) => (['paladin', 'fighter', 'bard', 'wizard'] as const).map((hero) => chapterRamp(chapter, hero));
    expect(new Set(at(4).map((r) => r.hpMult)).size).toBe(1);
    expect(at(12).map((r) => r.hpMult.toFixed(2))).toEqual(['1.99', '2.07', '2.75', '3.89']);
    expect(new Set(at(12).map((r) => r.damageMult)).size).toBe(1);
  });

  it('is monotonic non-decreasing across the whole chain (Ch1→14)', () => {
    for (let ch = 1; ch < 14; ch++) {
      const cur = chapterRamp(ch, 'fighter');
      const next = chapterRamp(ch + 1, 'fighter');
      expect(next.hpMult).toBeGreaterThanOrEqual(cur.hpMult);
      expect(next.damageMult).toBeGreaterThanOrEqual(cur.damageMult);
    }
  });

  it('the Throne of the Slain God kicker (Ch13-14) is strictly steeper than the geometric trend would predict', () => {
    // The per-chapter step from Ch11→12 is pure geometric growth; the step into
    // the ToB act (Ch12→13) must add the kicker on top, so it is a larger jump.
    const geometricStep = chapterRamp(12, 'fighter').hpMult / chapterRamp(11, 'fighter').hpMult;
    const tobStep = chapterRamp(13, 'fighter').hpMult / chapterRamp(12, 'fighter').hpMult;
    expect(tobStep).toBeGreaterThan(geometricStep);
  });

  it('clamps to a sane band so a stray chapter index can never produce a degenerate fight', () => {
    const r = chapterRamp(9999, 'fighter');
    expect(r.hpMult).toBeLessThanOrEqual(9);
    expect(r.damageMult).toBeLessThanOrEqual(5);
    expect(r.hpMult).toBeGreaterThanOrEqual(1);
    expect(r.damageMult).toBeGreaterThanOrEqual(1);
  });

  it('the deepest real chapter (Ch14) stays inside the clamp band', () => {
    const r = chapterRamp(14, 'fighter');
    expect(r.hpMult).toBeGreaterThan(chapterRamp(13, 'fighter').hpMult);
    expect(r.hpMult).toBeLessThan(5);
    expect(r.damageMult).toBeLessThan(5);
  });
});
