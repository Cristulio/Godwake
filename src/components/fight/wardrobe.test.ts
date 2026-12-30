import { describe, expect, it } from 'vitest';
import { makeHero } from '../../test/fight';
import type { Frame } from './figures';
import { heroOutfit } from './wardrobe';

const BOOKS = import.meta.glob<{ moves: Record<string, { frames: Frame[] }> }>('../../assets/figures/*/figure.json', { import: 'default', eager: true });

describe('the trail of a swing', () => {
  // Rendering the pieces in groups once lost all of them but one.
  it.each(['longsword', 'greatsword', 'headsman'])('is known for the %s in every blow', (itemId) => {
    const hero = makeHero('fighter', 3), { pieces } = heroOutfit({ ...hero, equipped: { ...hero.equipped, mainHand: { itemId }, offHand: null } })!;
    const weapon = pieces.find((p) => p.startsWith('main-'))!;
    for (const move of ['attack', 'sweep']) expect(BOOKS['../../assets/figures/fighter/figure.json'].moves[move].frames.every((f) => f.blade?.[weapon]?.length === 4)).toBe(true);
  });
});
