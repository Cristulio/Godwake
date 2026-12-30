import { describe, expect, it } from 'vitest';
import { again, atHp, cast, damageOf, enemiesAct, firstActs, foe, hero, HIT, hpLeft, lastPower, meet, MISS, sturdy, swing, type Moment } from '../../../test/powers';
import { guard } from '../guard';
import { useFlurryOfBlows as flurry, usePatientDefense as patient } from '../monk';
import { useWildShape as wildShape } from '../wildShape';
import { bardActiveSongs, startBardSong } from '../bard';
import { hasRemainingTurnPlay } from '../turn';
import { enemyBehind } from './swing';

const plain = (id: string) => damageOf(meet(id === 'the-patient-man' ? hero('fighter', 3, id) : hero('ranger', 3, id), ['goblin'], [900]));

describe('Headsman', () => {
  const m = meet(hero('fighter', 3, 'headsman'), ['goblin', 'goblin', 'goblin'], [4, 1000, 1000]);

  it('gives the extra damage of a kill to the next enemy', () => {
    const dealt = damageOf(meet(hero('fighter', 3, 'headsman'), ['goblin'], [900]));
    const after = swing(m);
    expect(hpLeft(after)).toEqual([0, 1000 - (dealt - 4), 1000]);
    expect(lastPower(after)).toBe('headsman');
  });

  it('is not raised twice by other powers on the way', () => {
    const dealt = damageOf(meet(hero('fighter', 3, 'headsman', 'blindfold'), ['goblin'], [900]));
    const after = swing(meet(hero('fighter', 3, 'headsman', 'blindfold'), ['goblin', 'goblin'], [4, 1000]));
    expect(hpLeft(after)).toEqual([0, 1000 - (dealt - 4)]);
  });

  it('wastes nothing when the enemy lives', () => {
    expect(hpLeft(swing(meet(hero('fighter', 3, 'headsman'), ['goblin', 'goblin'], [900, 1000])))[1]).toBe(1000);
  });
});

describe('The Patient Man', () => {
  const start = () => meet(sturdy(hero('fighter', 3, 'the-patient-man')), ['goblin'], [900]);

  it('doubles the first hit after a Guard, and only that one', () => {
    const next = enemiesAct(guard(start()));
    const first = swing(next);
    expect(900 - hpLeft(first)[0]).toBe(2 * plain('the-patient-man'));
    expect(damageOf(again(first))).toBe(plain('the-patient-man'));
  });

  it('waits through a miss', () => {
    const missed = swing(enemiesAct(guard(start())), 0, MISS);
    expect(damageOf(again(missed))).toBe(2 * plain('the-patient-man'));
  });

  it('does nothing without a Guard, and nothing with another weapon', () => {
    expect(damageOf(enemiesAct(start()))).toBe(plain('the-patient-man'));
    const sword = meet(sturdy(hero('fighter', 3)), ['goblin'], [900]);
    expect(damageOf(enemiesAct(guard(sword)))).toBe(damageOf(sword));
  });
});

describe('Old Grudge', () => {
  const start = () => meet(sturdy(hero('ranger', 3, 'old-grudge')), ['goblin', 'goblin'], [900, 900]);

  it('does 50% more to the last enemy that hurt you, until a different one does', () => {
    const base = plain('old-grudge');
    const hurt = enemiesAct(start(), [HIT, MISS]);
    expect(damageOf(hurt, 0)).toBe(Math.round(base * 1.5));
    expect(damageOf(hurt, 1)).toBe(base);
    const other = enemiesAct(hurt, [MISS, HIT]);
    expect(damageOf(other, 0)).toBe(base);
    expect(damageOf(other, 1)).toBe(Math.round(base * 1.5));
  });

  it('holds nothing against an enemy that missed', () => {
    expect(damageOf(enemiesAct(start(), MISS), 0)).toBe(plain('old-grudge'));
  });
});

