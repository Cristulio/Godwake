import { afterEach, describe, it, expect } from 'vitest';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { getMonster } from '../../content/monsters';
import { useSettingsStore } from '../../stores/settingsStore';
import { foes, makeHero, openFight } from '../../test/fight';
import { monsterAttack } from './attack';
import { buildPostmortem } from './postmortem';

function bareCharacter(overrides: Partial<Character> = {}): Character {
  return {
    id: 'p1',
    name: 'Caelis',
    raceId: 'human',
    classId: 'fighter',
    subclassId: null,
    baseAbilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1,
    xp: 0,
    skillProficiencies: [],
    expertSkills: [],
    hp: { current: 0, max: 12, temp: 0 },
    hitDice: { current: 1, max: 1, die: 10 },
    conditions: [],
    inventory: [],
    equipped: { mainHand: null, offHand: null, armor: null },
    resources: {},
    actionEconomy: {
      actionUsed: false,
      bonusActionUsed: false,
      reactionUsed: false,
    },
    quirks: [],
    blessings: [],
    goldInPocket: 0,
    renown: 0,
    ...overrides,
  } as Character;
}

function bareState(overrides: Partial<CombatState> = {}): CombatState {
  return {
    combatants: [],
    turnOrder: [],
    currentTurnIndex: 0,
    round: 1,
    log: [],
    status: 'player-defeat',
    attackEventCounter: 0,
    playerHasAttacked: true,
    playerAttacksThisTurn: 0,
    ...overrides,
  };
}

describe('buildPostmortem', () => {
  afterEach(() => useSettingsStore.setState({ locale: 'en' }));

  it('counts a death in Spanish under the same attack name the bestiary looks up', () => {
    useSettingsStore.setState({ locale: 'es' });
    const fight = openFight(makeHero('wizard'), ['fire-giant']);
    let { state, character } = { ...fight, character: { ...fight.character, hp: { current: 1, max: 9, temp: 0 } } };
    for (let i = 0; i < 30 && character.hp.current > 0; i++) {
      ({ state, character } = monsterAttack({ state, character, roller: fight.roller }, foes(state)[0].id));
    }
    const p = buildPostmortem(state, character);
    expect(state.lastAttack?.weaponName).not.toBe(p.attackName);
    expect(getMonster('fire-giant').actions.map((a) => a.name)).toContain(p.attackName);
  });

  it('quotes the killing blow when lastAttack is set', () => {
    const ch = bareCharacter();
    const state = bareState({
      lastAttack: {
        id: 1,
        attackerName: 'Karzok',
        attackerId: 'm1',
        attackerDefId: 'duergar-ilyich',
        targetName: 'Caelis',
        attackerKind: 'monster',
        weaponName: 'Estallido',
        actionName: 'Eldritch Burst',
        attackBonus: 5,
        natural: 14,
        total: 19,
        targetAC: 12,
        hit: true,
        crit: false,
        damageDealt: 18,
        damageType: 'psychic',
      },
    });
    const p = buildPostmortem(state, ch);
    expect(p.killerName).toBe('Karzok');
    expect(p.killerDefId).toBe('duergar-ilyich');
    expect(p.attackName).toBe('Eldritch Burst');
    expect(p.damageDealt).toBe(18);
    expect(p.damageType).toBe('psychic');
  });

  it('attributes the failed save when the player still bears the condition', () => {
    const ch = bareCharacter({
      conditions: [
        {
          name: 'paralyzed',
          duration: { kind: 'rounds', value: 2 },
          saveDC: 13,
          saveAbility: 'wis',
        },
      ],
    });
    const state = bareState({
      lastSave: {
        id: 1,
        sourceName: 'Hold Person',
        casterName: 'Magistrate',
        ability: 'wis',
        dc: 13,
        mod: -1,
        natural: 7,
        total: 6,
        success: false,
        advantage: false,
      },
    });
    const p = buildPostmortem(state, ch);
    expect(p.failedSave).toBeDefined();
    expect(p.failedSave?.sourceName).toBe('Hold Person');
    expect(p.failedSave?.rolled).toBe(7);
    expect(p.failedSave?.dc).toBe(13);
  });

  it('skips the failed-save attribution when the condition is no longer active', () => {
    const ch = bareCharacter({ conditions: [] });
    const state = bareState({
      lastSave: {
        id: 1,
        sourceName: 'Hold Person',
        ability: 'wis',
        dc: 13,
        mod: 0,
        natural: 8,
        total: 8,
        success: false,
        advantage: false,
      },
    });
    const p = buildPostmortem(state, ch);
    expect(p.failedSave).toBeUndefined();
  });

  it('lists only what the player still had and could have used', () => {
    const ch = bareCharacter({
      resources: { secondWindAvailable: true, actionSurgeRemaining: 1, spellSlots: { 1: 2, 2: 1 } },
      inventory: [{ itemId: 'potion-healing' }, { itemId: 'potion-healing' }, { itemId: 'longsword' }],
    });
    expect(buildPostmortem(bareState(), ch).unspent).toEqual([
      { id: 'secondWind', n: 1 },
      { id: 'actionSurge', n: 1 },
      { id: 'spellSlots', n: 3 },
      { id: 'potions', n: 2 },
    ]);
    expect(buildPostmortem(bareState(), bareCharacter()).unspent).toEqual([]);
  });

  it('a hero who never had Second Wind is not told about it', () => {
    const ranger = makeHero('ranger', 11);
    expect(ranger.resources.secondWindAvailable).toBe(true);
    expect(buildPostmortem(bareState(), { ...ranger, inventory: [] }).unspent).toEqual([]);
  });

  it('produces a safe shape when nothing is known', () => {
    const p = buildPostmortem(bareState(), bareCharacter());
    expect(p.killerName).toBe('Unknown');
    expect(p.attackName).toBeUndefined();
    expect(p.damageDealt).toBeUndefined();
    expect(p.failedSave).toBeUndefined();
  });
});
