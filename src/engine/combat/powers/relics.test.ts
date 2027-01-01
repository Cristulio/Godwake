import { describe, expect, it } from 'vitest';
import { patchFoe } from '../../../test/fight';
import {
  again, atHp, cast, CRIT, damageOf, enemiesAct, extraTurns, firstActs, foe, hero, HIT, hpLeft, lastPower, meet, MISS, pass, sturdy, swing, type Moment, wholeSet,
} from '../../../test/powers';
import { useActionSurge as surge } from '../actionSurge';
import { useCunningAction as cunning } from '../cunningAction';
import { guard } from '../guard';
import { useFlurryOfBlows as flurry } from '../monk';
import { useRage as rage } from '../rage';
import { choosePrey, canChoosePrey } from './choices';

const lost = (m: Moment) => m.character.hp.max - m.character.hp.current;
const slots = (m: Moment) => m.character.resources.spellSlots![1]!;

describe('Heartwood Talisman', () => {
  const start = () => atHp(meet(sturdy(hero('fighter', 3, 'heartwood-talisman')), ['goblin', 'goblin'], [1, 900]), 100);

  it('heals 10% of your maximum HP for a kill', () => {
    const killed = swing(start());
    expect(killed.character.hp.current).toBe(120);
    expect(lastPower(killed)).toBe('heartwood-talisman');
    expect(swing(atHp(start(), 195)).character.hp.current).toBe(200);
  });

  it('heals nothing without a kill', () => {
    expect(swing(start(), 1).character.hp.current).toBe(100);
  });
});

describe('Bulwark Sigil', () => {
  it('takes the damage off the first hit of each fight', () => {
    const m = meet(sturdy(hero('wizard', 3, 'bulwark-sigil')), ['goblin', 'goblin']);
    expect(lost(firstActs(m, HIT))).toBe(0);
    expect(lastPower(firstActs(m, HIT))).toBe('bulwark-sigil');
    expect(lost(enemiesAct(m, HIT))).toBe(8);
    const next = meet(enemiesAct(m, HIT).character, ['goblin']);
    expect(lost(firstActs(next, HIT))).toBe(8);
  });

  it('is not spent by a miss', () => {
    const m = enemiesAct(meet(sturdy(hero('wizard', 3, 'bulwark-sigil')), ['goblin']), MISS);
    expect(lost(firstActs(m, HIT))).toBe(0);
  });
});

describe('Ironheart Brooch', () => {
  const start = () => meet(sturdy(hero('fighter', 3, 'ironheart-brooch')), ['goblin'], [900]);

  it('blocks everything with the first Guard, and half with the next', () => {
    const first = enemiesAct(guard(start()), CRIT);
    expect(lost(first)).toBe(0);
    const second = enemiesAct(guard(first), CRIT);
    expect(lost(second)).toBeGreaterThan(0);
  });

  it('does nothing without a Guard, which leaves it for later', () => {
    const hurt = enemiesAct(start(), CRIT);
    expect(lost(hurt)).toBeGreaterThan(0);
    expect(lost(enemiesAct(guard(hurt), CRIT))).toBe(lost(hurt));
  });
});

describe('Band of Renewal', () => {
  it('gives back 50% of what the fight took', () => {
    const start = atHp(meet(sturdy(hero('wizard', 3, 'band-of-renewal')), ['goblin'], [1]), 150);
    const hurt = enemiesAct(start, HIT);
    expect(hurt.character.hp.current).toBe(142);
    const won = swing(hurt);
    expect(won.state.status).toBe('player-victory');
    expect(won.character.hp.current).toBe(146);
  });

  it('does not count HP you paid with', () => {
    const start = meet(sturdy(hero('wizard', 3, 'band-of-renewal', 'red-ledger')), ['goblin', 'goblin'], [1, 1]);
    const poor = { ...start, character: { ...start.character, resources: { ...start.character.resources, spellSlots: { 1: 0, 2: 0 } } } };
    const paid = cast(poor, 'magic-missile');
    expect(lost(paid)).toBe(20);
    expect(lost(swing(again(paid), 1))).toBe(20);
  });
});

