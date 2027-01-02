import { describe, expect, it } from 'vitest';
import { listBlessings } from '../../../content/blessings';
import {
  again, atHp, cast, CRIT, damageOf, dress, enemiesAct, firstActs, foe, hero, HIT, hpLeft, knowing, meet, MISS, sturdy, swing, type Moment,
} from '../../../test/powers';
import { makeHero } from '../../../test/fight';
import { guard } from '../guard';
import { useRage } from '../rage';
import { computeAC, critRange } from '../../character/derived';
import { heal } from '../../character/heal';
import { spellSaveDC } from '../spells';
import { applyPlayerCondition } from '../playerConditions';
import { armorNow, soften } from './defence';
import { setActiveRoller } from '../../dice';

const fighter = (...ids: string[]) => sturdy(hero('fighter', 5, ...ids));
const wizard = (...ids: string[]) => knowing(sturdy(hero('wizard', 5, ...ids)), 'fire-bolt', 'fireball', 'magic-missile');
const fight = (...ids: string[]) => meet(fighter(...ids), ['goblin'], [900]);
const plain = damageOf(fight());
/** What comes of it with 400 different dice for what happens only sometimes. */
const often = <T>(what: () => T): T[] => Array.from({ length: 400 }, (_, seed) => {
  setActiveRoller(seed + 1);
  return what();
});
const share = (all: boolean[]) => all.filter(Boolean).length / all.length;
const on = (m: Moment, round: number): Moment => ({ ...m, state: { ...m.state, round } });
const taken = (m: Moment, after: Moment) => m.character.hp.current - after.character.hp.current;

describe('there are 36 blessings', () => {
  it('4 for each of 8 gods, and 4 of two gods', () => {
    expect([listBlessings().filter((b) => b.gods.length === 1).length, listBlessings().filter((b) => b.gods.length === 2).length]).toEqual([32, 4]);
  });
});

describe('Ares', () => {
  it('Fury: the first hit of the fight does double damage, and the next one does not', () => {
    const m = fight('ares-fury'), first = swing(m);
    expect(900 - hpLeft(first)[0]).toBe(2 * plain);
    expect(damageOf(again(first))).toBe(plain);
  });

  it('Fury waits for a hit: a miss does not use it up', () => {
    expect(damageOf(again(swing(fight('ares-fury'), 0, MISS)))).toBe(2 * plain);
  });

  it('Bloodfury: 30% more below half HP, and nothing at half', () => {
    const m = fight('ares-bloodfury');
    expect([damageOf(atHp(m, 99)), damageOf(atHp(m, 100))]).toEqual([Math.round(plain * 1.3), plain]);
  });

  it('March: 10% more for each enemy killed', () => {
    const m = meet(fighter('ares-march'), ['goblin', 'goblin', 'goblin'], [1, 1, 900]);
    const one = again(swing(m, 0)), two = again(swing(one, 1));
    expect([damageOf(one, 2), damageOf(two, 2)]).toEqual([Math.round(plain * 1.1), Math.round(plain * 1.2)]);
  });

  it('Hunger: a crit heals 8% of max HP', () => {
    const m = atHp(fight('ares-hunger'), 100);
    expect([swing(m, 0, CRIT).character.hp.current, swing(m, 0, HIT).character.hp.current]).toEqual([116, 100]);
  });
});

