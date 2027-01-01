import { describe, expect, it } from 'vitest';
import { getClass } from '../../content/classes';
import { listItems } from '../../content/items';
import { makeHero } from '../../test/fight';
import type { Character } from '../../types/character';
import { raise, replacedBy, slotForItem, wear } from './equip';
import { applyLevelUp } from './leveling';

const on = (hero: Character, itemId: string, level = 0): Character => wear(hero, { itemId, level });

describe('the five places', () => {
  it('hold every item that is not a potion', () => {
    const places = new Map<string, number>();
    for (const { id, kind } of listItems()) {
      const slot = slotForItem(id);
      expect(slot === null, id).toBe(kind === 'consumable');
      if (slot) places.set(slot, (places.get(slot) ?? 0) + 1);
    }
    expect([...places.keys()].sort()).toEqual(['armor', 'boots', 'helm', 'mainHand', 'offHand']);
  });
});

describe('putting something on', () => {
  it('takes the place of what was there, and says what that was', () => {
    const fighter = makeHero('fighter', 3);
    expect(replacedBy(fighter, 'old-grudge')).toEqual([fighter.equipped.mainHand]);
    expect(on(fighter, 'old-grudge', 2).equipped.mainHand).toEqual({ itemId: 'old-grudge', level: 2 });
  });

  it('a weapon for both hands takes the shield away too', () => {
    const fighter = makeHero('fighter', 3);
    expect(replacedBy(fighter, 'headsman').map((r) => r.itemId)).toEqual(['longsword', 'shield']);
    expect(on(fighter, 'headsman').equipped.offHand).toBeNull();
    // A bell hangs from the belt.
    const ringing = on(fighter, 'small-bell');
    expect(on(ringing, 'headsman').equipped.offHand?.itemId).toBe('small-bell');
  });

  it('a helm and boots give HP, and take it away when they go', () => {
    const fighter = makeHero('fighter', 3), { max } = fighter.hp;
    const helmed = on(fighter, 'the-tally', 4);
    expect(helmed.hp).toMatchObject({ max: max + 12, current: max + 12 });
    expect(on(helmed, 'the-tally', 1).hp).toMatchObject({ max: max + 3, current: max + 3 });
    const hurt = { ...helmed, hp: { ...helmed.hp, current: 5 } };
    expect(on(hurt, 'blindfold', 1).hp).toMatchObject({ max: max + 3, current: 5 });
    expect(on(hurt, 'early-bird', 2).hp).toMatchObject({ max: max + 18, current: 11 });
  });

  it('does nothing with what is for another hero', () => {
    const wizard = makeHero('wizard', 3);
    expect(on(wizard, 'headsman')).toBe(wizard);
  });
});

describe('the smith', () => {
  it('brings one piece up to the chapter and leaves the rest', () => {
    const fighter = on(makeHero('fighter', 3), 'the-tally', 2);
    const better = raise(fighter, 'helm', 7);
    expect(better.equipped).toEqual({ ...fighter.equipped, helm: { itemId: 'the-tally', level: 7 } });
    expect(better.hp.max).toBe(fighter.hp.max + 15);
    expect(raise(fighter, 'boots', 7)).toBe(fighter);
  });
});

describe('what a school hands out', () => {
  const join = (id: Parameters<typeof makeHero>[0], subclassId: string, before: (hero: Character) => Character = (c) => c) => {
    let hero = before({ ...makeHero(id, 1), subclassId: undefined });
    while (hero.level < 3) hero = applyLevelUp({ ...hero, subclassId: hero.level + 1 >= getClass(id).subclassLevel ? subclassId : undefined });
    return hero.equipped;
  };

  it('a second weapon, or a great axe for each hand, or a shield', () => {
    expect(join('rogue', 'thief').offHand?.itemId).toBe('dagger');
    expect(join('fighter', 'battle-master').offHand?.itemId).toBe('dagger');
    expect(join('ranger', 'blade-dancer')).toMatchObject({ mainHand: { itemId: 'shortsword' }, offHand: { itemId: 'shortsword' } });
    expect(join('barbarian', 'berserker')).toMatchObject({ mainHand: { itemId: 'greataxe' }, offHand: { itemId: 'greataxe' } });
    expect(join('bard', 'valor').offHand?.itemId).toBe('shield');
    expect(join('fighter', 'champion')).toEqual(makeHero('fighter', 1).equipped);
  });

  it('never in place of something with a power', () => {
    expect(join('fighter', 'battle-master', (c) => on(c, 'tollgate', 2)).offHand).toEqual({ itemId: 'tollgate', level: 2 });
  });
});
