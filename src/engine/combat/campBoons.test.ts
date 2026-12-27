import { describe, it, expect, beforeEach } from 'vitest';
import { createCharacter, STANDARD_ARRAY } from '../character/initialize';
import { createCombat, _resetMonsterInstanceCounter } from './createCombat';
import { monsterAttack, playerAttack } from './attack';
import { createDiceRoller } from '../dice';
import { getMonster } from '../../content/monsters';
import type { MonsterCombatant } from '../../types/combat';
import type { Character } from '../../types/character';
import { computeAC, critRange } from '../character/derived';
import { spellDamageBonus, spellSaveDC } from './spells/helpers';
import { rollPlayerSave } from './holdPerson';
import { withResetActionEconomy } from '../character/actions';

function makeFighter(extra: Partial<Character> = {}): Character {
  return {
    ...createCharacter({
      id: 'boon-tester',
      name: 'Boon-Bearer',
      raceId: 'human',
      classId: 'fighter',
      baseAbilityScores: {
        str: STANDARD_ARRAY[0],
        dex: STANDARD_ARRAY[2],
        con: STANDARD_ARRAY[1],
        int: STANDARD_ARRAY[5],
        wis: STANDARD_ARRAY[3],
        cha: STANDARD_ARRAY[4],
      },
      skillProficiencies: ['athletics', 'perception'],
    }),
    inventory: [{ itemId: 'longsword' }],
    equipped: { mainHand: { itemId: 'longsword' }, offHand: null, armor: null },
    ...extra,
  };
}

function makeWizard(extra: Partial<Character> = {}): Character {
  return {
    ...createCharacter({
      id: 'boon-wizard',
      name: 'Spelltaker',
      raceId: 'human',
      classId: 'wizard',
      baseAbilityScores: {
        str: STANDARD_ARRAY[5],
        dex: STANDARD_ARRAY[2],
        con: STANDARD_ARRAY[3],
        int: STANDARD_ARRAY[0],
        wis: STANDARD_ARRAY[1],
        cha: STANDARD_ARRAY[4],
      },
      skillProficiencies: ['arcana', 'history'],
    }),
    ...extra,
  };
}

