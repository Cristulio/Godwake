import { describe, expect, it } from 'vitest';
import { makeHero, patchFoe } from '../../../test/fight';
import { logLine } from '../../../test/logLine';
import {
  again, cast, damageOf, dice, dress, enemiesAct, firstActs, foe, hero, HIT, hpLeft, lastPower, meet, MISS, pass, sturdy, swing, type Moment,
} from '../../../test/powers';
import { canRingBell, ringBell } from './choices';
import { guard } from '../guard';
import { useElementalBurst as burst } from '../fourElements';
import { useFlurryOfBlows as flurry, usePatientDefense as patient, useStunningStrike as stunning } from '../monk';
import { startBardSong } from '../bard';
import { hasRemainingTurnPlay } from '../turn';

const saidSo = (m: Moment, key: string) => m.state.log.some((l) => logLine(key).test(l.text));

/** The headsman in his second phase, with his chop already raised. */
const raised = (character: ReturnType<typeof hero>, others: string[] = []): Moment => {
  const m = meet(character, ['bugbear-headsman', ...others]);
  const charging = {
    hp: { max: 1000, current: 400, temp: 0 },
    phasesEntered: [0],
    pendingTelegraph: { actionKind: 'attack' as const, actionName: 'Overhead Chop', resolveOnRound: 1 },
    intent: { kind: 'windup' as const, actionKind: 'attack' as const, actionName: 'Overhead Chop', imminent: true, damageMin: 5, damageMax: 19 },
  };
  return { ...m, state: patchFoe(m.state, 0, charging) };
};

describe('Tollgate', () => {
  it("answers a charged attack on the guard with the weapon's maximum damage", () => {
    const after = firstActs(guard(raised(sturdy(hero('fighter', 3, 'tollgate')))), MISS);
    // A longsword in one hand: 8, plus 2 of Strength at 15 or more.
    expect(400 - hpLeft(after)[0]).toBeGreaterThanOrEqual(8 + 2);
    expect(lastPower(after)).toBe('tollgate');
  });

  it('does nothing without the Guard', () => {
    expect(hpLeft(firstActs(raised(sturdy(hero('fighter', 3, 'tollgate'))), HIT))).toEqual([400]);
  });
});

describe('Low Door', () => {
  const start = () => meet(sturdy(hero('fighter', 3, 'low-door')), ['goblin', 'goblin'], [900, 900]);

  it('doubles your damage next turn to the enemy that missed your guard', () => {
    const base = damageOf(start());
    const after = enemiesAct(guard(start()), [MISS, HIT]);
    expect(damageOf(after, 0)).toBe(2 * base);
    expect(damageOf(after, 1)).toBe(base);
    expect(damageOf(enemiesAct(after, HIT), 0)).toBe(base);
  });

  it('does nothing without the Guard', () => {
    expect(damageOf(enemiesAct(start(), MISS), 0)).toBe(damageOf(start()));
  });
});

describe('Second Opinion', () => {
  const start = () => meet(hero('fighter', 5, 'second-opinion'), ['goblin'], [900]);

  it('makes the second attack of a turn hit when the first one missed', () => {
    const missed = swing(start(), 0, MISS);
    expect(missed.state.lastAttack!.hit).toBe(false);
    const second = swing(missed, 0, 1);
    expect(second.state.lastAttack!.hit).toBe(true);
    expect(hpLeft(second)[0]).toBeLessThan(900);
    expect(lastPower(second)).toBe('second-opinion');
    expect(swing(again(second), 0, MISS).state.lastAttack!.hit).toBe(false);
  });

  it('does nothing when the first one hit, or on the next turn', () => {
    expect(swing(swing(start(), 0, HIT), 0, 1).state.lastAttack!.hit).toBe(false);
    const one = meet(sturdy(hero('fighter', 3, 'second-opinion')), ['goblin'], [900]);
    const next = enemiesAct(swing(one, 0, MISS), MISS);
    expect(swing(next, 0, 1).state.lastAttack!.hit).toBe(false);
  });

  it('leaves the other hand to those whose school fights with two weapons', () => {
    const master = dress({ ...makeHero('fighter', 3), subclassId: 'battle-master' }, 'second-opinion');
    const both = swing(meet(master, ['goblin'], [900]), 0, [MISS, 1]);
    expect(both.state.attackEvents?.map((e) => e.hit)).toEqual([false, true]);
  });
});

