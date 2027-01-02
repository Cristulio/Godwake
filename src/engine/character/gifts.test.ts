import { describe, expect, it } from 'vitest';
import { GIFTS } from '../../content/gifts';
import { POWER_GEAR } from '../../content/items/powers';
import { atHp, cast, damageOf, hero, hpLeft, knowing, meet, pass, sturdy, swing, type Moment } from '../../test/powers';
import { bornScores } from './initialize';
import { currentCombatantId } from '../combat/turn';
import { applyPlayerCondition } from '../combat/playerConditions';
import { spellSaveDC } from '../combat/spells';
import { earned, fightGold } from '../delve/roomPay';
import { rollChoiceCheck } from '../delve/applyEventOutcome';
import { priceFactor } from '../delve';
import { setActiveRoller } from '../dice';
import { itemsToChooseFrom } from '../items/roadRelics';
import type { RoomSpec } from '../../types/delve';
import { computeAC, critRange } from './derived';
import { firstItems, giftNumbers, offerGifts, takeGift } from './gifts';
import { heal } from './heal';
import { applyLevelUp, hasPendingLevelUp } from './leveling';
import { carry, potionRoom } from './potions';
import { skillBonus } from './skillCheck';

const plainHero = hero('fighter', 5);
const fighter = (...ids: string[]) => sturdy(hero('fighter', 5, ...ids));
const fight = (...ids: string[]): Moment => meet(fighter(...ids), ['goblin'], [900]);
const plain = damageOf(fight());

describe('the gifts on offer', () => {
  it('3 different ones out of 12, and 4 with Bright Thread', () => {
    expect(GIFTS).toHaveLength(12);
    for (let seed = 1; seed < 40; seed++) {
      const roller = setActiveRoller(seed);
      expect(new Set(offerGifts(roller, {})).size).toBe(3);
      expect(new Set(offerGifts(roller, { wheelturnerUnlocked: true })).size).toBe(4);
    }
  });
});

