import { describe, expect, it } from 'vitest';
import { getItem } from '../../content/items';
import { POWER_GEAR, type PowerSetId } from '../../content/items/powers';
import { RELICS } from '../../content/relics';
import { listClasses } from '../../content/classes';
import { makeHero } from '../../test/fight';
import { dress } from '../../test/powers';
import type { Character } from '../../types/character';
import { EQUIP_SLOTS, slotForItem, wear, type EquipSlot } from '../character/equip';
import { computeAC } from '../character/derived';
import { createDiceRoller } from '../dice';
import {
  buyPrice, canRaise, chestGold, findRelic, goldBack, growth, offerItems, raisable, relicForSale, relicPrice, robbed, spellBonus, swingBonus,
  takeItem, tradeIn, weakestPlaces,
} from '.';

const HEROES = listClasses().filter((c) => c.preset).map((c) => c.id);
const CHAPTERS = Array.from({ length: 14 }, (_, i) => i + 1);
const on = (hero: Character, itemId: string, level = 0): Character => wear(hero, { itemId, level });

describe('the number of an item', () => {
  it('never gets smaller with the chapter, and the weapon gets more each time', () => {
    for (const [slot, id] of [['mainHand', 'old-grudge'], ['offHand', 'tollgate'], ['offHand', 'small-bell'], ['helm', 'the-tally'], ['armor', 'briar-coat'], ['boots', 'early-bird']] as [EquipSlot, string][]) {
      const all = [0, ...CHAPTERS].map((c) => growth(slot, id, c));
      expect(all[0]).toBe(0);
      expect([...all].sort((a, b) => a - b)).toEqual(all);
    }
    expect(CHAPTERS.map((c) => growth('mainHand', 'old-grudge', c))).toEqual(CHAPTERS);
    expect(growth('helm', 'the-tally', 5)).toBe(15);
    expect([1, 3, 4, 14].map((c) => growth('armor', 'briar-coat', c))).toEqual([1, 1, 2, 5]);
  });

  it('a suit and a shield protect more', () => {
    const fighter = makeHero('fighter', 3);
    expect(computeAC(on(fighter, 'tollgate', 6)) - computeAC(on(fighter, 'tollgate', 0))).toBe(2);
    expect(computeAC(on(fighter, 'slow-debt', 9)) - computeAC(on(fighter, 'slow-debt', 0))).toBe(3);
  });

  it('a charm in the off hand helps the weapon, and the spells of a wizard', () => {
    expect(swingBonus(on(on(makeHero('fighter', 3), 'old-grudge', 4), 'small-bell', 6))).toBe(4 + 3);
    expect(spellBonus(on(on(makeHero('wizard', 3), 'cinderwick', 4), 'ember-jar', 6))).toBe(4 + 3);
  });

  it('a second blade helps its own blow when it strikes, and the other one when it does not', () => {
    const holding = (school: string) => on(on({ ...makeHero('fighter', 5), subclassId: school }, 'old-grudge', 4), 'second-opinion', 6);
    expect([swingBonus(holding('champion')), swingBonus(holding('battle-master')), swingBonus(holding('battle-master'), 'offHand')]).toEqual([7, 4, 3]);
  });
});

describe('what there is to choose from', () => {
  const offers = (hero: Character, chapter = 3, more: Partial<Parameters<typeof offerItems>[1]> = {}) => Array.from({ length: 40 }, (_, i) => offerItems(hero, { seed: `s${i}`, chapter, count: 3, ...more }));

  it('three different items for this hero and this chapter, each for a different place', () => {
    for (const id of HEROES) {
      for (const items of offers(makeHero(id, 1))) {
        expect(items).toHaveLength(3);
        expect(new Set(items.map((r) => slotForItem(r.itemId))).size, id).toBe(3);
        for (const { itemId, level } of items) {
          expect(level).toBe(3);
          expect(POWER_GEAR.get(itemId)!.heroes).toContain(id);
        }
      }
    }
  });

  it('one of them is always for the weakest place', () => {
    for (const id of HEROES) {
      // Everything is from chapter 5 but the boots.
      let hero = makeHero(id, 5);
      for (let k = 0; k < 15; k++) for (const ref of offerItems(hero, { seed: `w${k}`, chapter: 5, count: 1 })) if (slotForItem(ref.itemId) !== 'boots') hero = wear(hero, ref);
      hero = on(hero, 'early-bird', 1);
      if (weakestPlaces(hero).join() !== 'boots') continue;
      for (const items of offers(hero, 6)) expect(items.some((r) => slotForItem(r.itemId) === 'boots'), id).toBe(true);
    }
  });

  it('is the same every time for the same room, whatever was rolled before', () => {
    const hero = makeHero('rogue', 3);
    expect(offers(hero)).toEqual(offers(hero));
    expect(new Set(offers(hero).map((o) => JSON.stringify(o))).size).toBeGreaterThan(30);
  });

  it('never has what is already on, nor something that leaves the hero without a weapon', () => {
    for (const id of HEROES) {
      let hero = makeHero(id, 3);
      for (let k = 0; k < 60; k++) {
        const items = offerItems(hero, { seed: `r${k}`, chapter: 3, count: 3 });
        for (const ref of items) {
          expect(EQUIP_SLOTS.some((slot) => hero.equipped[slot]?.itemId === ref.itemId)).toBe(false);
          if (hero.equipped.mainHand) expect(wear(hero, ref).equipped.mainHand, `${id}: ${ref.itemId}`).toBeTruthy();
        }
        hero = wear(hero, items[k % items.length]);
      }
    }
  });

  it('a second blade only for somebody who attacks twice in a turn', () => {
    const has = (hero: Character) => offers(hero).flat().some((r) => r.itemId === 'second-opinion');
    expect([has(makeHero('fighter', 2)), has(makeHero('fighter', 5)), has({ ...makeHero('rogue', 3), subclassId: 'thief' })]).toEqual([false, true, true]);
  });

  it('a ranger finds only bows, and a Blade Dancer only blades', () => {
    const weapons = (hero: Character) => new Set(offers(hero, 3, { place: 'weapon' }).flat().map((r) => { const item = getItem(r.itemId); return item.kind === 'weapon' && item.properties.includes('ammunition') ? 'bow' : 'blade'; }));
    for (const hero of [makeHero('ranger', 1), makeHero('ranger', 5, { subclassId: 'hunter' })]) expect([...weapons(hero)]).toEqual(['bow']);
    expect([...weapons(makeHero('ranger', 5, { subclassId: 'blade-dancer' }))]).toEqual(['blade']);
  });

  it('a quiver only for somebody with a bow in hand', () => {
    const has = (hero: Character) => offers(hero).flat().some((r) => r.itemId === 'hollow-quiver');
    const dancer = makeHero('ranger', 5, { subclassId: 'blade-dancer' });
    expect([has(makeHero('ranger', 5)), has(dancer), has(on(dancer, 'two-birds'))]).toEqual([true, false, true]);
  });

  it('a boss has the next piece of a set that was begun', () => {
    const isOf = (set: PowerSetId) => (r: { itemId: string }) => POWER_GEAR.get(r.itemId)?.set === set;
    const begun = on(makeHero('fighter', 5), 'warlords-panoply-head', 2);
    for (const items of offers(begun, 4, { boss: true })) expect(items.filter(isOf('warlords-panoply'))).not.toHaveLength(0);
    expect(offers(makeHero('fighter', 5), 4, { boss: true }).every((items) => items.some(isOf('warlords-panoply')))).toBe(false);
  });

  it('only weapons, when that is what was promised', () => {
    for (const items of offers(makeHero('bard', 3), 3, { count: 1, place: 'weapon' })) expect(items.map((r) => slotForItem(r.itemId))).toEqual(['mainHand']);
  });
});