describe('camp boons — derived modifiers', () => {
  beforeEach(() => _resetMonsterInstanceCounter());

  it('Steel of the Brave adds +1 to computed AC', () => {
    const baseline = makeFighter();
    const buffed = makeFighter({ campBoons: ['steel-of-the-brave'] });
    expect(computeAC(buffed)).toBe(computeAC(baseline) + 1);
  });

  it('Eye of the Hawk adds +1 to weapon attack rolls', () => {
    const goblin = getMonster('goblin');
    const baseline = makeFighter();
    const buffed = makeFighter({ campBoons: ['eye-of-the-hawk'] });

    const rollerA = createDiceRoller(42);
    const rollerB = createDiceRoller(42);

    const stateA = createCombat({ roller: rollerA, character: baseline, monsters: [{ def: goblin }] }).state;
    const stateB = createCombat({ roller: rollerB, character: buffed, monsters: [{ def: goblin }] }).state;

    const targetA = (stateA.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;
    const targetB = (stateB.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;

    const afterA = playerAttack({ roller: rollerA, character: baseline, state: stateA }, targetA, 'longsword').state;
    const afterB = playerAttack({ roller: rollerB, character: buffed, state: stateB }, targetB, 'longsword').state;

    expect(afterB.lastAttack!.attackBonus - afterA.lastAttack!.attackBonus).toBe(1);
  });

  it('Stillness of the Mind adds +1 to WIS saves (and only WIS)', () => {
    const baseline = makeFighter();
    const buffed = makeFighter({ campBoons: ['stillness-of-the-mind'] });
    const seed = 7;

    const rA = createDiceRoller(seed);
    const rB = createDiceRoller(seed);
    const wisA = rollPlayerSave(rA, baseline, 'wis', 12);
    const wisB = rollPlayerSave(rB, buffed, 'wis', 12);
    // Same roll, +1 modifier → total differs by 1.
    expect(wisB.total - wisA.total).toBe(1);
    expect(wisB.mod - wisA.mod).toBe(1);

    const rC = createDiceRoller(seed);
    const rD = createDiceRoller(seed);
    const dexA = rollPlayerSave(rC, baseline, 'dex', 12);
    const dexB = rollPlayerSave(rD, buffed, 'dex', 12);
    expect(dexB.total).toBe(dexA.total);
  });

  it('Surge of the Storm raises spell DC by +1 (Wizard)', () => {
    const baseline = makeWizard();
    const buffed = makeWizard({ campBoons: ['surge-of-the-storm'] });
    expect(spellSaveDC(buffed) - spellSaveDC(baseline)).toBe(1);
  });

  it('Might of the Mountain adds +1 weapon damage on a hit', () => {
    // Use a sturdier monster (Karzok, Ch1 boss) so a 1-shot kill can't mask
    // the +1 damage delta by flooring both monsters at 0 HP.
    const ilyich = getMonster('duergar-ilyich');
    const baseline = makeFighter();
    const buffed = makeFighter({ campBoons: ['might-of-the-mountain'] });

    let foundDelta: number | null = null;
    for (let seed = 1; seed < 200 && foundDelta === null; seed++) {
      _resetMonsterInstanceCounter();
      const rA = createDiceRoller(seed);
      _resetMonsterInstanceCounter();
      const rB = createDiceRoller(seed);

      const stateA = createCombat({ roller: rA, character: baseline, monsters: [{ def: ilyich }] }).state;
      const stateB = createCombat({ roller: rB, character: buffed, monsters: [{ def: ilyich }] }).state;

      const tA = (stateA.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;
      const tB = (stateB.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;

      const afterA = playerAttack({ roller: rA, character: baseline, state: stateA }, tA, 'longsword').state;
      const afterB = playerAttack({ roller: rB, character: buffed, state: stateB }, tB, 'longsword').state;

      if (afterA.lastAttack!.hit && afterB.lastAttack!.hit) {
        const hpA = (afterA.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).instance.hp.current;
        const hpB = (afterB.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).instance.hp.current;
        if (hpA > 0 && hpB > 0) {
          foundDelta = hpA - hpB;
        }
      }
    }
    expect(foundDelta).toBe(1);
  });

  it('Blade of the Vow seeds 3 per-combat rerolls; each damaging hit consumes one', () => {
    const giant = getMonster('fire-giant');
    const buffed = makeFighter({ campBoons: ['blade-of-the-vow'] });
    const seed = 5;
    const roller = createDiceRoller(seed);
    _resetMonsterInstanceCounter();
    const initial = createCombat({ roller, character: buffed, monsters: [{ def: giant }] });
    expect(initial.state.bladeOfVowRerollsRemaining).toBe(3);
    const target = (initial.state.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;

    // Drive attacks until three have hit — burning through all reroll charges.
    let state = initial.state;
    let char = initial.character;
    let hitsLanded = 0;
    for (let i = 0; i < 18 && hitsLanded < 3; i++) {
      const r = playerAttack({ roller, character: withResetActionEconomy(char), state }, target, 'longsword');
      state = r.state;
      char = r.character;
      if (r.state.lastAttack?.hit) hitsLanded += 1;
    }
    expect(state.bladeOfVowRerollsRemaining).toBe(0);
  });

  it('the late boons do what their cards say, twice over when taken twice', () => {
    const fighter = makeFighter();
    const wizard = makeWizard();
    const wear = (c: Character, ...campBoons: string[]) => ({ ...c, campBoons });
    const save = (c: Character) => rollPlayerSave(createDiceRoller(7), c, 'dex', 12).mod;

    expect(save(wear(fighter, 'heavy-cloak'))).toBe(save(fighter) - 2);
    expect(save(wear(fighter, 'knotted-string', 'knotted-string'))).toBe(save(fighter) + 4);
    expect(computeAC(wear(fighter, 'cut-straps'))).toBe(computeAC(fighter) - 1);
    expect(spellDamageBonus(wear(wizard, 'ember-ink'))).toBe(spellDamageBonus(wizard) + 3);
    expect(spellDamageBonus(wear(wizard, 'candle-at-both-ends'))).toBe(spellDamageBonus(wizard) + 8);
    expect(computeAC(wear(wizard, 'candle-at-both-ends'))).toBe(computeAC(wizard) - 1);
    expect(spellDamageBonus(wear(wizard, 'louder-word'))).toBe(spellDamageBonus(wizard) + 2);
    expect(critRange(wear(fighter, 'butchers-eye'))).toEqual([19, 20]);
    expect(spellSaveDC(wear(wizard, 'louder-word'))).toBe(spellSaveDC(wizard) + 1);
  });

  it('padding comes off every hit', () => {
    const lost = (c: Character) => {
      _resetMonsterInstanceCounter();
      const hero = { ...c, hp: { current: 200, max: 200, temp: 0 } };
      const { state } = createCombat({ roller: createDiceRoller(3), character: hero, monsters: [{ def: getMonster('hobgoblin') }] });
      const foe = state.combatants.find((x) => x.kind === 'monster')!;
      const roller = createDiceRoller(3);
      const rigged = { ...roller, roll: roller.roll.bind(roller), d20: () => ({ ...roller.d20(), rolls: [19], total: 40 }) };
      return 200 - monsterAttack({ roller: rigged, state, character: hero }, foe.id).character.hp.current;
    };
    const bare = lost(makeFighter());
    expect(bare).toBeGreaterThan(3);
    expect(lost(makeFighter({ campBoons: ['second-shirt'] }))).toBe(bare - 1);
    expect(lost(makeFighter({ campBoons: ['second-shirt', 'heavy-cloak'] }))).toBe(bare - 3);
  });

  it('Pot of Coals heals 10% of max HP at the start of a fight', () => {
    const hurt = makeFighter({ campBoons: ['pot-of-coals'], hp: { current: 40, max: 100, temp: 0 } });
    const open = (c: Character) =>
      createCombat({ roller: createDiceRoller(1), character: c, monsters: [{ def: getMonster('goblin') }] }).character.hp.current;
    expect(open(hurt)).toBe(50);
    expect(open({ ...hurt, campBoons: ['pot-of-coals', 'pot-of-coals'] })).toBe(60);
    expect(open({ ...hurt, hp: { ...hurt.hp, current: 97 } })).toBe(100);
  });

  it('boons stack: AC and attack bonus both apply at the same time', () => {
    const goblin = getMonster('goblin');
    const baseline = makeFighter();
    const stacked = makeFighter({
      campBoons: ['steel-of-the-brave', 'eye-of-the-hawk'],
    });

    expect(computeAC(stacked) - computeAC(baseline)).toBe(1);

    const rA = createDiceRoller(13);
    const rB = createDiceRoller(13);
    _resetMonsterInstanceCounter();
    const stateA = createCombat({ roller: rA, character: baseline, monsters: [{ def: goblin }] }).state;
    _resetMonsterInstanceCounter();
    const stateB = createCombat({ roller: rB, character: stacked, monsters: [{ def: goblin }] }).state;
    const tA = (stateA.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;
    const tB = (stateB.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;

    const afterA = playerAttack({ roller: rA, character: baseline, state: stateA }, tA, 'longsword').state;
    const afterB = playerAttack({ roller: rB, character: stacked, state: stateB }, tB, 'longsword').state;
    expect(afterB.lastAttack!.attackBonus - afterA.lastAttack!.attackBonus).toBe(1);
  });
});
