import { describe, expect, it } from 'vitest';
import {
  again, atHp, cast, CRIT, damageOf, enemiesAct, extraTurns, hero, HIT, hpLeft, knowing, lastPower, meet, MISS, pass, sturdy, swing,
} from '../../../test/powers';
import { canGuard, guard } from '../guard';
import { currentCombatantId, hasRemainingTurnPlay } from '../turn';

describe("Dead Man's Boots", () => {
  const start = () => meet(sturdy(hero('fighter', 3, 'dead-mans-boots')), ['goblin', 'goblin'], [1, 900]);

  it('makes the Guard free after a kill, for the rest of the turn', () => {
    const killed = swing(start());
    expect(killed.character.actionEconomy.actionUsed).toBe(true);
    expect(canGuard(killed.state, killed.character)).toBe(true);
    expect(hasRemainingTurnPlay({ ...killed.character, resources: {} }, killed.state)).toBe(true);
    const guarded = guard(killed);
    expect(guarded.character.guarding).toBe(true);
    expect(lastPower(guarded)).toBe('dead-mans-boots');
  });

  it('leaves the rest of the action when there is some', () => {
    const killed = swing(meet(sturdy(hero('fighter', 5, 'dead-mans-boots')), ['goblin', 'goblin'], [1, 900]));
    const guarded = guard(killed);
    expect(guarded.character.actionEconomy.actionUsed).toBe(false);
    expect(hpLeft(swing(guarded, 1))[1]).toBeLessThan(900);
  });

  it('asks for the action without a kill, and on the next turn', () => {
    const hit = swing(start(), 1);
    expect(canGuard(hit.state, hit.character)).toBe(false);
    const later = swing(enemiesAct(swing(start()), MISS), 1);
    expect(canGuard(later.state, later.character)).toBe(false);
  });
});

describe('Early Bird', () => {
  const start = () => meet(sturdy(hero('ranger', 3, 'early-bird')), ['goblin'], [900]);

  it('gives an extra turn at the start of the fight', () => {
    const m = start();
    expect(extraTurns(m)).toBe(1);
    const second = pass(m);
    expect(currentCombatantId(second.state)).toBe('player');
    expect(second.state.round).toBe(1);
    expect(currentCombatantId(pass(second).state)).not.toBe('player');
  });

  it('takes 25% off your damage from round 5', () => {
    let m = start();
    const base = damageOf(m), rounds: number[] = [];
    while (m.state.round < 6) {
      m = enemiesAct(currentCombatantId(pass(m).state) === 'player' ? pass(m) : m, MISS);
      rounds.push(damageOf(m));
    }
    expect(rounds).toEqual([base, base, base, Math.round(base * 0.75), Math.round(base * 0.75)]);
  });

  it('uses up the extra turn of its round', () => {
    const m = meet(sturdy(hero('fighter', 5, 'early-bird', 'the-tally')), ['goblin', 'goblin', 'goblin'], [1, 1, 900]);
    expect(extraTurns(swing(swing(m), 1))).toBe(1);
  });
});

describe('Waiting Shoes', () => {
  const start = () => meet(sturdy(hero('fighter', 3, 'waiting-shoes')), ['goblin'], [900]);

  it('gives 2 actions after a turn that used none', () => {
    const waited = enemiesAct(start(), MISS);
    const one = swing(waited);
    expect(one.character.actionEconomy.actionUsed).toBe(false);
    const two = swing(one);
    expect(two.character.actionEconomy.actionUsed).toBe(true);
    expect(hpLeft(two)[0]).toBe(900 - 2 * damageOf(start()));
    expect(swing(two).state).toBe(two.state);
  });

  it('works with any action', () => {
    const waited = enemiesAct(meet(sturdy(hero('wizard', 3, 'waiting-shoes')), ['goblin'], [900]), MISS);
    const twice = cast(cast(waited, 'magic-missile'), 'magic-missile');
    expect(twice.cast).toBe(true);
    expect(guard(cast(waited, 'magic-missile')).character.guarding).toBe(true);
  });

  it('gives nothing after a turn with an action', () => {
    const used = enemiesAct(swing(start()), MISS);
    expect(swing(used).character.actionEconomy.actionUsed).toBe(true);
    const guarded = enemiesAct(guard(start()), MISS);
    expect(swing(guarded).character.actionEconomy.actionUsed).toBe(true);
  });
});