describe("Crow's Foot", () => {
  it('delays a charged attack by 1 turn, once per enemy', () => {
    const start = raised(sturdy(hero('rogue', 5, 'crows-foot')));
    const hit = swing(start);
    expect(foe(hit).intent).toMatchObject({ kind: 'windup', imminent: false });
    expect(lastPower(hit)).toBe('crows-foot');
    const waited = enemiesAct(hit, HIT);
    expect(waited.character.hp.current).toBe(200);
    expect(foe(waited).intent).toMatchObject({ kind: 'windup', imminent: true });
    const late = enemiesAct(swing(waited), HIT);
    expect(late.character.hp.current).toBeLessThan(200);
  });

  it('needs a hit, and a charged attack on its way', () => {
    const start = raised(sturdy(hero('rogue', 5, 'crows-foot')));
    expect(enemiesAct(swing(start, 0, MISS), HIT).character.hp.current).toBeLessThan(200);
    const calm = meet(sturdy(hero('rogue', 5, 'crows-foot')), ['goblin'], [900]);
    expect(enemiesAct(swing(calm), HIT).character.hp.current).toBeLessThan(200);
  });
});

describe('Hollow Quiver', () => {
  const opened = (shot: number) => {
    const m = meet(hero('ranger', 3, 'hollow-quiver'), ['bandit-captain', 'bandit-captain', 'bandit-captain'], [], { shot });
    return hpLeft(m).map((hp) => 48 - hp);
  };

  it('sends the first shot of the fight to every enemy, whatever the die says', () => {
    const taken = opened(MISS);
    expect(taken.every((n) => n > 0)).toBe(true);
    expect(new Set(taken.slice(1)).size).toBe(1);
  });

  it('is spent after that, and never works with a blade', () => {
    const m = meet(hero('ranger', 3, 'hollow-quiver'), ['bandit-captain', 'bandit-captain'], [900, 900]);
    expect(hpLeft(swing(m, 0, HIT))[1]).toBe(900);
    const blade = meet(hero('ranger', 3, 'hollow-quiver', 'last-coin'), ['goblin', 'goblin'], [900, 900]);
    expect(hpLeft(swing(blade))[1]).toBe(900);
  });

  it('goes with a longbow in both hands', () => {
    const m = meet(hero('ranger', 3, 'hollow-quiver'), ['goblin']);
    expect(m.character.equipped.mainHand?.itemId).toBe('longbow');
  });
});

describe('Small Bell', () => {
  it('cancels every charged attack being prepared, once a fight and for no action', () => {
    const m = raised(sturdy(hero('wizard', 5, 'small-bell')));
    expect(canRingBell(m.state, m.character)).toBe(true);
    const rung = ringBell(m);
    expect(foe(rung).pendingTelegraph).toBeUndefined();
    expect(foe(rung).intent?.imminent).toBe(false);
    expect(rung.character.actionEconomy).toEqual(m.character.actionEconomy);
    expect(lastPower(rung)).toBe('small-bell');
    expect(enemiesAct(rung, HIT).character.hp.current).toBe(200);
    const later = { ...rung, state: patchFoe(rung.state, 0, { pendingTelegraph: foe(m).pendingTelegraph }) };
    expect(canRingBell(later.state, later.character)).toBe(false);
    expect(ringBell(later).state).toBe(later.state);
  });

  it('has nothing to cancel in a calm fight, and is no use without it', () => {
    const calm = meet(hero('wizard', 5, 'small-bell'), ['goblin']);
    expect(ringBell(calm).state).toBe(calm.state);
    const without = raised(hero('wizard', 5));
    expect(canRingBell(without.state, without.character)).toBe(false);
  });

  it('keeps the turn open while it can still be rung', () => {
    const m = raised(sturdy(hero('wizard', 5, 'small-bell')));
    const done = { ...m.character, actionEconomy: { actionUsed: true, bonusActionUsed: true, reactionUsed: true } };
    expect(hasRemainingTurnPlay(done, m.state)).toBe(true);
    expect(hasRemainingTurnPlay(done, ringBell(m).state)).toBe(false);
  });
});