describe('Wardstone of the Unbroken', () => {
  const small = (...worn: string[]) => meet(sturdy(hero('wizard', 3, ...worn), 21), ['goblin']);

  it('takes no more than 33% of your maximum HP in one hit', () => {
    expect(lost(firstActs(small('wardstone-of-the-unbroken'), CRIT))).toBe(6);
    expect(lost(firstActs(small(), CRIT))).toBe(14);
    expect(lost(firstActs(meet(sturdy(hero('wizard', 3, 'wardstone-of-the-unbroken')), ['goblin']), CRIT))).toBe(14);
  });

  it('shows in what the enemies announce', () => {
    expect(foe(small('wardstone-of-the-unbroken')).intent).toMatchObject({ damageMin: 3, damageMax: 6 });
    expect(foe(small()).intent).toMatchObject({ damageMin: 3, damageMax: 8 });
  });
});

describe('Ring of the Restless Lich', () => {
  const dying = () => atHp(meet(sturdy(hero('wizard', 3, 'ring-of-the-restless-lich')), ['goblin'], [900]), 1);

  it('brings you back with 50% of your maximum HP, once a run', () => {
    const back = firstActs(dying(), HIT);
    expect(back.state.status).toBe('active');
    expect(back.character.hp.current).toBe(100);
    expect(lastPower(back)).toBe('ring-of-the-restless-lich');
    const later = atHp(meet(back.character, ['goblin'], [900]), 1);
    expect(firstActs(later, HIT).state.status).toBe('player-defeat');
  });

  it('is not used while something else keeps you up', () => {
    const m = atHp(rage(meet(sturdy(hero('barbarian', 3, 'ring-of-the-restless-lich', ...wholeSet('bloodrage-wrath'))), ['goblin'], [900])), 1);
    const saved = firstActs(m, HIT);
    expect(saved.character.hp.current).toBe(1);
    expect(saved.character.delveBudgets?.cameBack).toBeUndefined();
  });
});

describe("Sage's Diadem", () => {
  it('makes the first costly move of each fight free', () => {
    const m = meet(hero('wizard', 3, 'sages-diadem'), ['goblin'], [900]);
    const first = cast(m, 'magic-missile');
    expect(slots(first)).toBe(slots(m));
    expect(slots(cast(again(first), 'magic-missile'))).toBe(slots(m) - 1);
    expect(slots(cast(meet(first.character, ['goblin']), 'magic-missile'))).toBe(slots(m));
  });

  it('covers Ki and Cunning Action too, and is not spent by free moves', () => {
    const monk = meet(hero('monk', 5, 'sages-diadem'), ['goblin'], [900]);
    expect(flurry(swing(monk)).character.resources.kiPointsRemaining).toBe(5);
    const rogue = meet(hero('rogue', 3, 'sages-diadem'), ['goblin'], [900]);
    const hidden = cunning({ ...rogue, choice: 'hide' });
    expect(hidden.character.resources.cunningActionUsesRemaining).toBe(rogue.character.resources.cunningActionUsesRemaining);
    const wizard = meet(hero('wizard', 3, 'sages-diadem'), ['goblin'], [900]);
    expect(slots(cast(again(cast(wizard, 'fire-bolt')), 'magic-missile'))).toBe(slots(wizard));
  });

  it('leaves what costs no points alone', () => {
    const m = swing(swing(meet(hero('fighter', 5, 'sages-diadem'), ['goblin'], [900])));
    expect(m.character.resources.actionSurgeRemaining).toBe(1);
    expect(surge(m).character.resources.actionSurgeRemaining).toBe(0);
  });
});

describe("Hunter's Eye", () => {
  const start = (...worn: string[]) => {
    const m = meet(sturdy(hero('ranger', 1, ...worn)), ['goblin', 'bandit-captain']);
    return { ...m, state: patchFoe(m.state, 0, { hp: { max: 1000, current: 40, temp: 0 } }) };
  };
  const base = damageOf(start());

  it('does 33% more to the enemy with the most HP, and 33% less to the rest', () => {
    const m = start('hunters-eye');
    expect(damageOf(m, 1)).toBe(Math.round(base * 1.33));
    expect(damageOf(m, 0)).toBe(Math.round(base * 0.67));
  });

  it('can be pointed at another one, once and before the first move', () => {
    const m = start('hunters-eye'), other = foe(m, 0).id;
    expect(canChoosePrey(m.state, m.character)).toBe(true);
    const chosen = { ...m, state: choosePrey(m.state, m.character, other) };
    expect(damageOf(chosen, 0)).toBe(Math.round(base * 1.33));
    expect(choosePrey(chosen.state, m.character, foe(m, 1).id)).toBe(chosen.state);
    const shot = swing(m, 1);
    expect(canChoosePrey(shot.state, shot.character)).toBe(false);
  });

  it('ends when that enemy dies', () => {
    const m = start('hunters-eye');
    const dead = swing({ ...m, state: patchFoe(m.state, 1, { hp: { max: 1000, current: 1, temp: 0 } }) }, 1);
    expect(hpLeft(dead)[1]).toBe(0);
    expect(damageOf(again(dead), 0)).toBe(base);
  });
});

