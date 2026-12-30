import { describe, expect, it } from 'vitest';
import { listItems } from '../../content/items';
import { listMonsters } from '../../content/monsters';
import { equipDenialReason } from '../../engine/character/equip';
import * as CHAPTER_1 from '../../engine/delve/chapter1Pools';
import type { ClassId } from '../../schemas/ids';
import { makeHero } from '../../test/fight';
import type { Frame } from './figures';
import { foeOutfit, heroOutfit, type Outfit } from './wardrobe';

const BOOKS = import.meta.glob<{ pieces: Record<string, unknown>; moves: Record<string, { frames: Frame[] }> }>('../../assets/figures/*/figure.json', { import: 'default', eager: true });

describe('the trail of a swing', () => {
  // Rendering the pieces in groups once lost all of them but one.
  it.each(['longsword', 'greatsword', 'headsman'])('is known for the %s in every blow', (itemId) => {
    const hero = makeHero('fighter', 3), { pieces } = heroOutfit({ ...hero, equipped: { ...hero.equipped, mainHand: { itemId }, offHand: null } });
    const weapon = pieces.find((p) => p.startsWith('main-'))!;
    for (const move of ['attack', 'sweep']) expect(BOOKS['../../assets/figures/fighter/figure.json'].moves[move].frames.every((f) => f.blade?.[weapon]?.length === 4)).toBe(true);
  });
});

describe('nobody asks for a drawing that was never made', () => {
  const missing = ({ name, pieces }: Outfit) => { const book = BOOKS[`../../assets/figures/${name}/figure.json`]; return book ? pieces.filter((p) => !(p in book.pieces)) : [`all of ${name}`]; };

  it.each<ClassId>(['fighter', 'wizard', 'rogue', 'barbarian', 'ranger', 'druid', 'monk', 'bard', 'paladin'])('the %s, with anything they can hold', (id) => {
    const hero = makeHero(id, 3), can = listItems().filter((i) => equipDenialReason(hero, i.id) === null).map((i) => ({ itemId: i.id }));
    for (const mainHand of [null, ...can]) expect(missing(heroOutfit({ ...hero, equipped: { ...hero.equipped, mainHand, offHand: null } })), mainHand?.itemId).toEqual([]);
    for (const offHand of can) expect(missing(heroOutfit({ ...hero, equipped: { ...hero.equipped, offHand } })), offHand.itemId).toEqual([]);
    expect(missing(heroOutfit({ ...hero, resources: { ...hero.resources, wildShapeRoundsRemaining: 3 } }))).toEqual([]);
  });

  it('chapter 1 has a body for everybody it can send', () => {
    const sent = Object.values(CHAPTER_1).flat().flatMap((e) => e.monsters.map((m) => m.defId));
    expect(sent.length).toBeGreaterThan(20);
    expect([...new Set(sent)].filter((id) => foeOutfit(id) === null)).toEqual([]);
  });

  it('every enemy with a body', () => {
    expect(listMonsters().flatMap((m) => { const outfit = foeOutfit(m.id); return outfit ? missing(outfit) : []; })).toEqual([]);
  });
});
