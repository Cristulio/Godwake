import { describe, expect, it } from 'vitest';
import { patchFoe } from '../../../test/fight';
import {
  again, atHp, cast, CRIT, damageOf, dice, enemiesAct, extraTurns, firstActs, foe, hero, HIT, hpLeft, knowing, lastPower, meet, MISS, noRescue, pass, sturdy, swing, wholeSet, type Moment,
} from '../../../test/powers';
import { useActionSurge as surge } from '../actionSurge';
import { bardActiveSongs, startBardSong } from '../bard';
import { useHuntersMark } from '../huntersMark';
import { useLayOnHands as layOnHands } from '../layOnHands';
import { useMartialOffense as offense } from '../martialResource';
import { useFlurryOfBlows as flurry } from '../monk';
import { useRage as rage } from '../rage';
import { hasRemainingTurnPlay } from '../turn';
import { useConsumable as drink } from '../useItem';
import { useWildShape as wildShape } from '../wildShape';
import { isMarked } from './damage';

const resources = (m: Moment, patch: Moment['character']['resources']): Moment => ({ ...m, character: { ...m.character, resources: { ...m.character.resources, ...patch } } });

const mark = (m: Moment, index: number): Moment => useHuntersMark({ ...m, targetId: foe(m, index).id });

describe("Warlord's Panoply", () => {
  const start = (pieces: number) => meet(sturdy(hero('fighter', 5, ...wholeSet('warlords-panoply', pieces))), ['goblin'], [900]);
  const points = (m: Moment) => m.character.resources.martialPointsRemaining!;

  it('2 pieces: Power Strike costs 1', () => {
    expect(points(start(2)) - points(offense(start(2)))).toBe(1);
    expect(points(start(1)) - points(offense(start(1)))).toBe(2);
  });

  it('3 pieces: Action Surge refills Resolve', () => {
    const spent = (pieces: number) => surge(resources(swing(swing(start(pieces))), { martialPointsRemaining: 0 }));
    expect(points(spent(3))).toBe(points(start(3)));
    expect(points(spent(2))).toBe(0);
  });
});

describe('Bloodrage Wrath', () => {
  const start = (pieces: number) => noRescue(rage(meet(sturdy(hero('barbarian', 3, ...wholeSet('bloodrage-wrath', pieces))), ['goblin'], [900])));

  it('2 pieces: Rage lasts until the fight ends', () => {
    const later = (pieces: number) => {
      let m = start(pieces);
      for (let i = 0; i < 14; i++) m = enemiesAct(m, MISS);
      return (m.character.resources.rageRoundsRemaining ?? 0) > 0;
    };
    expect(later(2)).toBe(true);
    expect(later(1)).toBe(false);
  });

  it('3 pieces: the hit that would kill leaves 1 HP, and nothing kills until your next turn ends', () => {
    const saved = firstActs(atHp(start(3), 1), HIT);
    expect(saved.character.hp.current).toBe(1);
    expect(lastPower(saved)).toBe('bloodrage-wrath');
    const mine = pass(saved);
    expect(mine.state.status).toBe('active');
    const after = firstActs(mine, HIT);
    expect(after.state.status).toBe('player-defeat');
  });

  it('3 pieces: every hit of that round is covered', () => {
    const m = noRescue(rage(meet(sturdy(hero('barbarian', 3, ...wholeSet('bloodrage-wrath'))), ['goblin', 'goblin', 'goblin'], [900, 900, 900])));
    const after = enemiesAct(atHp(m, 1), HIT);
    expect(after.state.status).toBe('active');
    expect(after.character.hp.current).toBe(1);
  });

  it('3 pieces: does nothing without Rage, or with 2 pieces', () => {
    const calm = noRescue(meet(sturdy(hero('barbarian', 3, ...wholeSet('bloodrage-wrath'))), ['goblin'], [900]));
    expect(firstActs(atHp(calm, 1), HIT).state.status).toBe('player-defeat');
    expect(firstActs(atHp(start(2), 1), HIT).state.status).toBe('player-defeat');
  });
});