describe('Gauntlets of the Titan', () => {
  it('does 50% more to enemies above 75% HP', () => {
    const at = (hp: number, ...worn: string[]) => damageOf(meet(hero('ranger', 1, ...worn), ['goblin'], [hp]));
    expect(at(751, 'gauntlets-of-the-titan')).toBe(Math.round(at(751) * 1.5));
    expect(at(750, 'gauntlets-of-the-titan')).toBe(at(750));
  });
});

describe("Reaver's Chain", () => {
  const start = (hp: number) => meet(hero('ranger', 1, 'reavers-chain'), ['goblin', 'goblin'], [hp, 900]);
  const base = damageOf(start(900));

  it('kills an enemy your hit leaves below 12% HP', () => {
    const after = swing(start(119 + base));
    expect(hpLeft(after)[0]).toBe(0);
    expect(lastPower(after)).toBe('reavers-chain');
  });

  it('needs to go below, and needs a hit', () => {
    expect(hpLeft(swing(start(120 + base)))[0]).toBe(120);
    expect(hpLeft(swing(start(100), 0, MISS))[0]).toBe(100);
  });
});

describe("Duelist's Whetstone", () => {
  const start = () => meet(hero('ranger', 1, 'duelists-whetstone'), ['goblin', 'goblin'], [900, 900]);
  const base = damageOf(start());

  it('does 10% more for each hit in a row on the same enemy, up to 50%', () => {
    let m = start();
    const taken: number[] = [];
    for (let i = 0; i < 8; i++) {
      const next = swing(again(m));
      taken.push(hpLeft(m)[0] - hpLeft(next)[0]);
      m = next;
    }
    expect(taken).toEqual([1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.5, 1.5].map((k) => Math.round(base * k)));
  });

  it('starts over with another enemy, and not with a miss', () => {
    const two = again(swing(again(swing(start()))));
    expect(damageOf(two, 0)).toBe(Math.round(base * 1.2));
    expect(damageOf(again(swing(two, 0, MISS)), 0)).toBe(Math.round(base * 1.2));
    const other = again(swing(two, 1));
    expect(two.state).not.toBe(other.state);
    expect(hpLeft(two)[1] - hpLeft(other)[1]).toBe(base);
    expect(damageOf(other, 0)).toBe(base);
  });
});

describe('Mask of the Perfect Kill', () => {
  it('gives an extra turn for an enemy taken from full HP to 0 in one turn', () => {
    const m = meet(hero('fighter', 5, 'mask-of-the-perfect-kill'), ['goblin', 'goblin'], [6, 900], { full: true });
    const once = swing(m, 0, HIT, 'low');
    expect(hpLeft(once)[0]).toBeGreaterThan(0);
    const after = swing(once, 0, HIT);
    expect(hpLeft(after)[0]).toBe(0);
    expect(extraTurns(after)).toBe(1);
    expect(lastPower(after)).toBe('mask-of-the-perfect-kill');
  });

  it('gives nothing for one that was hurt, or that takes two turns', () => {
    expect(extraTurns(swing(meet(hero('fighter', 5, 'mask-of-the-perfect-kill'), ['goblin', 'goblin'], [1, 900])))).toBe(0);
    const slow = meet(sturdy(hero('fighter', 1, 'mask-of-the-perfect-kill')), ['goblin', 'goblin'], [15, 900], { full: true });
    const later = swing(enemiesAct(swing(slow, 0, HIT, 'low'), MISS), 0, HIT);
    expect(hpLeft(later)[0]).toBe(0);
    expect(extraTurns(later)).toBe(0);
  });
});

it('never gives two extra turns in a round, whatever is worn', () => {
  const m = meet(sturdy(hero('fighter', 5, 'early-bird', 'the-tally', 'widows-plate', 'mask-of-the-perfect-kill')), ['goblin', 'goblin', 'goblin'], [1, 1, 900], { full: true });
  const second = pass(swing(swing(m), 1));
  expect(extraTurns(second)).toBe(0);
  expect(extraTurns(rage(second))).toBe(0);
});
