import { describe, expect, it } from 'vitest';
import { listItems } from '../../content/items';
import { listMonsters } from '../../content/monsters';
import { canWear } from '../../engine/character/equip';
import type { ClassId } from '../../schemas/ids';
import { makeHero } from '../../test/fight';
import type { Frame } from './figures';
import { foeOutfit, heroOutfit, type Outfit } from './wardrobe';

const BOOKS = import.meta.glob<{ pieces: Record<string, unknown[]>; moves: Record<string, { at: number; frames: Frame[] }> }>('../../assets/figures/*/figure.json', { import: 'default', eager: true });

describe('the trail of a swing', () => {
  // Rendering the pieces in groups once lost all of them but one.
  it.each(['longsword', 'the-patient-man', 'headsman'])('is known for the %s in every blow', (itemId) => {
    const hero = makeHero('fighter', 3), { pieces } = heroOutfit({ ...hero, equipped: { ...hero.equipped, mainHand: { itemId }, offHand: null } });
    const weapon = pieces.find((p) => p.startsWith('main-'))!;
    for (const move of ['attack', 'sweep']) expect(BOOKS['../../assets/figures/fighter/figure.json'].moves[move].frames.every((f) => f.blade?.[weapon]?.length === 4)).toBe(true);
  });
});

// `python tools/figures/build.py --move stand` makes it. Without it a hero sits by the fire ready to strike.
it.each(['fighter', 'wizard', 'rogue', 'barbarian', 'ranger', 'druid', 'monk', 'bard', 'paladin'])('the %s can stand at ease, whatever they hold', (id) => {
  const { moves, pieces } = BOOKS[`../../assets/figures/${id}/figure.json`], { at, frames } = moves.stand ?? { at: 0, frames: [] };
  expect(frames.length).toBeGreaterThan(0);
  const all = Object.values(moves), before = all.filter((m) => m.at < at).reduce((n, m) => n + m.frames.length, 0), every = all.reduce((n, m) => n + m.frames.length, 0);
  expect(at).toBe(before);
  for (const [piece, spots] of Object.entries(pieces)) expect([spots.length, spots.slice(at, at + frames.length).filter(Boolean).length], piece).toEqual([every, frames.length]);
});

describe('nobody asks for a drawing that was never made', () => {
  const missing = ({ name, pieces }: Outfit) => { const book = BOOKS[`../../assets/figures/${name}/figure.json`]; return book ? pieces.filter((p) => !(p in book.pieces)) : [`all of ${name}`]; };

  it.each<ClassId>(['fighter', 'wizard', 'rogue', 'barbarian', 'ranger', 'druid', 'monk', 'bard', 'paladin'])('the %s, with anything they can hold', (id) => {
    const hero = makeHero(id, 3), can = listItems().filter((i) => canWear(hero, i.id)).map((i) => ({ itemId: i.id }));
    for (const mainHand of [null, ...can]) expect(missing(heroOutfit({ ...hero, equipped: { ...hero.equipped, mainHand, offHand: null } })), mainHand?.itemId).toEqual([]);
    for (const offHand of can) expect(missing(heroOutfit({ ...hero, equipped: { ...hero.equipped, offHand } })), offHand.itemId).toEqual([]);
    expect(missing(heroOutfit({ ...hero, resources: { ...hero.resources, wildShapeRoundsRemaining: 3 } }))).toEqual([]);
  });

  it('every enemy of the game', () => {
    expect(listMonsters().length).toBeGreaterThan(130);
    expect(listMonsters().filter((m) => foeOutfit(m.id) === null).map((m) => m.id)).toEqual([]);
  });

  it('every enemy with a body', () => {
    expect(listMonsters().flatMap((m) => { const outfit = foeOutfit(m.id); return outfit ? missing(outfit) : []; })).toEqual([]);
  });
});