describe('Last Coin', () => {
  const start = (hp: number) => atHp(meet(sturdy(hero('fighter', 3, 'last-coin'), 40), ['goblin'], [900]), hp);

  it('gives 1 more attack a turn below half HP', () => {
    let m = swing(start(19));
    expect(m.character.actionEconomy.actionUsed).toBe(true);
    expect(hasRemainingTurnPlay({ ...m.character, resources: {} }, m.state)).toBe(true);
    const base = 900 - hpLeft(m)[0];
    m = swing(m);
    expect(hpLeft(m)).toEqual([900 - 2 * base]);
    expect(swing(m).state).toBe(m.state);
    m = enemiesAct(m, MISS);
    expect(hpLeft(swing(swing(m)))).toEqual([900 - 4 * base]);
  });

  it('gives nothing at half HP, and goes with a Guard', () => {
    const m = swing(start(20));
    expect(swing(m).state).toBe(m.state);
    const guarded = guard(start(10));
    expect(hpLeft(swing(guarded))[0]).toBeLessThan(900);
  });
});

describe('First Impression', () => {
  const start = () => meet(hero('bard', 3, 'first-impression'), ['goblin', 'goblin'], [900, 900]);

  it('makes the first hit on each enemy a crit', () => {
    const one = swing(start(), 0);
    expect(one.state.lastAttack!.crit).toBe(true);
    const two = swing(again(one), 0);
    expect(two.state.lastAttack!.crit).toBe(false);
    expect(swing(again(two), 1).state.lastAttack!.crit).toBe(true);
    // 2 dice of 4 instead of 1.
    expect(900 - hpLeft(one)[0] - (hpLeft(one)[0] - hpLeft(two)[0])).toBe(4);
  });

  it('does not make a miss hit, and waits for the hit', () => {
    const missed = swing(start(), 0, MISS);
    expect(missed.state.lastAttack!.hit).toBe(false);
    expect(swing(again(missed), 0).state.lastAttack!.crit).toBe(true);
  });

  it('counts the attack roll of a spell as a hit too', () => {
    const bard = hero('bard', 9, 'first-impression');
    const m = meet({ ...bard, resources: { ...bard.resources, knownSpells: ['dirge-of-despair'] } }, ['goblin'], [900]);
    const sung = cast(m, 'dirge-of-despair', 0, HIT);
    expect(sung.verdict?.crit).toBe(true);
    expect(swing(again(sung)).state.lastAttack!.crit).toBe(false);
  });

  it('still counts as a dagger for a rogue', () => {
    const rogue = meet(hero('rogue', 3, 'first-impression'), ['goblin'], [900]);
    expect(swing(again(swing(rogue))).state.sneakAttackUsedThisTurn).toBe(true);
    const next = enemiesAct(swing(rogue), MISS);
    expect(swing(next).state.sneakAttackUsedThisTurn).toBe(true);
  });
});

describe('Quiet Word', () => {
  it('stuns with the first Sneak Attack of the fight, and only that one', () => {
    const m = meet(sturdy(hero('rogue', 3, 'quiet-word')), ['goblin'], [900]);
    const stabbed = swing(m);
    expect(foe(stabbed).staggeredTurns).toBe(1);
    const waited = enemiesAct(stabbed, HIT);
    expect(waited.character.hp.current).toBe(200);
    expect(foe(swing(waited)).staggeredTurns ?? 0).toBe(0);
  });

  it('does nothing without a Sneak Attack', () => {
    const m = meet(sturdy(hero('rogue', 3, 'quiet-word')), ['goblin'], [900]);
    const missed = swing(m, 0, MISS);
    expect(foe(missed).staggeredTurns).toBeUndefined();
    expect(foe(swing({ ...missed, state: { ...missed.state, sneakAttackUsedThisTurn: true }, character: again(missed).character })).staggeredTurns).toBeUndefined();
  });
});