describe('Tyche', () => {
  it('Coin: half of the misses are tried again at once, and only one a turn', () => {
    const m = fight('tyche-coin');
    const tries = often(() => swing(m, 0, [MISS, HIT]));
    expect(share(tries.map((after) => hpLeft(after)[0] === 900 - plain))).toBeCloseTo(0.5, 1);
    const fell = often(() => swing(m, 0, MISS)).find((after) => after.state.attackEvents?.length === 2)!;
    expect(share(often(() => hpLeft(swing({ ...fell, character: again(fell).character }, 0, [MISS, HIT]))[0] < 900))).toBe(0);
  });

  it('Coin: a spell that everybody resisted may be thrown again, and nothing more is paid', () => {
    const m = meet(wizard('tyche-coin'), ['goblin'], [900]);
    const casts = often(() => cast(m, 'fireball', 0, [19, 2]));
    const whole = 900 - hpLeft(cast(meet(wizard(), ['goblin'], [900]), 'fireball', 0, 2))[0];
    const twice = casts.filter((after) => 900 - hpLeft(after)[0] >= whole);
    expect(twice.length / casts.length).toBeCloseTo(0.5, 1);
    const paid = m.character.resources.spellSlots![3]! - 1;
    expect([twice[0].character.resources.spellSlots![3], twice[0].character.actionEconomy.actionUsed]).toEqual([paid, true]);
  });

  it('Gambit: between 50% and 200% of the damage', () => {
    const m = fight('tyche-gambit'), hits = often(() => damageOf(m));
    expect(Math.min(...hits)).toBeGreaterThanOrEqual(Math.round(plain * 0.5));
    expect(Math.min(...hits)).toBeLessThan(plain * 0.6);
    expect(Math.max(...hits)).toBeLessThanOrEqual(plain * 2);
    expect(Math.max(...hits)).toBeGreaterThan(plain * 1.9);
  });

  it('Purse: 1 enemy in 5 drops a healing potion', () => {
    const potions = (m: Moment) => m.character.inventory.filter((ref) => ref.itemId === 'potion-of-healing').length;
    const m = meet(fighter('tyche-purse'), ['goblin'], [1]);
    expect(share(often(() => potions(swing(m)) > potions(m)))).toBeCloseTo(0.2, 1);
  });

  it('Wink: crits start 2 numbers earlier', () => {
    expect([critRange(hero('rogue', 1))[0], critRange(hero('rogue', 1, 'tyche-wink'))[0]]).toEqual([20, 18]);
    expect(swing(meet(sturdy(hero('rogue', 1, 'tyche-wink')), ['goblin'], [900]), 0, 18).state.lastAttack?.crit).toBe(true);
  });

  it('Wink: an enemy that rolls 3 or less against a spell takes a crit', () => {
    const lost = (save: number) => 900 - hpLeft(cast(meet(wizard('tyche-wink'), ['goblin'], [900]), 'fireball', 0, save))[0];
    expect(lost(3)).toBe(2 * lost(4));
  });
});

describe('Argus', () => {
  it('Aegis: guarding gives 10% of max HP as temporary HP', () => {
    const m = fight('argus-aegis');
    expect(guard(m).character.hp.temp).toBe(20);
  });

  it('Vigil: +3 Armor at full HP', () => {
    const bare = computeAC(fighter()), hurt = atHp(fight('argus-vigil'), 199).character;
    expect([computeAC(fighter('argus-vigil')) - bare, computeAC(hurt) - bare]).toEqual([3, 0]);
  });

  it('Watch: an attack that took a turn to prepare does half damage', () => {
    const blow = (charged: boolean, ...ids: string[]) => {
      const { state, character } = fight(...ids);
      return soften({ ...state, evasionWindowActive: charged }, character, 40, true).amount;
    };
    expect([blow(true, 'argus-watch'), blow(false, 'argus-watch'), blow(true)]).toEqual([20, 40, 40]);
  });

  it('Rampart: the guard is still up after the next turn, and down after the one that follows', () => {
    const up = (m: Moment) => m.character.guarding === true;
    const one = enemiesAct(guard(fight('argus-rampart')), MISS), two = enemiesAct(one, MISS);
    expect([up(one), up(two)]).toEqual([true, false]);
    expect(up(enemiesAct(guard(fight()), MISS))).toBe(false);
  });
});

describe('Hecate', () => {
  it('Acuity: 15% less is 3 numbers of the d20', () => {
    expect(spellSaveDC(wizard('hecate-acuity')) - spellSaveDC(wizard())).toBe(3);
  });

  it('Surge: 30% more for spells with a slot, and none for free ones', () => {
    const lost = (spell: string, ...ids: string[]) => 900 - hpLeft(cast(meet(wizard(...ids), ['goblin'], [900]), spell))[0];
    expect(lost('fireball', 'hecate-surge')).toBe(Math.round(lost('fireball') * 1.3));
    expect(lost('fire-bolt', 'hecate-surge')).toBe(lost('fire-bolt'));
  });

  it('Echo: a free spell hits twice for 60%', () => {
    const lost = (spell: string, ...ids: string[]) => 900 - hpLeft(cast(meet(wizard(...ids), ['goblin'], [900]), spell))[0];
    expect(lost('fire-bolt', 'hecate-echo')).toBe(2 * Math.round(lost('fire-bolt') * 0.6));
    expect(lost('fireball', 'hecate-echo')).toBe(lost('fireball'));
  });

  it('Reserve: the best slot used comes back after the fight, up to level 3', () => {
    const m = meet(wizard('hecate-reserve'), ['goblin'], [1]);
    const left = { ...m.character.resources.spellSlots!, 3: 0, 1: 1 };
    const won = swing({ ...m, character: { ...m.character, resources: { ...m.character.resources, spellSlots: left } } });
    expect(won.state.status).toBe('player-victory');
    expect(won.character.resources.spellSlots).toEqual({ ...left, 3: 1 });
  });

  it('Reserve: a hero with points starts each fight with 2 more', () => {
    const points = (...ids: string[]) => fight(...ids).character.resources.martialPointsRemaining!;
    expect(points('hecate-reserve') - points()).toBe(2);
  });
});

