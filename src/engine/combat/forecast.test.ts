import { describe, expect, it } from 'vitest';
import { listSpells } from '../../content/spells';
import { ClassIdSchema } from '../../schemas/ids';
import { foes, makeHero, openFight, patchFoe } from '../../test/fight';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { createDiceRoller } from '../dice';
import { playerAttack } from './attack';
import { attackWeaponId } from './attack/playerAttack';
import { forecastAttack, forecastSpell, type Forecast } from './forecast';
import { castSpell } from './spells';

const TRIES = 1500;

interface Real { landed: boolean; crit: boolean; damage: number; left: number }

function trial(act: (seed: number) => Real, promise: Forecast, label: string) {
  let landed = 0;
  let crits = 0;
  for (let seed = 0; seed < TRIES; seed++) {
    const real = act(seed);
    if (real.landed) landed++;
    if (real.crit) crits++;
    const [low, high] = !real.landed ? promise.otherwise : real.crit && promise.crit ? promise.crit.damage : promise.damage;
    expect(real.damage, `${label}: ${JSON.stringify(real)} against ${JSON.stringify(promise)}`).toBeGreaterThanOrEqual(low);
    expect(real.damage, `${label}: ${JSON.stringify(real)} against ${JSON.stringify(promise)}`).toBeLessThanOrEqual(high);
    if (real.landed && !real.crit) {
      expect(real.left, label).toBeGreaterThanOrEqual(promise.left[0]);
      expect(real.left, label).toBeLessThanOrEqual(promise.left[1]);
    }
  }
  // Four and a half standard deviations: chance alone breaks this once in 150,000 tries.
  const slack = (p: number) => 4.5 * Math.sqrt(Math.max(p * (1 - p), 0.0005) / TRIES);
  expect(Math.abs(landed / TRIES - promise.chance), `${label}: landed ${landed / TRIES}, promised ${promise.chance}`).toBeLessThan(slack(promise.chance));
  const crit = promise.crit?.chance ?? 0;
  expect(Math.abs(crits / TRIES - crit), `${label}: crits ${crits / TRIES}, promised ${crit}`).toBeLessThan(slack(crit));
}

const hpOf = (state: CombatState, id: string) => {
  const c = state.combatants.find((x) => x.id === id);
  return c?.kind === 'monster' ? c.instance.hp : { current: 0, temp: 0, max: 0 };
};

function tryAttack(character: Character, state: CombatState, label: string) {
  const id = foes(state)[0].id;
  const promise = forecastAttack(character, state, id)!;
  expect(promise, label).not.toBeNull();
  trial((seed) => {
    const after = playerAttack({ roller: createDiceRoller(seed), character, state }, id, attackWeaponId(character)!).state;
    const swings = after.attackEvents && after.attackEvents !== state.attackEvents && after.attackEvents.length > 1 ? after.attackEvents : [after.lastAttack!];
    const lost = hpOf(state, id).current + hpOf(state, id).temp - Math.max(0, hpOf(after, id).current) - hpOf(after, id).temp;
    const told = swings.filter((s) => s.targetName === swings[0].targetName).reduce((n, s) => n + (s.damageDealt ?? 0), 0);
    return { landed: swings[0].hit, crit: swings[0].crit, damage: Math.max(told, lost), left: Math.max(0, hpOf(after, id).current) };
  }, promise, label);
}

describe('the attack preview keeps its promises', () => {
  const cases = ClassIdSchema.options.filter((id) => id !== 'cleric').flatMap((id) => [1, 5, 11].map((level) => [id, level] as const));

  it.each(cases)('%s at level %i', (classId, level) => {
    const { character, state } = openFight(makeHero(classId, level), level < 5 ? ['goblin', 'skeleton'] : ['drow-warrior', 'shadow']);
    tryAttack(character, state, 'the first swing of the fight');
    tryAttack(character, { ...state, playerHasAttacked: true }, 'a later swing');
    tryAttack(character, { ...state, rerollMissesEncounterRemaining: 1 }, 'with a miss to roll again');
    tryAttack(character, patchFoe({ ...state, playerHasAttacked: true }, 0, { hp: { current: 2, max: 40, temp: 0 } }), 'a foe about to fall');
  });

  it('counts what the hero has readied', () => {
    const open = (hero: Character) => openFight(hero, ['goblin', 'skeleton']);
    for (const [label, patch] of Object.entries({
      'hidden': { nextAttackAdvantage: true },
      'aimed blow': { martialOffenseActive: true },
      'blinded': { conditions: [{ name: 'blinded' as const, source: 'test' }] },
      'sharpened': { attackBonusEncounter: 3, nextAttackBonus: 2 },
    })) {
      const { character, state } = open({ ...makeHero('fighter', 5), ...patch } as Character);
      tryAttack(character, state, label);
    }
    const smite = open(makeHero('paladin', 5, { smiteArmed: true }));
    tryAttack(smite.character, smite.state, 'smite');
    const rage = open(makeHero('barbarian', 5, { recklessActive: true, resources: { rageRoundsRemaining: 5 } }));
    tryAttack(rage.character, rage.state, 'rage');
    const sneak = open(makeHero('rogue', 7, { nextAttackForceSneak: true }));
    tryAttack(sneak.character, sneak.state, 'sneak attack');
  });

  it('says nothing when there is no swing left', () => {
    const { character, state } = openFight(makeHero('fighter'), ['goblin']);
    expect(forecastAttack({ ...character, actionEconomy: { ...character.actionEconomy, actionUsed: true } }, state, foes(state)[0].id)).toBeNull();
  });

  it('touches neither the hero nor the fight', () => {
    const { character, state } = openFight(makeHero('ranger', 5), ['goblin', 'goblin']);
    const before = JSON.stringify([character, state]);
    forecastAttack(character, state, foes(state)[0].id);
    expect(JSON.stringify([character, state])).toBe(before);
  });
});

describe('the spell preview keeps its promises', () => {
  const single = listSpells().filter((s) => s.target === 'single');

  it.each(single.map((s) => [s.id] as const))('%s', (spellId) => {
    const hero = makeHero('wizard', 18, { resources: { knownSpells: [spellId], spellSlots: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 2, 8: 1, 9: 1 } } });
    const { character, state: opened } = openFight(hero, ['drow-warrior', 'shadow']);
    const state = patchFoe(opened, 0, { hp: { current: 400, max: 400, temp: 0 } });
    const id = foes(state)[0].id;
    const promise = forecastSpell(character, state, spellId, id);
    if (!promise) return;
    const most = promise.damage[1];
    let lands = 0;
    for (let seed = 0; seed < TRIES; seed++) {
      const { state: after } = castSpell({ roller: createDiceRoller(seed), character, state, spellId, targetId: id });
      const lost = 400 - Math.max(0, hpOf(after, id).current);
      const low = Math.min(promise.damage[0], promise.otherwise[0]);
      expect(lost, `${spellId} ${JSON.stringify(promise)}`).toBeGreaterThanOrEqual(low);
      expect(lost, `${spellId} ${JSON.stringify(promise)}`).toBeLessThanOrEqual(Math.max(most, promise.crit?.damage[1] ?? 0, promise.otherwise[1]));
      const verdict = after.spellEffectEvent?.outcome;
      if (verdict ? verdict === 'landed' : false) lands++;
    }
    if (lands > 0) expect(Math.abs(lands / TRIES - promise.chance), `${spellId}: ${lands / TRIES} against ${promise.chance}`).toBeLessThan(0.07);
  });
});
