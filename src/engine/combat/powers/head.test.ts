import { describe, expect, it } from 'vitest';
import { patchFoe } from '../../../test/fight';
import {
  again, atHp, cast, CRIT, damageOf, dice, enemiesAct, extraTurns, firstActs, foe, hero, HIT, hpLeft, knowing, lastPower, meet, MISS, pass, sturdy, swing, type Moment,
} from '../../../test/powers';
import { useCunningAction as cunning } from '../cunningAction';
import { guard } from '../guard';
import { currentCombatantId } from '../turn';
import { useConsumable as drink } from '../useItem';
import { useMartialDefense as brace, useMartialDisrupt as disrupt, useMartialOffense as offense } from '../martialResource';
import { useSecondWind as secondWind } from '../secondWind';
import { chooseCombatAction } from '../actionPolicy';
import { intentsHidden } from './choices';

describe('The Tally', () => {
  const start = (hp: number[], ...more: string[]) => meet(sturdy(hero('fighter', 5, 'the-tally', ...more)), hp.map(() => 'goblin'), hp);

  it('gives an extra turn for 2 kills in one turn, and it is played right away', () => {
    const one = swing(start([1, 1, 900]), 0);
    expect(extraTurns(one)).toBe(0);
    const two = swing(one, 1);
    expect(extraTurns(two)).toBe(1);
    expect(lastPower(two)).toBe('the-tally');
    const next = pass(two);
    expect(currentCombatantId(next.state)).toBe('player');
    expect(next.state.round).toBe(1);
    expect(next.character.actionEconomy.actionUsed).toBe(false);
    expect(currentCombatantId(pass(next).state)).not.toBe('player');
  });

  it('needs both in the same turn', () => {
    const one = enemiesAct(swing(start([1, 1, 900]), 0), MISS);
    expect(extraTurns(swing(one, 1))).toBe(0);
  });

  it('gives one extra turn a round at most', () => {
    const second = pass(swing(swing(start([1, 1, 1, 1, 900]), 0), 1));
    expect(extraTurns(swing(swing(second, 2), 3))).toBe(0);
    const fresh = enemiesAct({ ...second, state: second.state }, MISS);
    expect(fresh.state.round).toBe(2);
    expect(extraTurns(swing(swing(fresh, 2), 3))).toBe(1);
  });
});

describe('Crown of Bad Ideas', () => {
  it('makes your crits 3 times a normal hit, bonus included', () => {
    const m = meet(hero('fighter', 3, 'crown-of-bad-ideas'), ['goblin'], [900]);
    expect(damageOf(m, 0, CRIT)).toBe(3 * damageOf(m, 0, HIT));
    const plain = meet(hero('fighter', 3), ['goblin'], [900]);
    expect(damageOf(plain, 0, CRIT)).toBeLessThan(2 * damageOf(plain, 0, HIT));
    expect(damageOf(m, 0, HIT)).toBe(damageOf(plain, 0, HIT));
  });

  it('holds for Sneak Attacks and for the rays of a wizard', () => {
    const rogue = meet(hero('rogue', 5, 'crown-of-bad-ideas'), ['goblin'], [900]);
    expect(damageOf(rogue, 0, CRIT)).toBe(3 * damageOf(rogue, 0, HIT));
    const m = meet(knowing(hero('wizard', 9, 'crown-of-bad-ideas'), 'void-ray'), ['goblin'], [900]);
    const ray = (die: number) => 900 - hpLeft(cast(m, 'void-ray', 0, die))[0];
    expect(ray(CRIT)).toBe(3 * ray(HIT));
  });

  it('makes enemy crits against you 3 times a normal hit', () => {
    const lost = (die: number, ...worn: string[]) => 200 - firstActs(meet(sturdy(hero('wizard', 3, ...worn)), ['goblin']), die).character.hp.current;
    expect(lost(HIT, 'crown-of-bad-ideas')).toBe(8);
    expect(lost(CRIT, 'crown-of-bad-ideas')).toBe(24);
    expect(lost(CRIT)).toBe(14);
  });
});