describe('Eos', () => {
  it('Dawn: 15% of max HP as temporary HP', () => {
    expect([fight('eos-dawn').character.hp.temp, fight().character.hp.temp]).toEqual([30, 0]);
  });

  it('Mantle: 4 less on the d20 of every enemy, in the first round only', () => {
    // The lowest face that hits without it.
    const needs = (m: Moment) => [...Array(18).keys()].map((n) => n + 2).find((face) => firstActs(m, face).character.hp.current < m.character.hp.current)!;
    expect(needs(fight('eos-mantle')) - needs(fight())).toBe(4);
    expect(needs(on(fight('eos-mantle'), 2))).toBe(needs(on(fight(), 2)));
  });

  it('Ember: 10% of max HP after the fight', () => {
    const won = swing(atHp(meet(fighter('eos-ember'), ['goblin'], [1]), 100));
    expect(won.character.hp.current).toBe(120);
  });

  it('Renewal: heals do 50% more', () => {
    const hurt = { ...fighter('eos-renewal'), hp: { max: 200, current: 100, temp: 0 } };
    expect(heal(hurt, 20).hp.current).toBe(130);
  });
});

describe('Selene', () => {
  it('Clarity: 10% is 2 on the d20, with weapons and with spells', () => {
    const total = (...ids: string[]) => swing(fight(...ids)).state.lastAttack!.total;
    expect(total('selene-clarity') - total()).toBe(2);
    expect(spellSaveDC(wizard('selene-clarity')) - spellSaveDC(wizard())).toBe(2);
  });

  it('Beacon: nothing misses an enemy below half HP', () => {
    const at = (hp: number) => damageOf(meet(fighter('selene-beacon'), ['goblin'], [hp]), 0, MISS);
    expect([at(499) > 0, at(500)]).toEqual([true, 0]);
  });

  it('Veil: the first attack misses, and the second does not', () => {
    const m = meet(fighter('selene-veil'), ['goblin', 'goblin'], [900, 900]), bare = meet(fighter(), ['goblin', 'goblin'], [900, 900]);
    const both = taken(bare, enemiesAct(bare));
    expect(taken(m, enemiesAct(m))).toBe(both / 2);
  });

  it('Tide: the first hit of round 3 is a crit, and of round 2 it is not', () => {
    const crit = (round: number) => swing(on(fight('selene-tide'), round)).state.lastAttack?.crit;
    expect([crit(1), crit(2), crit(3), crit(6)]).toEqual([false, false, true, true]);
    expect(swing(again(swing(on(fight('selene-tide'), 3)))).state.lastAttack?.crit).toBe(false);
  });
});

describe('Atlas', () => {
  const hit = (m: Moment) => taken(m, firstActs(m));

  it('Crown: 15% more max HP', () => {
    const { max } = hero('fighter', 5).hp;
    expect(hero('fighter', 5, 'atlas-crown').hp.max).toBe(Math.round(max * 1.15));
  });

  it('Forbearance: 25% less below half HP', () => {
    const m = fight('atlas-forbearance'), full = hit(fight());
    expect([hit(atHp(m, 99)), hit(atHp(m, 100))]).toEqual([Math.round(full * 0.75), full]);
  });

  it('Shoulders: the first hit of a round is whole and the others do 25% less', () => {
    const m = meet(fighter('atlas-shoulders'), ['goblin', 'goblin', 'goblin'], [900, 900, 900]), one = hit(fight());
    expect(taken(m, enemiesAct(m))).toBe(one + 2 * Math.round(one * 0.75));
  });

  it('Patience: conditions last 1 turn less, and one of 1 turn does nothing', () => {
    const lasting = (rounds: number, ...ids: string[]) => {
      const c = applyPlayerCondition(fighter(...ids), { name: 'poisoned', rounds }).conditions[0];
      return c?.duration.kind === 'rounds' ? c.duration.value : 0;
    };
    expect([lasting(3, 'atlas-patience'), lasting(1, 'atlas-patience'), lasting(3)]).toEqual([2, 0, 3]);
  });
});

