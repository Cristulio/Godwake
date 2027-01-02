import { describe, expect, it } from 'vitest';
import { wear } from '../../engine/character/equip';
import { makeHero } from '../../test/fight';
import { dress } from '../../test/powers';
import { changesBetween, factsOf } from './outlook';
import { powersWorn } from './powersWorn';

describe('what an item would change', () => {
  const changes = (hero: ReturnType<typeof makeHero>, itemId: string, level = 3) => changesBetween(factsOf(hero), factsOf(wear(hero, { itemId, level })));

  it('only the numbers that move, each marked when it gets worse', () => {
    const fighter = makeHero('fighter', 3);
    expect(changes(fighter, 'the-tally')).toEqual([{ fact: 'hp', from: [fighter.hp.max, fighter.hp.max], to: [fighter.hp.max + 9, fighter.hp.max + 9], worse: false }]);
    const axe = changes(fighter, 'headsman');
    expect(axe.map(({ fact, worse }) => [fact, worse])).toEqual([['damage', false], ['armor', true]]);
  });

  it('a second blade shows in the damage when it strikes', () => {
    const thief = makeHero('rogue', 3, { subclassId: 'thief' });
    expect(thief.equipped.offHand?.itemId).toBe('dagger');
    const [damage] = changes(thief, 'second-opinion');
    // The low end is a first blow alone. The high end is both: a d6 for a d4, 2 more of its own and 2 of chapter 3.
    expect(damage).toMatchObject({ fact: 'damage', to: [damage.from[0], damage.from[1] + 6], worse: false });
  });

  it('the same for a hurt hero, whatever their relics', () => {
    const worn = wear(makeHero('fighter', 3), { itemId: 'road-worn', level: 1 });
    expect(factsOf({ ...worn, hp: { ...worn.hp, current: 1 }, powerRelics: ['gauntlets-of-the-titan'] }).damage).toEqual(factsOf(makeHero('fighter', 3)).damage);
  });

  it('a bow does damage, even when the free shot at the start of a fight would kill', () => {
    const ranger = wear(wear(makeHero('ranger', 9, { delveAttackBonus: 20 }), { itemId: 'long-goodbye', level: 6 }), { itemId: 'small-bell', level: 6 });
    const [damage] = changes(ranger, 'two-birds', 9);
    expect(damage).toMatchObject({ fact: 'damage', worse: false });
    expect(damage.to[0] - damage.from[0]).toBe(3);
    expect(damage.from[0]).toBeGreaterThan(0);
  });

  it('a weapon that hits less often says so', () => {
    const bard = makeHero('bard', 8);
    const aim = changes(bard, 'last-coin').find((c) => c.fact === 'aim');
    expect(aim).toMatchObject({ worse: true });
    expect(aim!.from[0]).toBeGreaterThan(aim!.to[0]);
    expect(changes(makeHero('fighter', 3), 'headsman').some((c) => c.fact === 'aim')).toBe(false);
  });

  it('a caster hears about spells, and a wizard not about how hard the staff hits', () => {
    expect(changes(makeHero('wizard', 3), 'cinderwick')).toEqual([{ fact: 'spells', from: [0, 0], to: [3, 3], worse: false }]);
    expect(changes(makeHero('druid', 3), 'cinderwick').map((c) => c.fact)).toContain('spells');
    expect(Object.keys(factsOf(makeHero('rogue', 3)))).toEqual(['damage', 'aim', 'armor', 'hp']);
  });
});

describe('what the fight lists', () => {
  it('items with a power, the set from two pieces on, and the relics that do something in a fight', () => {
    const fighter = dress(makeHero('fighter', 3), 'headsman', 'warlords-panoply-head', 'warlords-panoply-body', 'heartwood-talisman', 'the-last-oath');
    expect(powersWorn(fighter).map((p) => [p.id, p.rules.length])).toEqual([['headsman', 1], ['warlords-panoply', 1], ['heartwood-talisman', 1]]);
    expect(powersWorn(dress(fighter, 'warlords-panoply-boots'))[1].rules).toHaveLength(2);
    expect(powersWorn(makeHero('fighter', 3))).toEqual([]);
  });
});