describe('Nightveil Garb', () => {
  const start = (pieces: number, hp: number[]) => resources(meet(sturdy(hero('rogue', 5, ...wholeSet('nightveil-garb', pieces))), hp.map(() => 'goblin'), hp), { cunningActionUsesRemaining: 0 });
  const uses = (m: Moment) => m.character.resources.cunningActionUsesRemaining;

  it('2 pieces: a Sneak Attack that kills gives back 1 Cunning Action', () => {
    expect(uses(swing(start(2, [1, 900])))).toBe(1);
    expect(uses(swing(start(2, [900, 900])))).toBe(0);
    expect(uses(swing(start(1, [1, 900])))).toBe(0);
  });

  it('3 pieces: 2 Sneak Attacks a turn, on different enemies', () => {
    const sneaks = (pieces: number, targets: number[]) => {
      let m = start(pieces, [900, 900]);
      const taken: number[] = [];
      for (const target of targets) {
        const before = hpLeft(m)[target];
        const armed = { ...again(m), character: { ...again(m).character, nextAttackAdvantage: true } };
        m = swing(armed, target);
        taken.push(before - hpLeft(m)[target]);
      }
      return taken;
    };
    const [big, second] = sneaks(3, [0, 1]);
    expect(second).toBeGreaterThan(big / 2);
    expect(sneaks(3, [0, 0])[1]).toBeLessThan(sneaks(3, [0, 1])[1]);
    expect(sneaks(2, [0, 1])[1]).toBeLessThan(second);
    expect(sneaks(3, [0, 1, 0])[2]).toBeLessThan(second);
  });
});

describe('Oathbound Regalia', () => {
  const start = (pieces: number) => atHp(meet(sturdy(hero('paladin', 5, ...wholeSet('oathbound-regalia', pieces))), ['goblin', 'goblin'], [900, 900]), 100);

  it('2 pieces: Lay on Hands costs no bonus action', () => {
    const one = layOnHands(start(2));
    expect(one.character.actionEconomy.bonusActionUsed).toBe(false);
    expect(layOnHands(one).character.hp.current).toBeGreaterThan(one.character.hp.current);
    expect(layOnHands(start(1)).character.actionEconomy.bonusActionUsed).toBe(true);
    const spent = { actionUsed: true, bonusActionUsed: true, reactionUsed: false };
    const held = { ...start(2).character, actionEconomy: spent, conditions: [{ name: 'paralyzed' as const, duration: { kind: 'rounds' as const, value: 2 } }] };
    expect(layOnHands({ state: start(2).state, character: held }).character).toBe(held);
    expect(hasRemainingTurnPlay(held, start(2).state)).toBe(false);
  });

  it('3 pieces: every enemy takes as much radiant damage as you heal', () => {
    const healed = layOnHands(start(3));
    const n = healed.character.hp.current - 100;
    expect(n).toBeGreaterThan(0);
    expect(hpLeft(healed)).toEqual([900 - n, 900 - n]);
    expect(hpLeft(layOnHands(start(2)))).toEqual([900, 900]);
    const m = start(3);
    const drunk = drink({ roller: dice(HIT), ...m, character: { ...m.character, inventory: [{ itemId: 'potion-of-healing' }] } }, 0);
    expect(hpLeft(drunk)[0]).toBe(900 - (drunk.character.hp.current - 100));
  });

  it('3 pieces: a heal can win the fight', () => {
    const m = atHp(meet(sturdy(hero('paladin', 5, ...wholeSet('oathbound-regalia'))), ['goblin'], [1]), 100);
    expect(layOnHands(m).state.status).toBe('player-victory');
  });
});

describe('Wolfpack Kit', () => {
  const start = (pieces: number, hp: number[]) => meet(sturdy(hero('ranger', 1, ...wholeSet('wolfpack-kit', pieces))), hp.map(() => 'goblin'), hp);
  const marked = (m: Moment) => hpLeft(m).map((_, i) => isMarked(m.state, foe(m, i).id));

  it("2 pieces: Hunter's Mark moves when the marked enemy dies", () => {
    const hunt = (pieces: number) => swing(mark(start(pieces, [1, 500, 900]), 0));
    const after = hunt(2);
    expect(marked(after)).toEqual([false, false, true]);
    expect(lastPower(after)).toBe('wolfpack-kit');
    expect(marked(hunt(1)).slice(1)).toEqual([false, false]);
  });

  it('3 pieces: 2 marks, and a hit on one does 50% to the other', () => {
    const m = start(3, [900, 900, 900]);
    const one = mark(m, 0);
    const two = mark(again(one), 1);
    expect(marked(two)).toEqual([true, true, false]);
    const hit = swing(again(two), 0);
    const dealt = 900 - hpLeft(hit)[0];
    expect(hpLeft(hit)).toEqual([900 - dealt, 900 - Math.round(dealt / 2), 900]);
    expect(hpLeft(swing(again(two), 2)).slice(0, 2)).toEqual([900, 900]);
    expect(marked(mark(again(two), 2))).toEqual([false, true, true]);
  });

  it('keeps one mark with 2 pieces', () => {
    const m = start(2, [900, 900]);
    expect(marked(mark(again(mark(m, 0)), 1))).toEqual([false, true]);
  });
});

