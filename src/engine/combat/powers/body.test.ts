import { describe, expect, it } from 'vitest';
import {
  again, atHp, cast, CRIT, damageOf, enemiesAct, extraTurns, firstActs, foe, hero, HIT, hpLeft, lastPower, meet, MISS, noRescue, pass, sturdy, swing, type Moment,
} from '../../../test/powers';
import { useCunningAction as cunning } from '../cunningAction';
import { useDivineSmite as smite } from '../paladin';
import { guard } from '../guard';
import { useFlurryOfBlows as flurry } from '../monk';
import { useMartialDefense as brace, useMartialOffense as offense } from '../martialResource';
import { canCastSpell } from '../spells';
import { currentCombatantId, hasRemainingTurnPlay } from '../turn';
import { costlyMoves } from './turns';

const lost = (m: Moment) => m.character.hp.max - m.character.hp.current;

describe("Widow's Plate", () => {
  it('gives 2 turns in a row once, when you fall below half HP', () => {
    const start = atHp(meet(sturdy(hero('fighter', 3, 'widows-plate'), 40), ['goblin']), 22);
    const after = firstActs(start, HIT);
    expect(after.character.hp.current).toBeLessThan(20);
    expect(extraTurns(after)).toBe(1);
    expect(lastPower(after)).toBe('widows-plate');
    const first = pass(after), second = pass(first);
    expect([first, second].map((m) => currentCombatantId(m.state))).toEqual(['player', 'player']);
    expect(currentCombatantId(pass(second).state)).not.toBe('player');
    expect(extraTurns(firstActs(atHp(second, 22), HIT))).toBe(0);
  });

  it('does not free a hero who is held', () => {
    const after = firstActs(atHp(meet(sturdy(hero('fighter', 3, 'widows-plate'), 40), ['goblin']), 22), HIT);
    const held = { ...after, character: { ...after.character, conditions: [{ name: 'paralyzed' as const, duration: { kind: 'rounds' as const, value: 5 }, saveDC: 99, saveAbility: 'wis' as const }] } };
    const first = pass(held), second = pass(first);
    expect([first, second].map((m) => m.character.actionEconomy.actionUsed)).toEqual([true, true]);
    expect(second.character.conditions[0].duration).toEqual({ kind: 'rounds', value: 3 });
  });

  it('does nothing above half HP', () => {
    expect(extraTurns(firstActs(atHp(meet(sturdy(hero('fighter', 3, 'widows-plate'), 40), ['goblin']), 40), HIT))).toBe(0);
  });
});

describe('Briar Coat', () => {
  const start = () => meet(sturdy(hero('barbarian', 3, 'briar-coat')), ['goblin', 'goblin'], [900, 900]);

  it('gives an enemy the same damage it does to your guard', () => {
    const after = firstActs(guard(start()), HIT);
    expect(lost(after)).toBeGreaterThan(0);
    expect(hpLeft(after)).toEqual([900 - lost(after), 900]);
    expect(lastPower(after)).toBe('briar-coat');
  });

  it('does nothing without the Guard, or when they miss', () => {
    expect(hpLeft(enemiesAct(start(), HIT))).toEqual([900, 900]);
    expect(hpLeft(enemiesAct(guard(start()), MISS))).toEqual([900, 900]);
  });
});

describe('Slow Debt', () => {
  const start = () => meet(sturdy(hero('wizard', 3, 'slow-debt')), ['goblin'], [900]);

  it('takes a hit in 3 parts, one a turn', () => {
    const hit = firstActs(start(), HIT);
    expect(lost(hit)).toBe(4);
    const second = pass(hit);
    expect(lost(second)).toBe(6);
    const third = enemiesAct(second, MISS);
    expect(lost(third)).toBe(8);
    expect(lost(enemiesAct(third, MISS))).toBe(8);
  });

  it('forgets what is left when the fight ends', () => {
    const hit = firstActs(meet(sturdy(hero('wizard', 3, 'slow-debt')), ['goblin'], [1]), HIT);
    const won = swing(pass(hit));
    expect(won.state.status).toBe('player-victory');
    expect(lost(won)).toBe(6);
    expect(lost(meet(won.character, ['goblin']))).toBe(6);
  });

  it('can still kill you later', () => {
    const hit = noRescue(atHp(firstActs(start(), HIT), 2));
    expect(pass(hit).state.status).toBe('player-defeat');
  });
});

describe("Fencer's Coat", () => {
  const start = (...monsters: string[]) => meet(sturdy(hero('wizard', 3, 'fencers-coat')), monsters);

  it('makes the first attack of each round miss, even a 20, and the rest do 50% more', () => {
    const one = enemiesAct(start('goblin'), CRIT);
    expect(lost(one)).toBe(0);
    expect(lastPower(one)).toBe('fencers-coat');
    expect(lost(enemiesAct(one, HIT))).toBe(0);
    expect(lost(enemiesAct(start('goblin', 'goblin'), HIT))).toBe(12);
    expect(lost(enemiesAct(start('goblin', 'goblin', 'goblin'), HIT))).toBe(24);
  });

  it('announces what will really come', () => {
    const m = start('goblin', 'goblin');
    const intents = [0, 1].map((i) => foe(m, i).intent!);
    expect(intents.map((i) => [i.damageMin, i.damageMax])).toEqual([[0, 0], [5, 12]]);
  });
});

