import { logLine } from '../../test/logLine';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createCharacter, STANDARD_ARRAY } from '../character/initialize';
import { createCombat, _resetMonsterInstanceCounter } from './createCombat';
import { playerAttack, monsterAttack } from './attack';
import { createDiceRoller } from '../dice';
import { getMonster, _setTestMonster, _clearTestMonsters } from '../../content/monsters';
import { MonsterSchema, type Monster } from '../../schemas/monster';
import type { MonsterCombatant, CombatState } from '../../types/combat';
import type { Character } from '../../types/character';

function makeHuman(extra: Partial<Character> = {}): Character {
  return {
    ...createCharacter({
      id: 'test-hero',
      name: 'Tester',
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

describe('combat effects — turn order', () => {
  beforeEach(() => _resetMonsterInstanceCounter());

  it('player always acts first; monsters follow in spawn order', () => {
    const goblin = getMonster('goblin');
    const hero = makeHuman();
    const roller = createDiceRoller(42);
    const state = createCombat({ roller, character: hero, monsters: [{ def: goblin }] }).state;
    expect(state.turnOrder[0]).toBe('player');
    expect(state.turnOrder).toHaveLength(2);
    expect(state.log[0].text).toMatch(logLine('combatBegins'));
  });
});

describe('combat effects — temp HP at combat start', () => {
  beforeEach(() => _resetMonsterInstanceCounter());

  it('does not stack on top of existing temp HP', () => {
    const goblin = getMonster('goblin');
    const blessed = makeHuman({ blessings: ['eos-dawn'], hp: { max: 20, current: 20, temp: 5 } });
    const roller = createDiceRoller(7);
    const after = createCombat({ roller, character: blessed, monsters: [{ def: goblin }] }).character;
    expect(after.hp.temp).toBe(5);
  });
});

describe('combat effects — temp HP absorbs damage', () => {
  beforeEach(() => _resetMonsterInstanceCounter());

  it('drains temp HP before regular HP', () => {
    const goblin = getMonster('goblin');
    let blessed = makeHuman({ blessings: ['eos-dawn'], hp: { max: 20, current: 20, temp: 0 } });
    const roller = createDiceRoller(11);
    const init = createCombat({ roller, character: blessed, monsters: [{ def: goblin }] });
    const initial = init.state;
    blessed = init.character;
    expect(blessed.hp.temp).toBe(3);
    const startCurrent = blessed.hp.current;

    const goblinId = (initial.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;

    // Force a hit by spinning the seeded roller — but easier: just simulate
    // many monster attacks until at least one connects. (Deterministic per seed.)
    let state: CombatState = initial;
    let consumed = false;
    for (let i = 0; i < 30 && !consumed; i++) {
      const before = blessed.hp.temp;
      const r = monsterAttack({ roller, character: blessed, state }, goblinId);
      state = r.state;
      blessed = r.character;
      if (blessed.hp.temp < before) consumed = true;
      if (state.status !== 'active') break;
    }
    expect(consumed).toBe(true);
    // If only temp absorbed, current is still at start.
    if (blessed.hp.temp > 0) {
      expect(blessed.hp.current).toBe(startCurrent);
    }
  });
});

describe("combat effects — Tyche's Wager", () => {
  beforeEach(() => _resetMonsterInstanceCounter());

  it('rolls a miss again and takes it from the rolls of the run', () => {
    const goblin = getMonster('goblin');
    let consumed = false;
    for (let seed = 1; seed <= 50 && !consumed; seed++) {
      let eyed = makeHuman({ delveBudgets: { rerollsLeft: 1 } });
      const roller = createDiceRoller(seed);
      const init = createCombat({ roller, character: eyed, monsters: [{ def: goblin }] });
      let state = init.state;
      eyed = init.character;
      state = {
        ...state,
        combatants: state.combatants.map((c) =>
          c.kind === 'monster' ? { ...c, instance: { ...c.instance, ac: 99 } } : c,
        ),
      };
      const goblinId = (state.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;
      const atk = playerAttack({ roller, character: eyed, state }, goblinId, 'longsword');
      state = atk.state;
      eyed = atk.character;
      if (eyed.delveBudgets?.rerollsLeft === 0) {
        const rerollLog = state.log.find((e) => e.text.includes("Tyche's Wager"));
        expect(rerollLog).toBeDefined();
        consumed = true;
      }
    }
    expect(consumed).toBe(true);
  });
});

/**
 * The `battle-rage` MECHANIC still ships on ~18 monsters, but the Ch1-3 bosses
 * moved their half-HP turn onto the framework PHASE system (see the Karzok
 * berserk-phase block below). This mechanic coverage therefore runs against a
 * test-local `battle-rage` fixture rather than a real boss, so it stays honest
 * regardless of how the content bosses evolve.
 */
function ragerFixture(): Monster {
  return MonsterSchema.parse({
    id: 'test-rager',
    name: 'Test Rager',
    cr: '2',
    size: 'medium',
    creatureType: 'humanoid (test)',
    ac: 13,
    maxHp: 32,
    speed: 30,
    abilityScores: { str: 15, dex: 11, con: 14, int: 10, wis: 10, cha: 9 },
    passivePerception: 10,
    actions: [
      { kind: 'attack', name: 'Cleaver', attackBonus: 5, damage: '1d10+3', damageType: 'slashing', reach: 5 },
    ],
    bossMechanic: 'battle-rage',
  });
}

function halveHp(state: CombatState, id: string): CombatState {
  return {
    ...state,
    combatants: state.combatants.map((c) =>
      c.id === id && c.kind === 'monster'
        ? { ...c, instance: { ...c.instance, hp: { ...c.instance.hp, current: Math.floor(c.instance.hp.max / 2) } } }
        : c,
    ),
  };
}

describe('combat effects — Battle Rage (mechanic)', () => {
  beforeEach(() => {
    _resetMonsterInstanceCounter();
    _setTestMonster(ragerFixture());
  });
  afterEach(() => _clearTestMonsters());

  function setupRager(seed = 7): { state: CombatState; ragerId: string; hero: Character; roller: ReturnType<typeof createDiceRoller> } {
    const def = ragerFixture();
    const hero = makeHuman();
    const roller = createDiceRoller(seed);
    let state = createCombat({ roller, character: hero, monsters: [{ def }] }).state;
    const ragerId = (state.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;
    // Drop it to half HP so the next monsterAttack triggers rage.
    state = halveHp(state, ragerId);
    return { state, ragerId, hero, roller };
  }

  it('enters Battle Rage when reduced to half HP', () => {
    const { state, ragerId, hero, roller } = setupRager();
    const next = monsterAttack({ roller, character: hero, state }, ragerId).state;
    const rageLog = next.log.find((l) => logLine('battleRage').test(l.text));
    expect(rageLog).toBeDefined();
    // Announcement must read as +2 damage only (no advantage clause).
    expect(rageLog!.text).toContain('+2 damage per hit');
    expect(rageLog!.text).not.toContain('advantage');
    const after = next.combatants.find((c) => c.id === ragerId);
    expect(after?.kind === 'monster' && after.instance.bossRageActive).toBe(true);
  });

  it('a healthy monster is not raging', () => {
    const def = ragerFixture();
    const hero = makeHuman();
    const roller = createDiceRoller(7);
    const state = createCombat({ roller, character: hero, monsters: [{ def }] }).state;
    const ragerId = (state.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;
    const next = monsterAttack({ roller, character: hero, state }, ragerId).state;
    expect(next.log.find((l) => logLine('battleRage').test(l.text))).toBeUndefined();
  });

  it('rage attack roll has no advantage marker (rage no longer grants advantage)', () => {
    // Sweep seeds so we don't depend on a specific roll outcome — every
    // rage-turn attack log line should be free of any "advantage" suffix
    // (the only advantage source post-rebalance is paralyze, and the fixture
    // does not paralyze).
    for (let seed = 1; seed <= 10; seed++) {
      const hero = makeHuman();
      const roller = createDiceRoller(seed);
      let state = createCombat({ roller, character: hero, monsters: [{ def: ragerFixture() }] }).state;
      const ragerId = (state.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;
      state = halveHp(state, ragerId);
      const next = monsterAttack({ roller, character: hero, state }, ragerId).state;
      const attackLine = next.log.find((l) => l.text.includes('Cleaver'));
      expect(attackLine).toBeDefined();
      expect(attackLine!.text).not.toContain('advantage');
    }
  });

  it('rage still adds +2 to damage on hits', () => {
    // Find a seed where the rage-turn attack connects, then assert the
    // damage line carries the "+2 rage" suffix.
    let confirmed = false;
    for (let seed = 1; seed <= 200 && !confirmed; seed++) {
      const hero = makeHuman();
      const roller = createDiceRoller(seed);
      let state = createCombat({ roller, character: hero, monsters: [{ def: ragerFixture() }] }).state;
      const ragerId = (state.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;
      state = halveHp(state, ragerId);
      const next = monsterAttack({ roller, character: hero, state }, ragerId).state;
      const damageLine = next.log.find((l) => l.kind === 'damage' && l.text.includes('rage'));
      if (damageLine) {
        expect(damageLine.text).toContain('+ 2 rage');
        confirmed = true;
      }
    }
    expect(confirmed).toBe(true);
  });
});

/**
 * Karzok's half-HP berserk is now a boss-framework PHASE: above half he trades
 * plain War Hammer swings; at half the "Stone Fury" phase swaps his
 * action list to a telegraphed Overhead Smash, enrages (+2 phase damage), drops
 * his AC by 2, and flips the transform hook. The charge resolves the turn after
 * it is read, carrying the phase enrage.
 */
describe('combat effects — Berserk phase (Karzok)', () => {
  beforeEach(() => _resetMonsterInstanceCounter());

  function monsterId(state: CombatState): string {
    return (state.combatants.find((c) => c.kind === 'monster') as MonsterCombatant).id;
  }
  function instanceOf(state: CombatState, id: string) {
    return (state.combatants.find((c) => c.id === id) as MonsterCombatant).instance;
  }

  it('above half HP uses the plain War Hammer with no phase markers', () => {
    const ilyich = getMonster('duergar-ilyich');
    const hero = makeHuman();
    const roller = createDiceRoller(7);
    const state = createCombat({ roller, character: hero, monsters: [{ def: ilyich }] }).state;
    const id = monsterId(state);
    const next = monsterAttack({ roller, character: hero, state }, id).state;
    expect(next.log.some((l) => l.text.includes('War Hammer'))).toBe(true);
    expect(next.log.some((l) => /now I'm awake/i.test(l.text))).toBe(false);
    expect(instanceOf(next, id).phasesEntered ?? []).toEqual([]);
  });

  it('at half HP enters Stone Fury and winds up the Overhead Smash (no hit that turn)', () => {
    const ilyich = getMonster('duergar-ilyich');
    const hero = makeHuman();
    const roller = createDiceRoller(7);
    let state = createCombat({ roller, character: hero, monsters: [{ def: ilyich }] }).state;
    const id = monsterId(state);
    state = halveHp(state, id); // 16 → at/below 50% of 32
    const before = state.attackEventCounter;
    const next = monsterAttack({ roller, character: hero, state }, id).state;
    expect(next.log.some((l) => /now I'm awake/i.test(l.text))).toBe(true);
    // The wind-up spends the whole turn — no attack resolves yet.
    expect(next.attackEventCounter - before).toBe(0);
    const inst = instanceOf(next, id);
    expect(inst.phasesEntered).toEqual([0]);
    expect(inst.phaseDamageBonus).toBe(2);
    expect(inst.transformed).toBe(true);
    expect(inst.ac).toBe(13); // 15 − 2 (guard dropped)
    expect(inst.pendingTelegraph?.actionName).toBe('Overhead Smash');
  });

  it('the charged Overhead Smash lands the next turn, carrying the +2 phase enrage', () => {
    const ilyich = getMonster('duergar-ilyich');
    let confirmed = false;
    for (let seed = 1; seed <= 200 && !confirmed; seed++) {
      _resetMonsterInstanceCounter();
      const hero = makeHuman();
      const roller = createDiceRoller(seed);
      let state = createCombat({ roller, character: hero, monsters: [{ def: ilyich }] }).state;
      const id = monsterId(state);
      state = halveHp(state, id);
      // Turn 1: enter the phase + begin the charge.
      const charged = monsterAttack({ roller, character: hero, state }, id);
      expect(charged.state.log.some((l) => /now I'm awake/i.test(l.text))).toBe(true);
      // Turn 2: the charge resolves into one real Overhead Smash.
      const before = charged.state.attackEventCounter;
      const resolved = monsterAttack({ roller, character: charged.character, state: charged.state }, id);
      expect(resolved.state.log.some((l) => logLine('chargedUnleash', { action: 'Overhead Smash' }).test(l.text))).toBe(true);
      expect(resolved.state.attackEventCounter - before).toBe(1);
      const dmg = resolved.state.log.find((l) => l.kind === 'damage' && l.text.includes('phase'));
      if (dmg) {
        expect(dmg.text).toContain('+ 2 phase');
        confirmed = true;
      }
    }
    expect(confirmed).toBe(true);
  });
});