describe('what each gift gives and takes', () => {
  it('Glassbone: 40% more damage and 30% less max HP, also in every later level', () => {
    expect(damageOf(fight('glassbone'))).toBe(Math.round(plain * 1.4));
    const glass = hero('fighter', 5, 'glassbone');
    expect(glass.hp.max).toBe(Math.round(plainHero.hp.max * 0.7));
    expect(applyLevelUp(glass).hp.max).toBe(Math.round(applyLevelUp(plainHero).hp.max * 0.7));
  });

  it('Stonehide: +3 Armor and 3 less on every d20 to hit', () => {
    const total = (...ids: string[]) => swing(fight(...ids)).state.lastAttack!.total;
    expect([computeAC(hero('fighter', 5, 'stonehide')) - computeAC(plainHero), total('stonehide') - total()]).toEqual([3, -3]);
    expect(spellSaveDC(hero('wizard', 5, 'stonehide')) - spellSaveDC(hero('wizard', 5))).toBe(-3);
  });

  it('Cursed Coin: 200 gold, and merchants charge 30% more', () => {
    expect(hero('fighter', 5, 'cursed-coin').goldInPocket - plainHero.goldInPocket).toBe(200);
    expect(priceFactor({ dearer: 30 } as Parameters<typeof priceFactor>[0], 'shop')).toBeCloseTo(1.3);
  });

  it('Old Soldier: two levels to choose at once, and 25% less experience', () => {
    const old = takeGift(hero('fighter', 1), 'old-soldier');
    const one = applyLevelUp(old), two = applyLevelUp(one);
    expect([hasPendingLevelUp(old), hasPendingLevelUp(one), hasPendingLevelUp(two), two.level]).toEqual([true, true, false, 3]);
    expect([earned(old, 0, 100, 100), earned(plainHero, 0, 100, 100)]).toEqual([{ gold: 100, xp: 75 }, { gold: 100, xp: 100 }]);
  });

  it("Magpie's Eye: 3 items for this hero, each for a different place, and 1 less from elites and bosses", () => {
    for (let seed = 1; seed < 20; seed++) {
      const offer = firstItems(hero('wizard', 1), `${seed}`).map((ref) => POWER_GEAR.get(ref.itemId)!);
      expect(new Set(offer.map((gear) => gear.place)).size).toBe(3);
      for (const gear of offer) expect(gear.heroes).toContain('wizard');
    }
    expect([itemsToChooseFrom(hero('fighter', 1, 'magpies-eye')), itemsToChooseFrom(plainHero)]).toEqual([2, 3]);
  });

  it("Berserker's Patience: 50% more damage below half HP, and no heal above 75%", () => {
    const m = fight('berserkers-patience');
    expect([damageOf(atHp(m, 99)), damageOf(atHp(m, 100))]).toEqual([Math.round(plain * 1.5), plain]);
    expect([heal(atHp(m, 100).character, 500).hp.current, heal(atHp(m, 180).character, 5).hp.current]).toEqual([150, 180]);
  });

  it('Plaguebound: no poison, blindness or fear, and potions heal half', () => {
    const immune = fighter('plaguebound');
    for (const name of ['poisoned', 'blinded', 'frightened'] as const) expect(applyPlayerCondition(immune, { name, rounds: 3 }).conditions).toEqual([]);
    expect(applyPlayerCondition(immune, { name: 'restrained', rounds: 3 }).conditions).toHaveLength(1);
    const hurt = { ...immune, hp: { max: 200, current: 50, temp: 0 } };
    expect([heal(hurt, 60, { potion: true }).hp.current, heal(hurt, 60).hp.current]).toEqual([80, 110]);
  });

  it("Gambler's Soul: crits 3 numbers earlier, and a 1, 2 or 3 costs 5% of max HP but never the last one", () => {
    expect([critRange(hero('rogue', 1))[0], critRange(hero('rogue', 1, 'gamblers-soul'))[0]]).toEqual([20, 17]);
    const m = fight('gamblers-soul'), after = (face: number, from = m) => swing(from, 0, face).character.hp.current;
    expect([after(3), after(4), after(1, atHp(m, 5))]).toEqual([190, 200, 1]);
  });

  it("Gambler's Soul: says the same numbers before and after it is taken", () => {
    for (const c of [hero('rogue', 1), hero('rogue', 9, 'tyche-wink')]) expect(giftNumbers(takeGift(c, 'gamblers-soul'))).toMatchObject({ from: critRange(c)[0] - 3, crit: critRange(c)[0] });
  });

  it("Gambler's Soul: with a spell the d20 is the enemy's, turned round", () => {
    const m = meet(knowing(sturdy(hero('wizard', 5, 'gamblers-soul')), 'fireball'), ['goblin'], [900]);
    const after = (save: number) => cast(m, 'fireball', 0, save);
    expect([after(18).character.hp.current, after(17).character.hp.current]).toEqual([190, 200]);
    expect(900 - hpLeft(after(4))[0]).toBe(2 * (900 - hpLeft(after(5))[0]));
  });

  it('Featherlight: 2 turns in a row at the start, and 3 less Armor', () => {
    const next = (...ids: string[]) => currentCombatantId(pass(fight(...ids)).state) === 'player';
    expect([next('featherlight'), next()]).toEqual([true, false]);
    expect(computeAC(hero('fighter', 5, 'featherlight')) - computeAC(plainHero)).toBe(-3);
  });

  it('Iron Stomach: no more than 2 potions', () => {
    const potion = { itemId: 'potion-of-healing' };
    const many = { ...hero('fighter', 1), inventory: [potion, potion, potion] };
    const taken = takeGift(many, 'iron-stomach');
    expect([taken.inventory.length, potionRoom(taken), carry(taken, potion).inventory.length]).toEqual([2, 0, 2]);
    expect(potionRoom(many)).toBe(Infinity);
  });

  it('Silver Tongue: 20% more chance in events, and enemies with 10% more HP', () => {
    expect(skillBonus(fighter('silver-tongue'), 'persuasion') - skillBonus(fighter(), 'persuasion')).toBe(4);
    const choice = { id: 'x', label: '', successChance: 0.3, outcome: { resolution: '', effects: [] } } as unknown as Parameters<typeof rollChoiceCheck>[0];
    const won = (...ids: string[]) => {
      const roller = setActiveRoller(3);
      return Array.from({ length: 2000 }, () => rollChoiceCheck(choice, roller, fighter(...ids)).succeeded).filter(Boolean).length / 2000;
    };
    expect([won('silver-tongue'), won()]).toEqual([expect.closeTo(0.5, 1), expect.closeTo(0.3, 1)]);
    const hp = (...ids: string[]) => hpLeft(meet(fighter(...ids), ['duergar-taskmaster']))[0];
    expect(hp('silver-tongue')).toBe(Math.round(hp() * 1.1));
  });

  it('Empty Purse: fights give no gold', () => {
    const room = { id: 'r', kind: 'combat', title: '', flavorText: '', goldReward: 30 } as RoomSpec;
    expect([fightGold(fighter('empty-purse'), room, 12), fightGold(fighter(), room, 12) > 0]).toEqual([0, true]);
  });
});

describe("what a race gave is the hero's own", () => {
  it('a hill dwarf is born with more CON and WIS, and a tiefling takes half from fire', () => {
    const ten = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
    expect(bornScores(ten, 'hill-dwarf')).toEqual({ ...ten, con: 12, wis: 11 });
    expect(hero('wizard', 1).born?.resists).toContain('fire');
  });
});

