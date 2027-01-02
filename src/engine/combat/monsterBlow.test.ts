import { afterEach, describe, expect, it } from 'vitest';
import { getMonster, _clearTestMonsters, _setTestMonster } from '../../content/monsters';
import type { Monster, MonsterAction } from '../../schemas/monster';
import type { CombatState } from '../../types/combat';
import { foes, makeHero, openFight, patchFoe } from '../../test/fight';
import { createDiceRoller, type DiceRoller } from '../dice';
import { monsterAttack, playerAttack, refreshMonsterIntents } from './attack';
import { applyPlayerCondition } from './playerConditions';

const BITE: MonsterAction = {
  kind: 'attack',
  name: 'Bite',
  attackBonus: 40,
  damage: '1d4+9',
  damageType: 'piercing',
};

function beast(actions: MonsterAction[], patch: Partial<Monster> = {}): string {
  _setTestMonster({ ...getMonster('fire-giant'), id: 'test-beast', bossMechanic: undefined, actions, ...patch });
  return 'test-beast';
}

/** A roller whose d20s always come up `face` and whose other dice come up 1. */
function fixedDice(face: number): DiceRoller {
  const base = createDiceRoller(1);
  return {
    ...base,
    roll: (expression, advantage) => {
      const roll = base.roll(expression, advantage);
      const rolls = roll.rolls.map(() => 1);
      return { ...roll, rolls, total: rolls.length + roll.modifier };
    },
    d20: (_advantage, modifier = 0) => ({
      ...base.d20('normal', modifier),
      rolls: [face],
      total: face + modifier,
      natural1: face === 1,
      natural20: face === 20,
    }),
  };
}

const lines = (state: CombatState, kind: string) => state.log.filter((e) => e.kind === kind).map((e) => e.text);

describe('what a monster blow really deals', () => {
  afterEach(() => _clearTestMonsters());

  it('drains, shows and logs what is left after the guard', () => {
    const id = beast([{ ...BITE, lifeDrain: 1 }]);
    const fight = openFight(makeHero('fighter', 10), [id]);
    const state = patchFoe(fight.state, 0, { hp: { current: 50, max: 200, temp: 0 } });
    const character = { ...fight.character, hp: { ...fight.character.hp, temp: 0 }, incomingDamageReduction: 6 };
    const after = monsterAttack({ roller: fixedDice(15), state, character }, foes(state)[0].id);
    expect(after.character.hp.current).toBe(character.hp.current - 4);
    expect(foes(after.state)[0].instance.hp.current).toBe(54);
    expect(after.state.lastAttack?.damageDealt).toBe(4);
    expect(lines(after.state, 'damage').at(-1)).toMatch(/\b4\b/);
  });

  it('prints parts that add up to the damage, however the foe is scaled', () => {
    const id = beast([{ ...BITE, damage: '3d8+4' }]);
    const fight = openFight(makeHero('fighter', 5), [id]);
    for (const damageMult of [0.5, 1, 1.35]) {
      for (const level of [0, 3]) {
        const conditions = level ? [{ name: 'weakened' as const, duration: { kind: 'rounds' as const, value: 9 }, level }] : [];
        const state = patchFoe(fight.state, 0, { damageMult, conditions });
        const after = monsterAttack({ roller: fight.roller, state, character: fight.character }, foes(state)[0].id);
        const line = lines(after.state, 'damage').at(-1)!;
        const [, shown, parts] = /^Damage: (\d+) piercing \((.+)\)\.$/.exec(line)!;
        const sum = [...` + ${parts}`.matchAll(/([+-]) (\d+)/g)].reduce((n, [, sign, x]) => n + (sign === '+' ? +x : -x), 0);
        expect(sum, line).toBe(+shown);
      }
    }
  });

  it('a critical hit wasted on a mirror image is not a critical hit', () => {
    const id = beast([BITE]);
    const fight = openFight(makeHero('wizard', 5), [id]);
    const character = { ...fight.character, resources: { ...fight.character.resources, mirrorImages: 3 } };
    const always20 = fixedDice(20);
    let first = true;
    const roller: DiceRoller = {
      ...always20,
      d20: (advantage, modifier) => {
        const roll = first ? always20.d20(advantage, modifier) : fixedDice(1).d20(advantage, modifier);
        first = false;
        return roll;
      },
    };
    const after = monsterAttack({ roller, state: fight.state, character }, foes(fight.state)[0].id);
    expect(after.character.hp.current).toBe(character.hp.current);
    expect(after.state.lastAttack).toMatchObject({ hit: false, crit: false });
  });

  it('shows the damage a warded boss really takes', () => {
    const id = beast([BITE], { ac: 1, gate: { whileAddAlive: 'goblin', damageTakenPct: 0.1, wardLabel: 'x' } });
    const { roller, state, character } = openFight(makeHero('fighter', 5), [id, 'goblin']);
    const target = foes(state)[0];
    const after = playerAttack({ roller, state, character }, target.id, 'longsword');
    expect(after.state.lastAttack?.hit).toBe(true);
    const lost = target.instance.hp.current - foes(after.state)[0].instance.hp.current;
    expect(after.state.lastAttack?.damageDealt).toBe(lost);
  });
});