describe('Two Birds', () => {
  const start = (hp: number[]) => meet(hero('ranger', 3, 'two-birds'), hp.map(() => 'goblin'), hp);

  it('hits the enemy behind the target for 50% of the damage', () => {
    const after = swing(start([900, 900, 900]));
    const dealt = 900 - hpLeft(after)[0];
    expect(hpLeft(after)).toEqual([900 - dealt, 900 - Math.round(dealt / 2), 900]);
    expect(lastPower(after)).toBe('two-birds');
  });

  it('looks past the dead, and finds nobody behind the last one', () => {
    const m = start([900, 1, 900]);
    const gone = swing(again(swing(m, 1)), 0);
    expect(enemyBehind(gone.state, foe(gone, 0).id)?.id).toBe(foe(gone, 2).id);
    expect(hpLeft(swing(start([900, 900]), 1))[0]).toBe(900);
  });

  it('needs the shot to hit', () => {
    expect(hpLeft(swing(start([900, 900]), 0, MISS))).toEqual([900, 900]);
  });
});

describe('Third Time', () => {
  it('triples the third hit on the same enemy, and no other', () => {
    let m = meet(hero('ranger', 1, 'third-time'), ['goblin', 'goblin'], [900, 900]);
    const base = damageOf(m);
    const taken: number[] = [];
    for (const target of [0, 1, 0, 0, 0, 1]) {
      const next = swing(again(m), target);
      taken.push(hpLeft(m)[target] - hpLeft(next)[target]);
      m = next;
    }
    expect(taken).toEqual([base, base, base, 3 * base, base, base]);
  });

  it('counts hits, not attacks', () => {
    const start = meet(hero('ranger', 3, 'third-time'), ['goblin'], [900]);
    const m = again(swing(again(swing(start, 0, MISS)), 0, MISS));
    expect(damageOf(m)).toBe(damageOf(start));
  });
});

describe('Long Goodbye', () => {
  const start = () => meet(sturdy(hero('ranger', 3, 'long-goodbye')), ['goblin'], [900]);

  it("makes the next hit a crit after an enemies' turn without damage", () => {
    const safe = enemiesAct(start(), MISS);
    const shot = swing(safe);
    expect(shot.state.lastAttack!.crit).toBe(true);
    expect(swing(again(shot)).state.lastAttack!.crit).toBe(false);
    const missed = swing(safe, 0, MISS);
    expect(swing(again(missed)).state.lastAttack!.crit).toBe(true);
  });

  it('needs an enemies\' turn first, and one that does not hurt', () => {
    expect(swing(start()).state.lastAttack!.crit).toBe(false);
    expect(swing(enemiesAct(start(), HIT)).state.lastAttack!.crit).toBe(false);
  });
});

describe('Spent Candle', () => {
  const start = (hp: number) => meet(hero('wizard', 3, 'spent-candle'), ['goblin', 'goblin'], [hp, 900]);
  const slots = (m: Moment) => m.character.resources.spellSlots![1]!;

  it('gives the slot back when the spell kills', () => {
    const m = start(5);
    const after = cast(m, 'magic-missile');
    expect(hpLeft(after)[0]).toBe(0);
    expect(slots(after)).toBe(slots(m));
    expect(lastPower(after)).toBe('spent-candle');
  });

  it('gives it back when that ends the fight', () => {
    const m = meet(hero('wizard', 3, 'spent-candle'), ['goblin'], [5]);
    const after = cast(m, 'magic-missile');
    expect(after.state.status).toBe('player-victory');
    expect(slots(after)).toBe(slots(m));
  });

  it('keeps it when nobody dies, and has nothing to give for a free spell', () => {
    const m = start(900);
    expect(slots(cast(m, 'magic-missile'))).toBe(slots(m) - 1);
    expect(cast(start(5), 'fire-bolt').character.resources.spellSlots).toEqual(m.character.resources.spellSlots);
  });
});