describe('Blindfold', () => {
  it('does 33% more damage, with weapons and with spells', () => {
    const bare = meet(hero('wizard', 3), ['goblin'], [900]), worn = meet(hero('wizard', 3, 'blindfold'), ['goblin'], [900]);
    expect(damageOf(worn)).toBe(Math.round(damageOf(bare) * 1.33));
    const bolt = (m: Moment) => 900 - hpLeft(cast(m, 'fire-bolt'))[0];
    expect(bolt(worn)).toBe(Math.round(bolt(bare) * 1.33));
  });

  it('tells the screens to hide what the enemies will do, and Auto plays blind too', () => {
    expect(intentsHidden(hero('wizard', 3, 'blindfold'))).toBe(true);
    expect(intentsHidden(hero('wizard', 3))).toBe(false);
    const charge = { intent: { kind: 'windup' as const, actionKind: 'attack' as const, actionName: 'Long Lunge', imminent: true, damageMin: 15, damageMax: 36 } };
    const act = (...worn: string[]) => {
      const m = atHp(meet(hero('paladin', 5, ...worn), ['bandit-captain'], [900]), 20);
      return chooseCombatAction(patchFoe(m.state, 0, charge), { ...m.character, resources: {}, inventory: [] }).kind;
    };
    expect(act()).toBe('guard');
    expect(act('blindfold')).not.toBe('guard');
  });
});

describe('Plague Mask', () => {
  const start = (monster: string, ...worn: string[]) => meet(sturdy(hero('wizard', 3, ...worn)), [monster], [900]);

  it('gives the poison back, and it spoils the attacks of the enemy as long as yours', () => {
    const both = firstActs(start('imp-needler', 'plague-mask'), 1);
    expect(both.character.conditions).toMatchObject([{ name: 'poisoned', duration: { value: 2 } }]);
    // One of its 2 rounds goes with the turn it did this in, as one of yours goes when yours starts.
    expect(foe(both).conditions).toMatchObject([{ name: 'poisoned', duration: { value: 1 } }]);
    expect(lastPower(both)).toBe('plague-mask');
    const shot = enemiesAct(pass(both), [HIT, MISS]);
    expect(shot.state.lastAttack).toMatchObject({ attackerKind: 'monster', natural: MISS, hit: false });
    expect(foe(shot).conditions).toEqual([]);
  });

  it('makes a blinded enemy easier to hit', () => {
    const m = start('goblin');
    const blind = { ...m, state: patchFoe(m.state, 0, { conditions: [{ name: 'blinded', duration: { kind: 'rounds', value: 2 } }] }) };
    expect(swing(blind, 0, [MISS, HIT]).state.lastAttack!.hit).toBe(true);
    expect(swing(m, 0, [MISS, HIT]).state.lastAttack!.hit).toBe(false);
  });

  it('does nothing when you pass the save, or without it', () => {
    expect(foe(firstActs(start('imp-needler', 'plague-mask'), 20)).conditions).toEqual([]);
    expect(foe(firstActs(start('imp-needler'), 1)).conditions).toEqual([]);
  });
});