describe('Cloudstep Regalia', () => {
  const start = (pieces: number) => meet(sturdy(hero('monk', 5, ...wholeSet('cloudstep-regalia', pieces))), ['goblin'], [900]);

  it('2 pieces: Flurry of Blows strikes 1 more time', () => {
    const strikes = (pieces: number) => flurry(start(pieces)).character.flurryStrikesRemaining!;
    expect(strikes(2)).toBe(strikes(1) + 1);
  });

  it('3 pieces: every Flurry hit stuns, unless the enemy saves', () => {
    const queued = swing(swing(flurry(start(3)), 0, MISS), 0, MISS);
    expect(foe(queued).staggeredTurns).toBeUndefined();
    const stunned = swing(queued, 0, [HIT, 1]);
    expect(foe(stunned).staggeredTurns).toBe(1);
    expect(foe(swing(queued, 0, [HIT, 20])).staggeredTurns).toBeUndefined();
    expect(foe(swing(swing(swing(flurry(start(2)), 0, MISS), 0, MISS), 0, [HIT, 1])).staggeredTurns).toBeUndefined();
  });

  it('3 pieces: normal attacks stun nobody', () => {
    expect(foe(swing(start(3), 0, [HIT, 1])).staggeredTurns).toBeUndefined();
  });
});

describe("Arcanist's Study", () => {
  const start = (pieces: number) => meet(sturdy(hero('wizard', 3, ...wholeSet('arcanists-study', pieces))), ['goblin', 'goblin'], [900, 900]);
  const bolt = (m: Moment, index: number) => hpLeft(m)[index] - hpLeft(cast(m, 'fire-bolt', index))[index];

  it('2 pieces: free spells do double damage to enemies hurt by the last spell', () => {
    const base = bolt(start(2), 0);
    const hurt = again(cast(start(2), 'magic-missile', 0));
    expect(bolt(hurt, 0)).toBe(2 * base);
    expect(bolt(hurt, 1)).toBe(base);
    expect(bolt(again(cast(start(1), 'magic-missile', 0)), 0)).toBe(base);
    const moved = again(cast(hurt, 'fire-bolt', 1));
    expect(bolt(moved, 0)).toBe(base);
  });

  it('3 pieces: 2 spells in one turn, once a fight', () => {
    const two = cast(cast(start(3), 'magic-missile'), 'fire-bolt');
    expect(two.cast).toBe(true);
    expect(cast(two, 'fire-bolt').cast).toBe(false);
    const next = enemiesAct(two, MISS);
    expect(cast(cast(next, 'fire-bolt'), 'fire-bolt').cast).toBe(false);
    expect(cast(cast(start(2), 'fire-bolt'), 'fire-bolt').cast).toBe(false);
  });

  it('3 pieces: a spell does not follow a swing', () => {
    expect(cast(swing(start(3)), 'fire-bolt').cast).toBe(false);
  });
});