describe('relics to win and to buy', () => {
  it('are always ones the player does not have, until there are none left', () => {
    const owned = RELICS.slice(0, 17);
    for (let i = 0; i < 20; i++) expect(findRelic(createDiceRoller(i), owned)).toBe(RELICS[17]);
    expect(findRelic(createDiceRoller(1), RELICS)).toBeNull();
    const sold = Array.from({ length: 200 }, (_, i) => relicForSale(`m${i}`, 10, owned)).filter((id) => id !== null);
    expect(new Set(sold)).toEqual(new Set([RELICS[17]]));
    expect(relicForSale('m1', 14, RELICS)).toBeNull();
  });

  it('are on sale more often further down', () => {
    const often = (chapter: number) => Array.from({ length: 1000 }, (_, i) => relicForSale(`m${i}`, chapter, [])).filter(Boolean).length / 10;
    expect(Math.abs(often(1) - 9)).toBeLessThan(4);
    expect(Math.abs(often(14) - 45)).toBeLessThan(5);
  });
});

describe('gold', () => {
  const fighter = { ...makeHero('fighter', 3), goldInPocket: 100 };

  it('what comes off is paid back, and both hands count', () => {
    const armed = on(fighter, 'old-grudge', 2);
    expect(goldBack(armed, 'last-coin')).toBe(tradeIn({ itemId: 'old-grudge', level: 2 }));
    const after = takeItem(armed, { itemId: 'headsman', level: 3 });
    expect(after.equipped.mainHand).toEqual({ itemId: 'headsman', level: 3 });
    expect(after.goldInPocket).toBe(100 + tradeIn({ itemId: 'old-grudge', level: 2 }) + tradeIn({ itemId: 'shield' }));
  });

  it('an item is never worth more when it goes than when it came', () => {
    for (const chapter of CHAPTERS) {
      const ref = { itemId: 'old-grudge', level: chapter };
      expect(tradeIn(ref)).toBeLessThan(buyPrice(fighter, ref) / 2);
      expect(chestGold(chapter)).toBeGreaterThan(tradeIn(ref));
      expect(chestGold(chapter)).toBeLessThan(buyPrice(fighter, ref));
    }
  });

  it('merchants charge 25% more after the theft, for items and for relics', () => {
    const thief = robbed(dress(fighter, 'serpent-fang-ring')), ref = { itemId: 'old-grudge', level: 3 };
    expect([buyPrice(fighter, ref), buyPrice(thief, ref)]).toEqual([400, 500]);
    expect([relicPrice(fighter, 0, 1), relicPrice(thief, 0, 1)]).toEqual([500, 625]);
    expect([relicPrice(fighter, 5, 1), relicPrice(fighter, 0, 10)]).toEqual([800, 2900]);
  });

  it('the smith raises a piece up to the chapter, and never twice', () => {
    const worn = on(fighter, 'old-grudge', 2);
    expect([canRaise(worn, 'mainHand', 5), canRaise(worn, 'mainHand', 2), canRaise(worn, 'mainHand', 1), canRaise(worn, 'boots', 5)]).toEqual([true, false, false, false]);
    // From chapter 1 to 2 a suit gets no better, so there is nothing to ask for.
    expect(raisable(on(worn, 'slow-debt', 1), 2)).not.toContain('armor');
  });
});
