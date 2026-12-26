import { describe, it, expect } from 'vitest';
import { TUTORIALS, CLASS_TUTORIALS, STANDALONE_TUTORIALS, getTutorial } from './tutorials';
import { FEATURE_IDS } from '../engine/progression/unlocks';

describe('tutorial registry', () => {
  it('authors exactly one card per gated feature', () => {
    expect(Object.keys(TUTORIALS).sort()).toEqual([...FEATURE_IDS].sort());
  });

  it('every card has a title and a body', () => {
    for (const card of [...Object.values(TUTORIALS), ...Object.values(CLASS_TUTORIALS), ...Object.values(STANDALONE_TUTORIALS)]) {
      expect(card.title.length).toBeGreaterThan(0);
      expect(card.body.length).toBeGreaterThan(0);
    }
  });

  it('getTutorial resolves a known id and returns undefined for an unknown one', () => {
    expect(getTutorial('legendaries')).toBe(TUTORIALS.legendaries);
    expect(getTutorial('not-a-feature')).toBeUndefined();
  });
});