describe("Jack's Cap", () => {
  const four = (...worn: string[]) => {
    const m = atHp(meet(sturdy(hero('fighter', 5, ...worn)), ['goblin'], [900]), 100);
    const braced = brace(m), hit = swing({ state: braced.state, character: braced.character });
    return { m, hit };
  };

  it('gives an extra turn the first time 4 different moves are used', () => {
    const { hit } = four('jacks-cap');
    const next = enemiesAct(hit, MISS);
    const winded = secondWind({ roller: dice(HIT), ...next });
    expect(extraTurns(winded)).toBe(0);
    const guarded = guard(winded);
    expect(extraTurns(guarded)).toBe(1);
    expect(lastPower(guarded)).toBe('jacks-cap');
    let later = enemiesAct(pass(guarded), MISS);
    later = offense(later);
    expect(extraTurns(later)).toBe(0);
  });

  it('does not count the same move twice, nor one that was refused', () => {
    const { hit } = four('jacks-cap');
    const twice = swing(swing(enemiesAct(swing(hit), MISS)));
    expect(twice.state.powers?.moves).toEqual(['martial-defense', 'attack']);
    expect(disrupt(twice).state).toBe(twice.state);
  });

  it('counts each trick of a rogue, and each spell', () => {
    let m = meet(sturdy(hero('rogue', 3, 'jacks-cap')), ['goblin'], [900]);
    m = cunning({ ...m, choice: 'hide' });
    m = cunning({ ...again(m), character: { ...again(m).character, resources: { cunningActionUsesRemaining: 1 } }, choice: 'feint' });
    expect(m.state.powers?.moves).toEqual(['hide', 'feint']);
    const wizard = meet(hero('wizard', 3, 'jacks-cap'), ['goblin'], [900]);
    expect(cast(again(cast(wizard, 'fire-bolt')), 'magic-missile').state.powers?.moves).toEqual(['fire-bolt', 'magic-missile']);
  });
});

describe("Duelist's Mask", () => {
  const start = (...hp: number[]) => meet(hero('fighter', 3, 'duelists-mask'), hp.map(() => 'goblin'), hp);

  it('rolls twice and keeps the higher one against the last enemy', () => {
    expect(swing(start(900), 0, [MISS, HIT]).state.lastAttack!.hit).toBe(true);
    const alone = again(swing(start(1, 900), 0));
    expect(swing(alone, 1, [MISS, HIT]).state.lastAttack!.hit).toBe(true);
  });

  it('holds for a hero who is frightened', () => {
    const m = start(900);
    const scared = { ...m, character: { ...m.character, conditions: [{ name: 'frightened' as const, duration: { kind: 'rounds' as const, value: 2 } }] } };
    const shot = swing(scared, 0, [MISS, HIT]);
    expect(shot.state.lastAttack!.hit).toBe(true);
    expect(lastPower(shot)).toBe('duelists-mask');
  });

  it('rolls once while two are left', () => {
    expect(swing(start(900, 900), 0, [MISS, HIT]).state.lastAttack!.hit).toBe(false);
  });

  it('works for spells that roll to hit', () => {
    const m = meet(knowing(hero('wizard', 9, 'duelists-mask'), 'scorching-ray'), ['goblin'], [900]);
    expect(hpLeft(cast(m, 'scorching-ray', 0, [MISS, HIT, MISS]))[0]).toBeLessThan(900);
  });
});

describe("Drunkard's Hat", () => {
  const bag = (id: string, ...worn: string[]) => {
    const m = meet({ ...sturdy(hero('fighter', 3, ...worn)), inventory: [{ itemId: id }, { itemId: id }] }, ['goblin'], [900]);
    return atHp(m, 50);
  };
  const sip = (m: Moment) => drink({ roller: dice(HIT), ...m }, 0);

  it('makes the first potion of the fight cost nothing and heal twice as much', () => {
    const plain = sip(bag('potion-of-healing')).character.hp.current - 50;
    const m = bag('potion-of-healing', 'drunkards-hat');
    const first = sip({ ...m, character: { ...m.character, actionEconomy: { ...m.character.actionEconomy, bonusActionUsed: true } } });
    expect([plain, first.character.hp.current - 50]).toEqual([70, 140]);
    expect(lastPower(first)).toBe('drunkards-hat');
    const cheap = sip(m);
    expect(cheap.character.actionEconomy.bonusActionUsed).toBe(false);
    const second = sip(atHp(cheap, 50));
    expect(second.character.hp.current - 50).toBe(plain);
    expect(second.character.actionEconomy.bonusActionUsed).toBe(true);
  });

  it('doubles what the other drinks do as well', () => {
    expect(sip(bag('potion-of-stone', 'drunkards-hat')).character.drunk).toEqual({ 'potion-of-stone': 4 });
    expect(sip(bag('potion-of-stone')).character.drunk).toEqual({ 'potion-of-stone': 2 });
  });
});