describe('Cinderwick', () => {
  const book = (...ids: string[]) => {
    const wizard = hero('wizard', 9, 'cinderwick');
    return meet({ ...wizard, resources: { ...wizard.resources, knownSpells: ids } }, ['goblin', 'goblin'], [900, 900]);
  };

  it('doubles a spell of another element than the last one that hit that enemy', () => {
    const m = book('fire-bolt', 'rime-blast');
    const cold = 900 - hpLeft(cast(m, 'rime-blast'))[1];
    const burnt = again(cast(m, 'fire-bolt', 0));
    const after = cast(burnt, 'rime-blast', 0);
    expect(hpLeft(burnt)[0] - hpLeft(after)[0]).toBe(2 * cold);
    expect(hpLeft(burnt)[1] - hpLeft(after)[1]).toBe(cold);
  });

  it('does nothing for the same element, or for the first spell', () => {
    const m = book('fire-bolt', 'fireball');
    const once = cast(m, 'fire-bolt'), twice = cast(again(once), 'fire-bolt');
    expect(hpLeft(once)[0] - hpLeft(twice)[0]).toBe(900 - hpLeft(once)[0]);
  });
});

describe('Crowd Pleaser', () => {
  const start = (staff: string) => meet(hero('wizard', 3, staff), ['goblin', 'goblin', 'goblin'], [900, 900, 900]);

  it('sends a free spell to every enemy for 50% of the damage', () => {
    const normal = 900 - hpLeft(cast(start('cinderwick'), 'fire-bolt', 1))[1];
    const after = cast(start('crowd-pleaser'), 'fire-bolt', 1);
    expect(hpLeft(after)).toEqual([0, 0, 0].map(() => 900 - Math.round(normal / 2)));
    expect(after.character.actionEconomy.actionUsed).toBe(true);
    expect(after.state.spellEffectEvents).toHaveLength(3);
  });

  it('leaves spells that take a slot alone', () => {
    expect(hpLeft(cast(start('crowd-pleaser'), 'magic-missile', 1))).toEqual(hpLeft(cast(start('cinderwick'), 'magic-missile', 1)));
  });
});

describe('Loud Knuckles', () => {
  it('doubles every third hit in the same turn', () => {
    const monk = meet(hero('monk', 9, 'loud-knuckles'), ['goblin'], [900]);
    let m = flurry(monk);
    const taken: number[] = [];
    while (true) {
      const next = swing(m);
      if (next.state === m.state) break;
      taken.push(hpLeft(m)[0] - hpLeft(next)[0]);
      m = next;
    }
    expect(taken).toHaveLength(5);
    const bare = [taken[0], taken[1], taken[3], taken[4]];
    expect(taken[2]).toBe(2 * taken[4]);
    expect(bare.every((n) => n < taken[2])).toBe(true);
  });

  it('starts counting again each turn, and misses do not count', () => {
    const monk = meet(sturdy(hero('monk', 5, 'loud-knuckles')), ['goblin'], [900]);
    const two = swing(swing(monk));
    const fresh = enemiesAct(two, MISS);
    expect(damageOf(fresh)).toBe(damageOf(monk));
    expect(damageOf(again(swing(two, 0, MISS)))).toBeGreaterThanOrEqual(damageOf(monk));
  });

  it("keeps the monk's fists, with 2 more damage", () => {
    const bare = meet(hero('monk', 5), ['goblin'], [900]);
    expect(damageOf(meet(hero('monk', 5, 'loud-knuckles'), ['goblin'], [900])) - damageOf(bare)).toBe(2);
    expect(flurry(meet(hero('monk', 5, 'loud-knuckles'), ['goblin'])).character.flurryStrikesRemaining).toBe(2);
  });
});