describe('what a monster shows before it acts', () => {
  afterEach(() => _clearTestMonsters());

  it('counts its own weakness and the rage it is about to enter', () => {
    const id = beast([BITE], { bossMechanic: 'battle-rage' });
    const { state, character } = openFight(makeHero('fighter', 5), [id]);
    const shown = (s: CombatState) => foes(refreshMonsterIntents(s, character))[0].instance.intent;
    expect(shown(state)).toMatchObject({ damageMin: 10, damageMax: 13 });
    const weakened = patchFoe(state, 0, {
      conditions: [{ name: 'weakened', duration: { kind: 'rounds', value: 10 }, level: 4 }],
    });
    expect(shown(weakened)).toMatchObject({ damageMin: 6, damageMax: 9 });
    const { max } = foes(state)[0].instance.hp;
    const bloodied = patchFoe(state, 0, { hp: { current: Math.floor(max / 2), max, temp: 0 } });
    expect(shown(bloodied)).toMatchObject({ damageMin: 12, damageMax: 15 });
  });
});

describe('a hero venom cannot touch', () => {
  afterEach(() => _clearTestMonsters());
  const VENOM: MonsterAction = {
    kind: 'debuff',
    name: 'Venom',
    condition: 'poisoned',
    saveAbility: 'con',
    saveDC: 99,
    durationRounds: 2,
  };

  it('is bitten instead of poisoned for nothing every turn', () => {
    const id = beast([VENOM, BITE]);
    const { roller, state, character } = openFight(makeHero('fighter', 5), [id]);
    expect(foes(state)[0].instance.intent?.actionKind).toBe('debuff');
    const immune = { ...character, gift: 'plaguebound' as const };
    const wary = refreshMonsterIntents(state, immune);
    expect(foes(wary)[0].instance.intent?.actionKind).toBe('attack');
    const after = monsterAttack({ roller, state: wary, character: immune }, foes(wary)[0].id);
    expect(after.state.lastAttack?.weaponName).toBe('Bite');
  });

  it('sees no poison take hold when the venom was already on its way', () => {
    const id = beast([VENOM, BITE]);
    const { roller, state, character } = openFight(makeHero('fighter', 5), [id]);
    const immune = { ...character, gift: 'plaguebound' as const };
    const after = monsterAttack({ roller, state, character: immune }, foes(state)[0].id);
    expect(after.character.conditions).toEqual([]);
    expect(after.state.spellEffectEvent?.kind).not.toBe('debuff-poison');
  });
});

describe('names of called allies', () => {
  afterEach(() => _clearTestMonsters());

  it('stay readable however many have come and gone', () => {
    const id = beast([{ kind: 'summon', name: 'Call', summonDefId: 'goblin', count: 2, cooldownRounds: 1 }]);
    const { roller, state, character } = openFight(makeHero('fighter', 5), [id]);
    let now = state;
    for (let i = 0; i < 30; i++) {
      now = monsterAttack({ roller, state: { ...now, round: i + 1 }, character }, foes(state)[0].id).state;
    }
    const names = foes(now).slice(1).map((m) => m.instance.displayName);
    expect(names).toHaveLength(60);
    expect(new Set(names).size).toBe(60);
    for (const name of names) expect(name).toMatch(/ [A-Z]{1,2}$/);
  });
});

describe('a weakened hero', () => {
  it('loses weapon damage only, and never logs a negative wound', () => {
    const { state, character } = openFight(makeHero('paladin', 5), ['fire-giant']);
    const weak = applyPlayerCondition(
      { ...character, smiteArmed: true },
      { name: 'weakened', rounds: 3, source: 'x', level: 40 },
    );
    const after = playerAttack({ roller: fixedDice(15), state, character: weak }, foes(state)[0].id, 'longsword');
    const line = lines(after.state, 'damage').at(-1);
    expect(line).toMatch(/0 slashing \+ \d+ radiant/);
  });
});
