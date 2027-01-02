import { describe, expect, it } from 'vitest';
import { again, cast, CRIT, damageOf, enemiesAct, foe, hero, HIT, hpLeft, knowing, meet, MISS, sturdy, swing, wholeSet, type Moment } from '../../../test/powers';
import { patchFoe } from '../../../test/fight';
import { forecastAttack, forecastSpell } from '../forecast';
import { useWildShape as wildShape } from '../wildShape';

const attack = (m: Moment, index = 0) => forecastAttack(m.character, m.state, foe(m, index).id)!;
const spell = (m: Moment, id: string, index = 0) => forecastSpell(m.character, m.state, id, foe(m, index).id)!;

describe('the forecast with powers', () => {
  it('counts what makes a blow bigger', () => {
    const grudge = enemiesAct(meet(sturdy(hero('ranger', 3, 'old-grudge')), ['goblin'], [900]), HIT);
    expect(attack(grudge).damage).toEqual([900 - hpLeft(swing(grudge, 0, HIT, 'low'))[0], damageOf(grudge)]);
  });

  it('shows the crit that First Impression makes sure of', () => {
    const m = meet(hero('bard', 3, 'first-impression'), ['goblin'], [900]);
    const seen = attack(m);
    expect(seen.damage).toEqual([900 - hpLeft(swing(m, 0, HIT, 'low'))[0], damageOf(m)]);
    expect(seen.chance).toBeLessThan(1);
  });

  it('knows that a second attack with Second Opinion lands', () => {
    const missed = swing(meet(hero('fighter', 5, 'second-opinion'), ['goblin'], [900]), 0, MISS);
    expect(attack(missed).chance).toBe(1);
  });

  it("rolls twice with the Duelist's Mask", () => {
    const bare = attack(meet(hero('fighter', 3), ['goblin'], [900])), masked = attack(meet(hero('fighter', 3, 'duelists-mask'), ['goblin'], [900]));
    expect(masked.chance).toBeCloseTo(1 - (1 - bare.chance) ** 2, 5);
  });

  it('triples a crit with the crown', () => {
    const m = meet(hero('fighter', 3, 'crown-of-bad-ideas'), ['goblin'], [900]);
    expect(attack(m).crit?.damage[1]).toBe(damageOf(m, 0, CRIT));
    expect(attack(m).crit?.damage[1]).toBe(3 * attack(m).damage[1]);
  });

  it('knows that nobody saves after the Index of Small Mistakes', () => {
    const m = meet(knowing(hero('wizard', 9, 'index-of-small-mistakes'), 'fire-bolt', 'fireball'), ['goblin'], [900]);
    const open = again(cast(m, 'fire-bolt', 0, 20));
    expect(spell(m, 'fireball').chance).toBeLessThan(1);
    expect(spell(open, 'fireball').chance).toBe(1);
  });

  it('halves a free spell that goes to everybody, and reads it like any spell of many parts', () => {
    const one = spell(meet(hero('wizard', 3, 'cinderwick'), ['goblin', 'goblin'], [900, 900]), 'fire-bolt', 1);
    const all = spell(meet(hero('wizard', 3, 'crowd-pleaser'), ['goblin', 'goblin'], [900, 900]), 'fire-bolt', 1);
    expect(all.damage[1]).toBe(Math.round(one.damage[1] / 2));
    const wide = spell(meet(knowing(hero('wizard', 9), 'fireball'), ['goblin', 'goblin'], [900, 900]), 'fireball', 1);
    expect(all.kind).toBe(wide.kind);
  });

  describe('and the claws of the Greenmantle Vestments', () => {
    const beast = (...worn: string[]) => {
      const druid = knowing(sturdy(hero('druid', 5, ...worn)), 'produce-flame', 'thornlash', 'wildfire', 'healing-word');
      return again(wildShape(meet(druid, ['goblin', 'goblin'], [900, 900])));
    };
    const clawed = beast(...wholeSet('greenmantle-vestments')), bare = beast(...wholeSet('greenmantle-vestments', 2));
    const claw = attack(clawed);
    const plus = (range: [number, number]) => [range[0], range[1] + claw.damage[1]];

    it.each(['produce-flame', 'thornlash', 'wildfire'])('adds them to %s without touching its own odds', (id) => {
      const alone = spell(bare, id), both = spell(clawed, id);
      expect(both.kind).toBe(alone.kind);
      expect(both.chance).toBeCloseTo(alone.chance, 5);
      expect(both.damage).toEqual(plus(alone.damage));
      if (alone.chance < 1) expect(both.otherwise).toEqual(plus(alone.otherwise));
      expect(both.left).toEqual([alone.left[0] - claw.damage[1], alone.left[1]]);
    });

    it('shows them for a spell that does nothing to the enemy', () => {
      expect(forecastSpell(bare.character, bare.state, 'healing-word', foe(bare).id)).toBeNull();
      const heal = spell(clawed, 'healing-word');
      expect([heal.kind, heal.chance, heal.damage, heal.crit]).toEqual([claw.kind, claw.chance, claw.damage, claw.crit]);
    });

    it('gives a dead enemy nothing more', () => {
      const weak = { ...clawed, state: patchFoe(clawed.state, 0, { hp: { max: 1000, current: 1, temp: 0 } }) };
      expect(spell(weak, 'thornlash').damage).toEqual(spell(bare, 'thornlash').damage);
      expect(spell(weak, 'thornlash').left).toEqual([0, 0]);
    });
  });

  it("says that an enemy dies to the Reaver's Chain", () => {
    const m = meet(hero('fighter', 3, 'reavers-chain'), ['goblin'], [122]);
    expect(attack(m).left).toEqual([0, 0]);
  });

  it('tells the whole range of what comes out at random', () => {
    const bare = attack(meet(hero('fighter', 3), ['goblin'], [900])), gambit = attack(meet(hero('fighter', 3, 'tyche-gambit'), ['goblin'], [900]));
    expect(gambit.damage).toEqual([Math.round(bare.damage[0] / 2), bare.damage[1] * 2]);
    expect(gambit.chance).toBe(bare.chance);
  });

  it('counts blessings that work on spells', () => {
    const seen = (spellId: string, ...ids: string[]) => spell(meet(knowing(hero('wizard', 9, ...ids), 'fire-bolt', 'fireball'), ['goblin'], [900]), spellId);
    expect(seen('fireball', 'hecate-acuity').chance - seen('fireball').chance).toBeCloseTo(0.15, 5);
    expect(seen('fireball', 'new-moon')).toMatchObject({ kind: 'sure', chance: 1, damage: seen('fireball').damage.map((n) => 2 * n) });
    expect(seen('fireball', 'tyche-wink').crit).toMatchObject({ chance: expect.closeTo(0.15, 5) });
    expect(seen('fireball').crit).toBeUndefined();
  });

  it("leaves out Tyche's Coin, which nobody can promise", () => {
    expect(attack(meet(hero('fighter', 3, 'tyche-coin'), ['goblin'], [900]))).toEqual(attack(meet(hero('fighter', 3), ['goblin'], [900])));
  });
});
