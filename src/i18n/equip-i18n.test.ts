import { describe, it, expect } from 'vitest';
import enEquip from './locales/en/equip.json';
import esEquip from './locales/es/equip.json';

const keys = (o: Record<string, unknown>) => Object.keys(o).sort();

describe('equip locale completeness', () => {
  it('en and es have identical key sets', () => {
    expect(keys(esEquip)).toEqual(keys(enEquip));
  });

  it('uses the same placeholders in both', () => {
    const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const [key, en] of Object.entries(enEquip)) {
      expect(holes(esEquip[key as keyof typeof esEquip]), key).toEqual(holes(en));
    }
  });
});
