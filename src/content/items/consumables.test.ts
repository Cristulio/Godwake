import { describe, expect, it } from 'vitest';
import { damageOf, enemiesAct, firstActs, hero, meet, sturdy, swing, atHp, dice, HIT, type Moment } from '../../test/powers';
import { canDrink, useConsumable } from '../../engine/combat/useItem';
import { useRage as rage } from '../../engine/combat/rage';
import { potionPrice } from '../../engine/delve/eventGoldScale';
import { ALL_CONSUMABLES } from './consumables';

const holding = (classId: 'fighter' | 'wizard' | 'barbarian' | 'monk', potion: string, ...worn: string[]): Moment =>
  meet({ ...sturdy(hero(classId, 5, ...worn)), inventory: [{ itemId: potion }] }, ['goblin'], [900]);
const sip = (m: Moment): Moment => useConsumable({ roller: dice(HIT), ...m }, 0);
const taken = (before: Moment, after: Moment) => before.character.hp.current - after.character.hp.current;

describe('the four potions', () => {
  it('there are four, and each one takes the quick action', () => {
    expect(ALL_CONSUMABLES.map((p) => p.id)).toEqual(['potion-of-healing', 'potion-of-strength', 'potion-of-stone', 'potion-of-clarity']);
    const after = sip(atHp(holding('fighter', 'potion-of-healing'), 50));
    expect(after.character.actionEconomy).toMatchObject({ actionUsed: false, bonusActionUsed: true });
    expect(after.character.inventory).toEqual([]);
  });

  it('healing: 35% of max HP, and half of that while raging', () => {
    expect(sip(atHp(holding('fighter', 'potion-of-healing'), 50)).character.hp.current).toBe(120);
    expect(sip(rage(atHp({ ...holding('barbarian', 'potion-of-healing') }, 50))).character.hp.current).toBe(50);
    const raging = rage(atHp(holding('barbarian', 'potion-of-healing'), 50));
    const ready = { ...raging, character: { ...raging.character, actionEconomy: { ...raging.character.actionEconomy, bonusActionUsed: false } } };
    expect(sip(ready).character.hp.current).toBe(85);
  });

  it('strength: 50% more damage this turn and the next one, and no longer', () => {
    const m = holding('fighter', 'potion-of-strength'), plain = damageOf(m);
    const first = sip(m), second = enemiesAct(first, 2), third = enemiesAct(second, 2);
    expect([damageOf(first), damageOf(second), damageOf(third)]).toEqual([Math.round(plain * 1.5), Math.round(plain * 1.5), plain]);
  });

  it("stone: half damage in the enemies' next 2 turns, and no longer", () => {
    const m = holding('fighter', 'potion-of-stone'), full = taken(m, firstActs(m));
    const first = sip(m), second = enemiesAct(first), third = enemiesAct(second);
    expect([taken(first, second), taken(second, third), taken(third, enemiesAct(third))]).toEqual([Math.round(full / 2), Math.round(full / 2), full]);
  });

  it('clarity: the highest slot that was used, or every point of a hero without slots', () => {
    const wizard = holding('wizard', 'potion-of-clarity'), slots = { ...wizard.character.resources.spellSlots!, 1: 0, 2: 1 };
    const spent = { ...wizard, character: { ...wizard.character, resources: { ...wizard.character.resources, spellSlots: slots } } };
    expect(sip(spent).character.resources.spellSlots).toEqual({ ...slots, 2: 2 });
    const monk = holding('monk', 'potion-of-clarity'), full = monk.character.resources.kiPointsRemaining;
    const tired = { ...monk, character: { ...monk.character, resources: { ...monk.character.resources, kiPointsRemaining: 0 } } };
    expect(sip(tired).character.resources.kiPointsRemaining).toBe(full);
  });

  it('one that would do nothing stays in the pack', () => {
    for (const m of [holding('fighter', 'potion-of-healing'), holding('wizard', 'potion-of-clarity')]) {
      expect(canDrink(m.state, m.character, m.character.inventory[0].itemId)).toBe(false);
      expect(sip(m).character).toBe(m.character);
    }
  });

  it('Iron Stomach: no action at all', () => {
    const m = atHp(holding('fighter', 'potion-of-healing', 'iron-stomach'), 50);
    const busy = { ...m, character: { ...m.character, actionEconomy: { actionUsed: true, bonusActionUsed: true, reactionUsed: false } } };
    expect(sip(busy).character.hp.current).toBe(120);
  });

  it('nothing of them is left in the next fight', () => {
    const won = swing(meet({ ...sip(holding('fighter', 'potion-of-strength')).character }, ['goblin'], [1]));
    expect(won.character.drunk).toBeUndefined();
  });

  it('their price grows with the gold of the road', () => {
    const [healing] = ALL_CONSUMABLES;
    expect(potionPrice(healing, 1)).toBe(50);
    expect(potionPrice(healing, 14)).toBe(300);
  });
});