describe('Silvanus', () => {
  it('Thorn: 25% of the hit goes back', () => {
    const m = fight('silvanus-thorn'), after = firstActs(m);
    expect(900 - foe(after).hp.current).toBe(Math.round(taken(m, after) * 0.25));
  });

  it('Root: +1 Armor for each living enemy after the first', () => {
    const bonus = (n: number) => {
      const m = meet(fighter('silvanus-root'), Array(n).fill('goblin'), Array(n).fill(900));
      return armorNow(m.state, m.character) - computeAC(m.character);
    };
    expect([bonus(1), bonus(2), bonus(4)]).toEqual([0, 1, 3]);
  });

  it('Communion: 2 max HP for each fight won', () => {
    expect(swing(meet(fighter('silvanus-communion'), ['goblin'], [1])).character.hp.max).toBe(202);
  });

  it('Venom: 3 damage a turn for 3 turns in chapter 1, and 1 more for every 2 chapters', () => {
    const turns = (chapter: number) => {
      let m = swing({ ...fight('silvanus-venom'), state: { ...fight('silvanus-venom').state, chapter } });
      return [1, 2, 3, 4].map(() => {
        const before = hpLeft(m)[0];
        m = enemiesAct(m, MISS);
        return before - hpLeft(m)[0];
      });
    };
    expect([turns(1), turns(2), turns(7)]).toEqual([[3, 3, 3, 0], [4, 4, 4, 0], [6, 6, 6, 0]]);
  });
});

describe('the ones of two gods', () => {
  it('Winning Streak: 10% more for each crit', () => {
    const one = again(swing(fight('winning-streak'), 0, CRIT)), two = again(swing(one, 0, CRIT));
    expect([damageOf(one), damageOf(two)]).toEqual([Math.round(plain * 1.1), Math.round(plain * 1.2)]);
  });

  it('Hedge: an attack on a raised guard costs half of the weapon damage, hit or miss', () => {
    const lost = (face: number, ...ids: string[]) => 900 - hpLeft(firstActs(guard(fight(...ids)), face))[0];
    expect(lost(MISS, 'hedge')).toBeGreaterThan(0);
    expect([lost(HIT, 'hedge'), lost(MISS)]).toEqual([lost(MISS, 'hedge'), 0]);
  });

  it('New Moon: the first spell is whole and double whatever the enemy rolls, and the second is an ordinary one', () => {
    const at = (m: Moment, save: number) => cast(m, 'fireball', 0, save), lost = (a: Moment, b: Moment) => hpLeft(a)[0] - hpLeft(b)[0];
    const m = meet(wizard('new-moon'), ['goblin'], [900]), bare = meet(wizard(), ['goblin'], [900]);
    const first = at(m, 19), whole = lost(bare, at(bare, 2));
    expect(lost(m, first)).toBe(2 * whole);
    expect(lost(again(first), at(again(first), 19))).toBe(lost(bare, at(bare, 19)));
  });

  it('Long Morning: temporary HP adds up', () => {
    const temp = (...ids: string[]) => guard(fight('eos-dawn', 'argus-aegis', ...ids)).character.hp.temp;
    expect([temp(), temp('long-morning')]).toEqual([30, 50]);
  });

  it("Long Morning: the bear's hide adds up too", () => {
    const bear = { ...makeHero('barbarian', 10), subclassId: 'totem-warrior' as const };
    const temp = (...ids: string[]) => {
      const m = meet(dress({ ...bear, hp: { max: 100, current: 100, temp: 0 } }, 'eos-dawn', ...ids), ['goblin'], [900]);
      return useRage(m).character.hp.temp - m.character.hp.temp;
    };
    expect([temp(), temp('long-morning')]).toEqual([0, 10]);
  });
});

describe('a sealed room', () => {
  it('no blessing works', () => {
    const m = fight('ares-fury');
    expect(damageOf({ ...m, character: { ...m.character, blessingsSealed: true } })).toBe(plain);
  });
});