describe('Red Ledger', () => {
  const start = (level = 3) => {
    const m = meet(sturdy(hero('wizard', level, 'red-ledger')), ['goblin'], [900]);
    return { ...m, character: { ...m.character, resources: { ...m.character.resources, spellSlots: { 1: 0, 2: 0 } } } };
  };

  it('pays 10% of your maximum HP per spell level when there is no slot', () => {
    const m = start();
    expect(canCastSpell(m.character, 'magic-missile', m.state).ok).toBe(true);
    const after = cast(m, 'magic-missile');
    expect(after.cast).toBe(true);
    expect(lost(after)).toBe(20);
    expect(after.character.resources.spellSlots![1]).toBe(0);
  });

  it('pays only for the points that are missing', () => {
    const m = meet(sturdy(hero('fighter', 5, 'red-ledger')), ['goblin'], [900]);
    const poor = { ...m, character: { ...m.character, resources: { ...m.character.resources, martialPointsRemaining: 1 } } };
    const after = offense(poor);
    expect(after.character.resources.martialPointsRemaining).toBe(0);
    expect(lost(after)).toBe(20);
  });

  it('does not pay with your last HP, and leaves you alone while you have points', () => {
    const m = atHp(start(), 20);
    expect(cast(m, 'magic-missile').cast).toBe(false);
    const rich = meet(sturdy(hero('wizard', 3, 'red-ledger')), ['goblin'], [900]);
    expect(lost(cast(rich, 'magic-missile'))).toBe(0);
  });

  it('pays for a smite with no slots left', () => {
    const m = meet(sturdy(hero('paladin', 5, 'red-ledger')), ['goblin'], [900]);
    const empty = { ...m, character: { ...m.character, resources: { ...m.character.resources, spellSlots: { 1: 0, 2: 0 } } } };
    const armed = smite(empty);
    expect(lost(armed)).toBe(20);
    expect(damageOf(armed)).toBeGreaterThan(damageOf(empty));
  });
});

describe('Scar Coat', () => {
  const start = () => meet(sturdy(hero('barbarian', 3, 'scar-coat')), ['goblin'], [900]);

  it('adds the damage taken since your last hit to the next one, once', () => {
    const base = damageOf(start());
    const hurt = enemiesAct(enemiesAct(start(), HIT), HIT);
    expect(lost(hurt)).toBeGreaterThan(0);
    const missed = again(swing(hurt, 0, MISS));
    const paid = swing(missed);
    expect(900 - hpLeft(paid)[0]).toBe(base + lost(hurt));
    expect(damageOf(again(paid))).toBe(base);
  });

  it('adds nothing when nothing hurt you', () => {
    expect(damageOf(enemiesAct(start(), MISS))).toBe(damageOf(start()));
  });
});

describe("Fool's Motley", () => {
  const free = (m: Moment) => m.state.powers?.freeMove;

  it('makes one move a turn cost nothing, and says which', () => {
    let m = meet(sturdy(hero('monk', 5, 'fools-motley')), ['goblin'], [900]);
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      seen.add(free(m)!);
      if (free(m) === 'flurry-of-blows') {
        const before = m.character.resources.kiPointsRemaining;
        expect(flurry(m).character.resources.kiPointsRemaining).toBe(before);
      }
      m = enemiesAct(m, MISS);
    }
    expect([...seen].sort()).toEqual(costlyMoves(m.character).sort());
    expect(seen.size).toBeGreaterThan(2);
  });

  it('charges for every other move', () => {
    const m = meet(sturdy(hero('rogue', 3, 'fools-motley')), ['goblin'], [900]);
    const uses = m.character.resources.cunningActionUsesRemaining!;
    const at = (freeMove: string) => ({ ...m, state: { ...m.state, powers: { ...m.state.powers, freeMove } } });
    expect(cunning({ ...at('cunning-action'), choice: 'hide' }).character.resources.cunningActionUsesRemaining).toBe(uses);
    expect(cunning({ ...at('flurry-of-blows'), choice: 'hide' }).character.resources.cunningActionUsesRemaining).toBe(uses - 1);
  });

  it('keeps the turn open for a free move, and for no other', () => {
    const m = meet(sturdy(hero('rogue', 3, 'fools-motley')), ['goblin'], [900]);
    const done = { ...m.character, resources: { cunningActionUsesRemaining: 0 }, actionEconomy: { actionUsed: true, bonusActionUsed: false, reactionUsed: false } };
    const open = (freeMove: string) => hasRemainingTurnPlay(done, { ...m.state, powers: { freeMove } });
    expect([open('cunning-action'), open('flurry-of-blows')]).toEqual([true, false]);
  });

  it('lets a spell be cast with no slots left', () => {
    const m = meet(sturdy(hero('wizard', 3, 'fools-motley')), ['goblin'], [900]);
    const empty = { state: { ...m.state, powers: { ...m.state.powers, freeMove: 'magic-missile' } }, character: { ...m.character, resources: { ...m.character.resources, spellSlots: { 1: 0, 2: 0 } } } };
    const after = cast(empty, 'magic-missile');
    expect(after.cast).toBe(true);
    expect(after.character.resources.spellSlots![1]).toBe(0);
  });

  it('counts a free move like any other', () => {
    const m = meet(sturdy(hero('fighter', 5, 'fools-motley')), ['goblin'], [900]);
    const at = { ...m, state: { ...m.state, powers: { freeMove: 'martial-defense' } } };
    const points = m.character.resources.martialPointsRemaining;
    const after = brace(at);
    expect(after.character.resources.martialPointsRemaining).toBe(points);
    expect(after.character.incomingDamageReduction).toBeGreaterThan(0);
  });
});