describe('Open Door', () => {
  const start = (id: string) => meet(sturdy(hero('monk', 3, id)), ['goblin', 'goblin'], [900, 900]);

  it('strikes once an enemy that attacks and misses', () => {
    const base = damageOf(start('open-door'));
    const after = enemiesAct(start('open-door'), [MISS, 10, HIT]);
    expect(hpLeft(after)).toEqual([900 - base, 900]);
    expect(lastPower(after)).toBe('open-door');
  });

  it('works with Patient Defense, and leaves the next turn whole', () => {
    const after = enemiesAct(patient(start('open-door')), MISS);
    expect(hpLeft(after).every((n) => n < 900)).toBe(true);
    expect(after.character.actionEconomy).toEqual({ actionUsed: false, bonusActionUsed: false, reactionUsed: false });
    expect(after.state.playerAttacksThisTurn).toBe(0);
  });

  it('does nothing when the enemy hits, or with other wraps', () => {
    expect(hpLeft(enemiesAct(start('open-door'), HIT))).toEqual([900, 900]);
    expect(hpLeft(enemiesAct(start('loud-knuckles'), MISS))).toEqual([900, 900]);
  });

  it("still tells the screens about the enemy's attack", () => {
    const after = firstActs(start('open-door'), [MISS, 10]);
    expect(after.state.lastAttack).toMatchObject({ attackerKind: 'monster', hit: false });
  });
});

describe('Borrowed Breath', () => {
  const ki = (m: Moment) => m.character.resources.kiPointsRemaining;

  it('gives back all the Ki spent this turn when an enemy dies', () => {
    const m = meet(hero('monk', 5, 'borrowed-breath'), ['goblin', 'goblin'], [1, 900]);
    expect(ki(m)).toBe(5);
    const spent = flurry(m);
    expect(ki(spent)).toBe(4);
    const killed = swing(spent);
    expect(ki(killed)).toBe(5);
    expect(lastPower(killed)).toBe('borrowed-breath');
  });

  it('gives nothing back without a kill, nor what was spent on another turn', () => {
    const m = meet(sturdy(hero('monk', 5, 'borrowed-breath')), ['goblin', 'goblin'], [900, 1]);
    const spent = swing(flurry(m));
    expect(ki(spent)).toBe(4);
    expect(ki(swing(enemiesAct(spent, MISS), 1))).toBe(4);
  });
});

describe("Bear's Share", () => {
  const start = () => meet(hero('druid', 5, 'bears-share'), ['goblin', 'goblin'], [4, 900]);

  it('turns the extra damage of a kill in Wild Shape into temporary HP, on top of what is there', () => {
    const beast = wildShape(start());
    const dealt = damageOf(beast, 1);
    const fed = swing(beast);
    expect(fed.character.hp.temp).toBe(beast.character.hp.temp + dealt - 4);
    expect(lastPower(fed)).toBe('bears-share');
  });

  it('adds its 2 damage to the claws of the beast', () => {
    const bare = damageOf(wildShape(meet(hero('druid', 5), ['goblin'], [900])));
    expect(damageOf(wildShape(start()), 1) - bare).toBe(2);
  });

  it('gives nothing out of Wild Shape, or without a kill', () => {
    expect(swing(start()).character.hp.temp).toBe(0);
    const beast = wildShape(start());
    expect(swing(beast, 1).character.hp.temp).toBe(beast.character.hp.temp);
  });
});

describe('Encore', () => {
  const start = (id: string) => {
    const m = meet(sturdy(hero('bard', 5, id)), ['goblin'], [900]);
    return startBardSong(m, 'song-of-steel');
  };

  it('keeps the old song playing for 2 more turns', () => {
    let m = start('encore');
    expect(bardActiveSongs(m.character)).toEqual(['song-of-steel', 'song-of-spite']);
    const heard: string[][] = [];
    for (let i = 0; i < 3; i++) {
      m = enemiesAct(m, MISS);
      heard.push(bardActiveSongs(m.character));
    }
    expect(heard).toEqual([['song-of-steel', 'song-of-spite'], ['song-of-steel', 'song-of-spite'], ['song-of-steel']]);
    // Spite does 3 a turn at level 5, on the two turns it went on for.
    expect(hpLeft(m)).toEqual([900 - 2 * 3]);
  });

  it('lets the old song go at once with another weapon', () => {
    expect(bardActiveSongs(start('old-grudge').character)).toEqual(['song-of-steel']);
  });

  it('ends with the fight', () => {
    expect(meet(start('encore').character, ['goblin']).character.fadingSongs).toBeUndefined();
  });
});