describe('Greenmantle Vestments', () => {
  const start = (pieces: number) => atHp(meet(sturdy(hero('druid', 5, ...wholeSet('greenmantle-vestments', pieces))), ['goblin'], [900]), 100);

  it('2 pieces: Wild Shape heals 25% of your maximum HP', () => {
    expect(wildShape(start(2)).character.hp.current).toBe(150);
    expect(wildShape(atHp(start(2), 190)).character.hp.current).toBe(200);
    expect(wildShape(start(1)).character.hp.current).toBe(100);
  });

  const beast = (pieces: number, hp: number[], ...more: string[]) => {
    const druid = knowing(sturdy(hero('druid', 5, ...wholeSet('greenmantle-vestments', pieces), ...more)), 'produce-flame', 'thornlash', 'wildfire', 'healing-word');
    return again(wildShape(meet(druid, hp.map(() => 'goblin'), hp)));
  };
  const claws = (m: Moment) => m.state.attackEventCounter;

  it('3 pieces: a spell in Wild Shape brings one attack with the claws', () => {
    const m = beast(3, [900]);
    const both = cast(m, 'thornlash', 0, HIT);
    const alone = 900 - hpLeft(cast(beast(2, [900]), 'thornlash', 0, HIT))[0];
    expect(both.state.lastAttack).toMatchObject({ attackerKind: 'player', hit: true, crit: false });
    expect(claws(both)).toBe(claws(m) + 1);
    expect(900 - hpLeft(both)[0]).toBe(alone + damageOf(m));
    expect(lastPower(both)).toBe('greenmantle-vestments');
  });

  it('3 pieces: the attack can miss and can be a crit', () => {
    const [miss, hit, crit] = [MISS, HIT, CRIT].map((die) => cast(beast(3, [900]), 'thornlash', 0, die));
    expect(miss.state.lastAttack!.hit).toBe(false);
    expect(crit.state.lastAttack!.crit).toBe(true);
    expect(hpLeft(crit)[0]).toBeLessThan(hpLeft(hit)[0]);
    expect(hpLeft(hit)[0]).toBeLessThan(hpLeft(miss)[0]);
  });

  it('3 pieces: once per spell, with or without a slot, however many it hits', () => {
    const three = beast(3, [900, 900, 900]);
    expect(claws(cast(three, 'wildfire', 1, HIT))).toBe(claws(three) + 1);
    const free = cast(three, 'produce-flame', 1, HIT);
    expect(claws(free)).toBe(claws(three) + 1);
    expect(free.character.resources.spellSlots).toEqual(three.character.resources.spellSlots);
  });

  it('3 pieces: it takes no action and none of the attacks of the turn', () => {
    const healed = cast(atHp(beast(3, [900]), 100), 'healing-word', 0, HIT);
    expect(healed.character.hp.current).toBeGreaterThan(100);
    expect(healed.character.actionEconomy).toMatchObject({ actionUsed: false, bonusActionUsed: true });
    expect(healed.state.playerAttacksThisTurn).toBe(0);
    expect(claws(healed)).toBe(1);
    expect(hpLeft(swing(healed))[0]).toBeLessThan(hpLeft(healed)[0]);
  });

  it('3 pieces: goes to the target of the spell, and to the next enemy if that one fell', () => {
    const aimed = cast(beast(3, [900, 500]), 'thornlash', 0, HIT);
    expect(hpLeft(aimed)[1]).toBe(500);
    const fell = cast(beast(3, [900, 1, 500]), 'thornlash', 1, HIT);
    expect(hpLeft(fell)).toEqual([900, 0, 500 - damageOf(beast(3, [900]))]);
  });

  it('3 pieces: does nothing when the spell ends the fight', () => {
    const m = beast(3, [1]);
    const won = cast(m, 'thornlash');
    expect(won.state.status).toBe('player-victory');
    expect(claws(won)).toBe(claws(m));
  });

  it('3 pieces: other powers see an attack', () => {
    const m = beast(3, [900], 'duelists-whetstone');
    const spell = 900 - hpLeft(cast(beast(2, [900]), 'thornlash'))[0];
    expect(900 - hpLeft(cast(m, 'thornlash', 0, HIT))[0]).toBe(spell + Math.round(damageOf(m) * 1.1));
  });

  it('3 pieces: does nothing out of Wild Shape, and a druid without the set casts as a beast all the same', () => {
    const upright = meet(sturdy(hero('druid', 5, ...wholeSet('greenmantle-vestments'))), ['goblin'], [900]);
    expect(claws(cast(upright, 'produce-flame', 0, HIT))).toBe(claws(upright));
    const two = beast(2, [900]);
    const after = cast(two, 'produce-flame', 0, HIT);
    expect(after.cast).toBe(true);
    expect(claws(after)).toBe(claws(two));
  });
});

describe("Troubadour's Motley", () => {
  const start = (pieces: number, extra = {}, level = 5) => {
    const bard = { ...sturdy(hero('bard', level, ...wholeSet('troubadours-motley', pieces))), ...extra };
    return resources(meet(bard, ['goblin'], [900]), { inspirationDiceRemaining: 2 });
  };
  const inspiration = (m: Moment) => m.character.resources.inspirationDiceRemaining;

  it('2 pieces: 1 Inspiration die every 3 turns', () => {
    const seen = (pieces: number) => {
      let m = resources(start(pieces), { inspirationDiceRemaining: 0 });
      return Array.from({ length: 7 }, () => {
        m = enemiesAct(m, MISS);
        return inspiration(m);
      });
    };
    expect(seen(2)).toEqual([0, 0, 1, 1, 1, 2, 2]);
    expect(seen(1)).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('3 pieces: 2 songs at once, and 3 with The Duet', () => {
    const songs = (m: Moment, ...more: ('song-of-steel' | 'leaden-dirge')[]) =>
      more.reduce<Moment>((now, song) => startBardSong(again(now), song), m).character;
    expect(bardActiveSongs(songs(start(3), 'song-of-steel'))).toHaveLength(2);
    expect(bardActiveSongs(songs(start(2), 'song-of-steel'))).toHaveLength(1);
    const duet = { mechanics: { 'the-duet': true } };
    expect(bardActiveSongs(songs(start(3, duet, 10), 'song-of-steel', 'leaden-dirge'))).toHaveLength(3);
    expect(bardActiveSongs(songs(start(3, { mechanics: { 'the-duet': false } }, 10), 'song-of-steel', 'leaden-dirge'))).toHaveLength(2);
  });

  it('gives no extra turn', () => {
    expect(extraTurns(start(3))).toBe(0);
    expect(damageOf(start(3))).toBe(damageOf(start(1)));
    expect(foe({ ...start(3), state: patchFoe(start(3).state, 0, { staggeredTurns: 1 }) }).staggeredTurns).toBe(1);
  });
});
