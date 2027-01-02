import { describe, expect, it } from 'vitest';
import { stillUrls } from './stills';

describe('the stills', () => {
  // `python tools/figures/stills.py` makes them.
  it('has one of every figure', () => {
    const figures = Object.keys(import.meta.glob('../../assets/figures/*/figure.json')).map((f) => f.split('/').at(-2));
    const stills = Object.keys(import.meta.glob('../../assets/stills/*.webp')).map((f) => f.split('/').at(-1)!.slice(0, -5));
    expect([...stills].sort()).toEqual([...figures].sort());
    expect(stillUrls()).toHaveLength(figures.length);
  });
});