describe('Wandering Soles', () => {
  const start = () => meet(sturdy(hero('ranger', 3, 'wandering-soles')), ['goblin', 'goblin'], [900, 900]);

  it('does 50% more to an enemy you did not attack last turn', () => {
    const base = damageOf(start());
    const next = enemiesAct(swing(start(), 0), MISS);
    expect(damageOf(next, 0)).toBe(base);
    expect(damageOf(next, 1)).toBe(Math.round(base * 1.5));
    const back = enemiesAct(swing(next, 1), MISS);
    expect(damageOf(back, 0)).toBe(Math.round(base * 1.5));
    expect(damageOf(back, 1)).toBe(base);
  });

  it('leaves out a blow struck back on the enemies\' turn', () => {
    const monk = meet(sturdy(hero('monk', 3, 'wandering-soles', 'open-door')), ['goblin', 'goblin'], [900, 900]);
    const base = damageOf(monk);
    const struckBack = enemiesAct(swing(monk, 1), [MISS, HIT]);
    expect(hpLeft(struckBack)[0]).toBeLessThan(900);
    const next = enemiesAct(swing(struckBack, 1), HIT);
    expect(damageOf(next, 0)).toBe(Math.round(base * 1.5));
  });

  it('does nothing on the first turn', () => {
    expect(damageOf(start(), 1)).toBe(damageOf(meet(sturdy(hero('ranger', 3)), ['goblin', 'goblin'], [900, 900]), 1));
  });
});

describe('Dancing Shoes', () => {
  const start = () => meet(sturdy(hero('fighter', 3, 'dancing-shoes')), ['goblin'], [900]);

  it('gives 1 more attack for a crit, once a turn', () => {
    const crit = swing(start(), 0, CRIT);
    const more = swing(crit, 0, CRIT);
    expect(hpLeft(more)[0]).toBeLessThan(hpLeft(crit)[0]);
    expect(swing(more).state).toBe(more.state);
    const next = swing(enemiesAct(more, MISS), 0, CRIT);
    expect(hpLeft(swing(next))[0]).toBeLessThan(hpLeft(next)[0]);
  });

  it('gives nothing for a normal hit', () => {
    const hit = swing(start());
    expect(swing(hit).state).toBe(hit.state);
  });

  it('counts the crit of a spell', () => {
    const m = meet(knowing(hero('wizard', 9, 'dancing-shoes'), 'scorching-ray'), ['goblin'], [900]);
    const rays = cast(m, 'scorching-ray', 0, CRIT);
    expect(hpLeft(swing(rays))[0]).toBeLessThan(hpLeft(rays)[0]);
  });
});

describe('Road Worn', () => {
  const start = (hp: number) => meet(atHp({ state: undefined!, character: sturdy(hero('ranger', 1, 'road-worn'), 40) }, hp).character, ['goblin'], [900]);
  const base = damageOf(meet(sturdy(hero('ranger', 1), 40), ['goblin'], [900]));

  it('triples the first hit of a fight you start below half HP', () => {
    const first = swing(start(19));
    expect(900 - hpLeft(first)[0]).toBe(3 * base);
    expect(damageOf(again(first))).toBe(base);
    expect(damageOf(again(swing(start(19), 0, MISS)))).toBe(3 * base);
  });

  it('does nothing from half HP up, or when you fall there later', () => {
    expect(damageOf(start(20))).toBe(base);
    expect(damageOf(atHp(start(40), 5))).toBe(base);
  });

  it('triples a whole spell', () => {
    const wizard = (hp: number) => meet({ ...sturdy(hero('wizard', 3, 'road-worn'), 40), hp: { max: 40, current: hp, temp: 0 } }, ['goblin'], [900]);
    const dealt = (hp: number) => 900 - hpLeft(cast(wizard(hp), 'magic-missile'))[0];
    expect(dealt(10)).toBe(3 * dealt(40));
  });
});