describe('Ember Jar', () => {
  const wait = (m: Moment, turns: number): Moment => (turns === 0 ? m : wait(enemiesAct(m, MISS), turns - 1));

  it('adds 25% per turn saved to the next spell that takes a slot, up to 100%', () => {
    const start = meet(sturdy(hero('wizard', 3, 'ember-jar')), ['goblin'], [900]);
    const plain = 900 - hpLeft(cast(start, 'magic-missile'))[0];
    const after = (turns: number) => 900 - hpLeft(cast(wait(start, turns), 'magic-missile'))[0];
    expect([1, 2, 4, 6].map(after)).toEqual([1.25, 1.5, 2, 2].map((k) => Math.round(plain * k)));
    const spent = cast(wait(start, 2), 'magic-missile');
    expect(hpLeft(spent)[0] - hpLeft(cast(again(spent), 'magic-missile'))[0]).toBe(plain);
  });

  it('gives nothing to a free spell, which leaves the savings alone', () => {
    const start = meet(sturdy(hero('wizard', 3, 'ember-jar')), ['goblin'], [900]);
    const free = 900 - hpLeft(cast(start, 'fire-bolt'))[0];
    const later = cast(wait(start, 2), 'fire-bolt');
    expect(900 - hpLeft(later)[0]).toBe(free);
    expect(later.state.powers?.embers).toBe(2);
  });

  it('saves nothing on a turn that spends a slot', () => {
    const start = meet(sturdy(hero('wizard', 3, 'ember-jar')), ['goblin'], [900]);
    expect(pass(cast(start, 'magic-missile')).state.powers?.embers).toBeUndefined();
    expect(pass(start).state.powers?.embers).toBe(1);
  });

  it('goes into every strike of a flurry, and into nothing after it', () => {
    const start = wait(meet(sturdy(hero('monk', 2, 'ember-jar')), ['goblin'], [900]), 4);
    const base = damageOf(start);
    const queued = swing(flurry(start));
    expect(900 - hpLeft(queued)[0]).toBe(base);
    const one = swing(queued), two = swing(one);
    expect(hpLeft(queued)[0] - hpLeft(one)[0]).toBe(2 * base);
    expect(hpLeft(one)[0] - hpLeft(two)[0]).toBe(2 * base);
    expect(damageOf(enemiesAct(two, MISS))).toBe(base);
  });

  it('goes into the blow of a Stunning Strike and into an Elemental Burst, not into Patient Defense', () => {
    const monk = sturdy(hero('monk', 6, 'ember-jar'));
    const start = wait(meet(monk, ['goblin'], [900]), 2);
    expect(patient(start).state.powers?.embers).toBe(2);
    expect(damageOf(stunning(start))).toBe(Math.round(damageOf(start) * 1.5));
    const elemental = { ...monk, mechanics: { 'elemental-burst': true } };
    const fire = (m: Moment) => 900 - hpLeft(burst(m, dice(1)))[0];
    const calm = meet(elemental, ['goblin'], [900]);
    expect(fire(wait(calm, 2))).toBe(Math.round(fire(calm) * 1.5));
  });

  it("counts a bard's Inspiration as spent", () => {
    const start = meet(sturdy(hero('bard', 3, 'ember-jar')), ['goblin'], [900]);
    expect(pass(startBardSong(start, 'song-of-steel')).state.powers?.embers).toBeUndefined();
  });
});

describe('Index of Small Mistakes', () => {
  const book = (...ids: string[]) => {
    const wizard = hero('wizard', 9, 'index-of-small-mistakes');
    return meet({ ...wizard, resources: { ...wizard.resources, knownSpells: ids } }, ['goblin', 'goblin'], [900, 900]);
  };

  it('makes every enemy fail its save after one has passed', () => {
    const m = book('fire-bolt', 'fireball');
    const full = 900 - hpLeft(cast(m, 'fireball', 0, 1))[0];
    const passed = cast(m, 'fire-bolt', 0, 20);
    expect(passed.state.powers?.noSaves).toBe(true);
    const next = cast(again(passed), 'fireball', 0, 20);
    expect(hpLeft(passed)[0] - hpLeft(next)[0]).toBe(full);
    expect(900 - hpLeft(next)[1]).toBe(full);
    expect(next.state.powers?.noSaves).toBe(false);
    expect(saidSo(next, 'nobodySaves')).toBe(true);
  });

  it('waits for a spell with a save', () => {
    const passed = cast(book('fire-bolt', 'force-lance', 'hold-person'), 'fire-bolt', 0, 20);
    const lanced = cast(again(passed), 'force-lance');
    expect(lanced.state.powers?.noSaves).toBe(true);
    expect(foe(cast(again(lanced), 'hold-person', 0, 20)).conditions.map((c) => c.name)).toEqual(['paralyzed']);
  });

  it('does nothing when the enemy failed', () => {
    const failed = cast(book('fire-bolt', 'fireball'), 'fire-bolt', 0, 1);
    expect(failed.state.powers?.noSaves).toBe(false);
  });
});
