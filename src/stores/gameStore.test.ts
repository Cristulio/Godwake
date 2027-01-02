import { describe, it, expect, beforeEach } from 'vitest';
import {
  useGameStore,
  RENOWN_PER_DELVE_CLEAR,
  RENOWN_PER_DELVE_FAILURE,
  RENOWN_PER_CHAPTER_BOSS,
  RENOWN_PER_ROOM_REACHED,
  RENOWN_PER_MOB_KILLED,
  GROVE_UNLOCK_THRESHOLD,
} from './gameStore';
import { useCharacterStore } from './characterStore';
import { useDelveStore } from './delveStore';
import { useMetaStore } from './metaStore';
import { useScreenStore } from './screenStore';
import { useCombatStore } from './combatStore';
import { getUpgrade } from '../content/upgrades';
import { applyPermanentUpgrade } from '../engine/character/upgrades';
import { createCharacter, STANDARD_ARRAY } from '../engine/character/initialize';
import { createGodwakeDelve } from '../engine/delve';
import { effectiveAbilityScores } from '../engine/character/derived';
import { hasPendingLevelUp } from '../engine/character/leveling';
import { abilityModifier } from '../types/abilities';
import { getClass } from '../content/classes';
import { getRace } from '../content/races';
import type { Character } from '../types/character';
import type { DelveState } from '../types/delve';

function makeWizard(extra: Partial<Character> = {}): Character {
  return {
    ...createCharacter({
      id: 'test-wizard',
      name: 'Inara',
      raceId: 'human',
      classId: 'wizard',
      baseAbilityScores: {
        str: STANDARD_ARRAY[5], // 8
        dex: STANDARD_ARRAY[3], // 12
        con: STANDARD_ARRAY[2], // 13
        int: STANDARD_ARRAY[0], // 15
        wis: STANDARD_ARRAY[1], // 14
        cha: STANDARD_ARRAY[4], // 10
      },
      skillProficiencies: ['arcana', 'history'],
    }),
    ...extra,
  };
}

function makeFighter(extra: Partial<Character> = {}): Character {
  return {
    ...createCharacter({
      id: 'test-fighter',
      name: 'Brick',
      raceId: 'human',
      classId: 'fighter',
      baseAbilityScores: {
        str: STANDARD_ARRAY[0], // 15
        con: STANDARD_ARRAY[1], // 14
        dex: STANDARD_ARRAY[2], // 13
        wis: STANDARD_ARRAY[3], // 12
        cha: STANDARD_ARRAY[4], // 10
        int: STANDARD_ARRAY[5], // 8
      },
      skillProficiencies: ['athletics', 'perception'],
    }),
    ...extra,
  };
}

function expectedBaseHpMax(ch: Character): number {
  const cls = getClass(ch.classId);
  const race = getRace(ch.raceId);
  const conMod = abilityModifier(effectiveAbilityScores(ch).con);
  const bonusHp = race.bonusHpPerLevel ?? 0;
  const classBonusHp = ch.classId === 'wizard' ? 1 : 0;
  return cls.hitDie + conMod + bonusHp + classBonusHp;
}

interface ResetSlices {
  character?: Character | null;
  delve?: DelveState | null;
  unlockedUpgrades?: Record<string, number>;
  hasReincarnated?: boolean;
  deathCount?: number;
  druidGroveUnlocked?: boolean;
  chapter1Cleared?: boolean;
}

function resetStores(extra: ResetSlices = {}) {
  useCharacterStore.setState({
    character: extra.character ?? makeFighter(),
    saveSeed: null,
  });
  useDelveStore.setState({ delve: extra.delve ?? createGodwakeDelve(1) });
  useCombatStore.setState({ combat: null });
  useMetaStore.setState({
    hasReincarnated: extra.hasReincarnated ?? false,
    deathCount: extra.deathCount ?? 0,
    discoveredMonsters: [],
    monsterEncounters: {},
    unlockedUpgrades: extra.unlockedUpgrades ?? {},
    chapter1Cleared: extra.chapter1Cleared ?? false,
    druidGroveUnlocked: extra.druidGroveUnlocked ?? false,
    ascensionUnlocked: 0,
  });
  useScreenStore.setState({
    screen: 'delve',
    introSeen: true,
    taunt: null,
    tutorialQueue: [],
    hubUnlockQueue: [],
    pendingDescent: false,
  });
}

describe('gameStore.startDelve — HP preservation', () => {
  beforeEach(() => {
    useCharacterStore.setState({ character: null, saveSeed: null });
    useDelveStore.setState({ delve: null });
    useCombatStore.setState({ combat: null });
    useMetaStore.setState({ unlockedUpgrades: {} });
    useScreenStore.setState({ screen: 'hub' });
  });

  it('preserves the wizard +1/level baseline across a descent', () => {
    const wizard = makeWizard();
    const expectedAtCreation = expectedBaseHpMax(wizard);
    expect(wizard.hp.max).toBe(expectedAtCreation);

    useCharacterStore.setState({ character: wizard });
    useGameStore.getState().startDelve(createGodwakeDelve(1));

    const after = useCharacterStore.getState().character!;
    expect(after.hp.max).toBe(expectedAtCreation);
    expect(after.hp.current).toBe(expectedAtCreation);
  });

  it('preserves Mantle of the Wakened R3 (+15 HP) for a wizard across startDelve', () => {
    const wizard = makeWizard({ permanentBonuses: { hp: 15 } });
    const expected = expectedBaseHpMax(wizard) + 15;

    useCharacterStore.setState({ character: wizard });
    useMetaStore.setState({ unlockedUpgrades: { 'mantle-of-the-wakened': 3 } });
    useGameStore.getState().startDelve(createGodwakeDelve(1));

    const after = useCharacterStore.getState().character!;
    expect(after.hp.max).toBe(expected);
    expect(after.hp.current).toBe(expected);
  });

  it('preserves Mantle R5 (+25 HP) for a fighter across startDelve', () => {
    const fighter = makeFighter({ permanentBonuses: { hp: 25 } });
    const expected = expectedBaseHpMax(fighter) + 25;

    useCharacterStore.setState({ character: fighter });
    useMetaStore.setState({ unlockedUpgrades: { 'mantle-of-the-wakened': 5 } });
    useGameStore.getState().startDelve(createGodwakeDelve(1));

    const after = useCharacterStore.getState().character!;
    expect(after.hp.max).toBe(expected);
    expect(after.hp.current).toBe(expected);
  });

  it('stacks permanentBonuses.hp with the wizard baseline', () => {
    // Mantle R2 (+10) + Iron Will (+5) = +15 over baseline.
    const wizard = makeWizard({ permanentBonuses: { hp: 15 } });
    const expected = expectedBaseHpMax(wizard) + 15;

    useCharacterStore.setState({ character: wizard });
    useMetaStore.setState({
      unlockedUpgrades: { 'mantle-of-the-wakened': 2, 'iron-will': 1 },
    });
    useGameStore.getState().startDelve(createGodwakeDelve(1));

    const after = useCharacterStore.getState().character!;
    expect(after.hp.max).toBe(expected);
  });
});

describe('addDelveReward — XP propagation (Hades-style within-run)', () => {
  beforeEach(() => resetStores());

  it('increments character.xp, not just delve.xpEarned', () => {
    expect(useCharacterStore.getState().character?.xp ?? 0).toBe(0);
    expect(useDelveStore.getState().delve?.xpEarned ?? 0).toBe(0);

    useGameStore.getState().addDelveReward(0, 100);

    expect(useCharacterStore.getState().character?.xp).toBe(100);
    expect(useDelveStore.getState().delve?.xpEarned).toBe(100);
  });

  it('stacks across multiple reward grants', () => {
    useGameStore.getState().addDelveReward(0, 80);
    useGameStore.getState().addDelveReward(0, 150);
    expect(useCharacterStore.getState().character?.xp).toBe(230);
    expect(useDelveStore.getState().delve?.xpEarned).toBe(230);
  });

  it('hitting 300 XP from addDelveReward flips hasPendingLevelUp true and routes to level-up', () => {
    expect(hasPendingLevelUp(useCharacterStore.getState().character!)).toBe(false);
    useGameStore.getState().addDelveReward(0, 300);
    const ch = useCharacterStore.getState().character!;
    expect(hasPendingLevelUp(ch)).toBe(true);
    expect(useScreenStore.getState().screen).toBe('level-up');
  });

  it('keeps screen unchanged when the reward does not cross a threshold', () => {
    useScreenStore.setState({ screen: 'delve' });
    useGameStore.getState().addDelveReward(0, 100);
    expect(useScreenStore.getState().screen).toBe('delve');
  });
});

describe('finishDelve — renown economy', () => {
  beforeEach(() => resetStores());

  it('a shallow death pays only the tiny failure floor (soul-mark = 0)', () => {
    expect(RENOWN_PER_DELVE_FAILURE).toBe(3);
    useDelveStore.setState({
      delve: { ...useDelveStore.getState().delve!, phase: 'failed' },
    });
    const startingRenown = useCharacterStore.getState().character!.renown;
    useGameStore.getState().finishDelve();
    expect(useCharacterStore.getState().character!.renown).toBe(
      startingRenown + RENOWN_PER_DELVE_FAILURE,
    );
  });

  it('clear awards 50 renown (soul-mark = 0)', () => {
    expect(RENOWN_PER_DELVE_CLEAR).toBe(50);
    useDelveStore.setState({
      delve: { ...useDelveStore.getState().delve!, phase: 'completed' },
    });
    const startingRenown = useCharacterStore.getState().character!.renown;
    useGameStore.getState().finishDelve();
    expect(useCharacterStore.getState().character!.renown).toBe(startingRenown + 50);
  });

  it('death mid-Ch2 after Karzok-kill stacks failure base + 1 boss + depth', () => {
    expect(RENOWN_PER_CHAPTER_BOSS).toBe(25);
    const delve = useDelveStore.getState().delve!;
    // currentRoomIdx 20 → slice(0, 20) counts Karzok (idx 12) for the boss stack;
    // depth credits the route ACTUALLY VISITED (entry node seeded free).
    const visited = delve.rooms.slice(0, 13).map((r) => r.id);
    useDelveStore.setState({
      delve: { ...delve, currentRoomIdx: 20, phase: 'failed', visitedRoomIds: visited },
    });
    const startingRenown = useCharacterStore.getState().character!.renown;
    useGameStore.getState().finishDelve();
    const expectedGain =
      RENOWN_PER_DELVE_FAILURE +
      RENOWN_PER_CHAPTER_BOSS * 1 +
      RENOWN_PER_ROOM_REACHED * (visited.length - 1);
    expect(useCharacterStore.getState().character!.renown).toBe(startingRenown + expectedGain);
  });

  it('mobs felled this run are paid on top of the floor + depth', () => {
    const delve = useDelveStore.getState().delve!;
    const visited = delve.rooms.slice(0, 5).map((r) => r.id);
    useDelveStore.setState({
      delve: {
        ...delve,
        currentRoomIdx: 5,
        phase: 'failed',
        visitedRoomIds: visited,
        mobsKilled: 9,
      },
    });
    const startingRenown = useCharacterStore.getState().character!.renown;
    useGameStore.getState().finishDelve();
    const expectedGain =
      RENOWN_PER_DELVE_FAILURE +
      RENOWN_PER_MOB_KILLED * 9 +
      RENOWN_PER_ROOM_REACHED * (visited.length - 1);
    expect(useCharacterStore.getState().character!.renown).toBe(startingRenown + expectedGain);
  });

  it('death mid-Ch4 stacks failure base + 3 bosses + the deeper depth credit', () => {
    const delve = useDelveStore.getState().delve!;
    // Die one node short of the Matron: the three earlier chapter bosses are
    // behind us. Boss count is read from the actual branching layout so the
    // assertion holds whatever indices the generator assigns.
    const matronIdx = delve.rooms.findIndex(
      (r) => r.kind === 'boss' && r.monsters?.[0]?.defId === 'drow-matron-mother',
    );
    const idx = matronIdx - 1;
    const bosses = delve.rooms.slice(0, idx).filter((r) => r.kind === 'boss').length;
    expect(bosses).toBe(3);
    // A real route into Ch4 walks far fewer nodes than the flat index spans; the
    // depth credit follows the visited trail, not currentRoomIdx.
    const visited = delve.rooms.slice(0, 32).map((r) => r.id);
    useDelveStore.setState({
      delve: { ...delve, currentRoomIdx: idx, phase: 'failed', visitedRoomIds: visited },
    });
    const startingRenown = useCharacterStore.getState().character!.renown;
    useGameStore.getState().finishDelve();
    const expectedGain =
      RENOWN_PER_DELVE_FAILURE +
      RENOWN_PER_CHAPTER_BOSS * bosses +
      RENOWN_PER_ROOM_REACHED * (visited.length - 1);
    expect(useCharacterStore.getState().character!.renown).toBe(startingRenown + expectedGain);
  });

  it('full clear pays the clear premium + all six bosses + full depth', () => {
    const delve = useDelveStore.getState().delve!;
    // A clear ends at the Unmade (the terminal node); slice(0, idx+1) counts all six.
    const idx = delve.rooms.findIndex(
      (r) => r.kind === 'boss' && r.monsters?.[0]?.defId === 'the-unmade',
    );
    const bosses = delve.rooms.slice(0, idx + 1).filter((r) => r.kind === 'boss').length;
    expect(bosses).toBe(6);
    // A clear walks one node per layer through all six chapters — a real subset
    // of the flat list. Depth credits that visited route, not the flat index.
    const visited = delve.rooms.slice(0, 60).map((r) => r.id);
    useDelveStore.setState({
      delve: { ...delve, currentRoomIdx: idx, phase: 'completed', visitedRoomIds: visited },
    });
    const startingRenown = useCharacterStore.getState().character!.renown;
    useGameStore.getState().finishDelve();
    const expectedGain =
      RENOWN_PER_DELVE_CLEAR +
      RENOWN_PER_CHAPTER_BOSS * bosses +
      RENOWN_PER_ROOM_REACHED * (visited.length - 1);
    expect(useCharacterStore.getState().character!.renown).toBe(startingRenown + expectedGain);
  });

  it('orders clear > deep death > shallow death (depth rewards pushing farther)', () => {
    const base = useDelveStore.getState().delve!;
    const payout = (patch: Partial<DelveState>): number => {
      useCharacterStore.setState({
        character: { ...useCharacterStore.getState().character!, renown: 0 },
      });
      useDelveStore.setState({ delve: { ...base, ...patch } });
      useGameStore.getState().finishDelve();
      return useCharacterStore.getState().character!.renown;
    };

    // Depth now rewards the route ACTUALLY VISITED: a longer trail = more credit.
    const ids = base.rooms.map((r) => r.id);
    const shallowDeath = payout({
      currentRoomIdx: 3,
      phase: 'failed',
      visitedRoomIds: ids.slice(0, 4),
    });
    const deepDeath = payout({
      currentRoomIdx: 43,
      phase: 'failed',
      visitedRoomIds: ids.slice(0, 24),
    });
    const clear = payout({
      currentRoomIdx: 57,
      phase: 'completed',
      visitedRoomIds: ids.slice(0, 39),
    });

    expect(shallowDeath).toBeLessThan(deepDeath);
    expect(deepDeath).toBeLessThan(clear);
  });
});

describe('Grove upgrade — Pilgrim\'s Boots', () => {
  beforeEach(() => resetStores());

  it('rank 1 costs 25 renown', () => {
    const up = getUpgrade('pilgrims-boots');
    expect(up.maxRank).toBe(1);
    expect(up.costForRank(1)).toBe(25);
  });

  it('purchase at 25 renown succeeds and bumps maximum HP', () => {
    useCharacterStore.setState({
      character: { ...useCharacterStore.getState().character!, renown: 25 },
    });
    const before = useCharacterStore.getState().character!.permanentBonuses?.hp ?? 0;
    const res = useGameStore.getState().purchaseUpgrade('pilgrims-boots');
    expect(res.ok).toBe(true);
    const ch = useCharacterStore.getState().character!;
    expect(ch.renown).toBe(0);
    expect((ch.permanentBonuses?.hp ?? 0) - before).toBe(2);
    expect(useMetaStore.getState().unlockedUpgrades['pilgrims-boots']).toBe(1);
  });

  it('purchase at 24 renown fails', () => {
    useCharacterStore.setState({
      character: { ...useCharacterStore.getState().character!, renown: 24 },
    });
    const res = useGameStore.getState().purchaseUpgrade('pilgrims-boots');
    expect(res.ok).toBe(false);
  });

  it('apply() adds +2 HP via applyPermanentUpgrade', () => {
    const ch = useCharacterStore.getState().character!;
    const beforeHp = ch.permanentBonuses?.hp ?? 0;
    const after = applyPermanentUpgrade(ch, 'pilgrims-boots', 1);
    expect((after.permanentBonuses?.hp ?? 0) - beforeHp).toBe(2);
  });
});

describe('Grove gating — ascension-locked deeper tiers', () => {
  beforeEach(() => resetStores());

  it('refuses a clear-gated upgrade before the chain has been cleared', () => {
    useCharacterStore.setState({
      character: { ...useCharacterStore.getState().character!, renown: 1000 },
    });
    useMetaStore.setState({ ascensionUnlocked: 0, unlockedUpgrades: {} });
    const res = useGameStore.getState().purchaseUpgrade('wellspring-depths');
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('locked');
    expect(useMetaStore.getState().unlockedUpgrades['wellspring-depths']).toBeUndefined();
    // Renown is untouched by a refused purchase.
    expect(useCharacterStore.getState().character!.renown).toBe(1000);
  });

  it('allows the clear-gated upgrade once ascensionUnlocked meets the gate', () => {
    useCharacterStore.setState({
      character: { ...useCharacterStore.getState().character!, renown: 1000 },
    });
    useMetaStore.setState({ ascensionUnlocked: 1, unlockedUpgrades: {} });
    const res = useGameStore.getState().purchaseUpgrade('wellspring-depths');
    expect(res.ok).toBe(true);
    expect(useMetaStore.getState().unlockedUpgrades['wellspring-depths']).toBe(1);
  });

  it('keeps the Ascension-3 tier sealed at Ascension 1', () => {
    useCharacterStore.setState({
      character: { ...useCharacterStore.getState().character!, renown: 1000 },
    });
    useMetaStore.setState({ ascensionUnlocked: 1, unlockedUpgrades: {} });
    const res = useGameStore.getState().purchaseUpgrade('crown-of-the-returned');
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('locked');
  });
});

describe('Druid Grove unlock threshold', () => {
  beforeEach(() => resetStores());

  it('GROVE_UNLOCK_THRESHOLD is 30', () => {
    expect(GROVE_UNLOCK_THRESHOLD).toBe(30);
  });

  it('does not unlock at 29 renown after a death', () => {
    useCharacterStore.setState({
      character: { ...useCharacterStore.getState().character!, renown: 26 },
    });
    useDelveStore.setState({
      delve: { ...useDelveStore.getState().delve!, phase: 'failed' },
    });
    useMetaStore.setState({ druidGroveUnlocked: false });
    useGameStore.getState().finishDelve();
    expect(useCharacterStore.getState().character!.renown).toBe(29);
    expect(useMetaStore.getState().druidGroveUnlocked).toBe(false);
  });

  it('unlocks at exactly 30 renown after a death', () => {
    useCharacterStore.setState({
      character: { ...useCharacterStore.getState().character!, renown: 27 },
    });
    useDelveStore.setState({
      delve: { ...useDelveStore.getState().delve!, phase: 'failed' },
    });
    useMetaStore.setState({ druidGroveUnlocked: false });
    useGameStore.getState().finishDelve();
    expect(useCharacterStore.getState().character!.renown).toBe(30);
    expect(useMetaStore.getState().druidGroveUnlocked).toBe(true);
  });
});

describe('facade — useGameStore mirrors focused stores', () => {
  beforeEach(() => resetStores());

  it('character changes in useCharacterStore reflect in useGameStore', () => {
    const ch = makeFighter({ renown: 999 });
    useCharacterStore.setState({ character: ch });
    expect(useGameStore.getState().character?.renown).toBe(999);
  });

  it('meta changes reflect in useGameStore', () => {
    useMetaStore.setState({ deathCount: 7, druidGroveUnlocked: true });
    const s = useGameStore.getState();
    expect(s.deathCount).toBe(7);
    expect(s.druidGroveUnlocked).toBe(true);
  });

  it('screen changes reflect in useGameStore', () => {
    useScreenStore.getState().goToHub();
    expect(useGameStore.getState().screen).toBe('hub');
  });

  it('combat changes reflect in useGameStore', () => {
    expect(useGameStore.getState().combat).toBeNull();
    useCombatStore.setState({ combat: { rounds: [], log: [] } as never });
    expect(useGameStore.getState().combat).not.toBeNull();
  });

  it('facade actions delegate to focused stores', () => {
    useGameStore.getState().discoverMonster('goblin');
    expect(useMetaStore.getState().discoveredMonsters).toContain('goblin');
    expect(useGameStore.getState().discoveredMonsters).toContain('goblin');
  });
});

describe('selectCharacter — hub character swap keeps the soul', () => {
  beforeEach(() => resetStores());

  it('rebuilds the vessel from the chosen class preset and routes to the hub', () => {
    useCharacterStore.setState({ character: makeFighter() });
    useGameStore.getState().selectCharacter('wizard');

    const after = useCharacterStore.getState().character!;
    expect(after.classId).toBe('wizard');
    expect(after.name).toBe(getClass('wizard').preset!.characterName);
    expect(after.level).toBe(1);
    expect(after.xp).toBe(0);
    expect(useScreenStore.getState().screen).toBe('hub');
  });

  it('preserves renown, Grove HP, and the gifts on offer across the swap', () => {
    useCharacterStore.setState({
      character: makeFighter({
        renown: 240,
        giftOffer: ['glassbone', 'stonehide', 'featherlight'],
        permanentBonuses: { hp: 10 },
      }),
    });

    useGameStore.getState().selectCharacter('wizard');

    const after = useCharacterStore.getState().character!;
    expect(after.renown).toBe(240);
    expect(after.giftOffer).toEqual(['glassbone', 'stonehide', 'featherlight']);
    expect(after.permanentBonuses?.hp).toBe(10);
    // HP reads the fresh L1 ceiling plus the carried Grove bonus.
    expect(after.hp.max).toBe(expectedBaseHpMax(after) + 10);
    expect(after.hp.current).toBe(after.hp.max);
  });

  it('does not touch the metaStore Grove ledger', () => {
    useCharacterStore.setState({ character: makeFighter({ renown: 100 }) });
    useMetaStore.setState({ unlockedUpgrades: { 'mantle-of-the-wakened': 2 } });

    useGameStore.getState().selectCharacter('rogue');

    expect(useMetaStore.getState().unlockedUpgrades).toEqual({
      'mantle-of-the-wakened': 2,
    });
  });
});

describe('startDelve — fresh descent resets run-scoped state', () => {
  beforeEach(() => resetStores());

  it('resets level, xp, blessings, gift and conditions on descent', () => {
    const dirty = makeFighter({
      level: 5,
      xp: 999,
      blessings: ['blessing-a'],
      gift: 'glassbone',
      conditions: [{ kind: 'poisoned', roundsRemaining: 2 } as never],
    });
    useCharacterStore.setState({ character: dirty });

    useGameStore.getState().startDelve(createGodwakeDelve(1));

    const after = useCharacterStore.getState().character!;
    expect(after.level).toBe(1);
    expect(after.xp).toBe(0);
    expect(after.blessings).toEqual([]);
    expect(after.gift).toBeUndefined();
    expect(after.giftOffer).toHaveLength(3);
    expect(after.conditions).toEqual([]);
  });

  it('reseeds gold from permanent startingGold, not the prior run purse', () => {
    const rich = makeFighter({
      goldInPocket: 500,
      permanentBonuses: { startingGold: 25 },
    });
    useCharacterStore.setState({ character: rich });

    useGameStore.getState().startDelve(createGodwakeDelve(1));

    expect(useCharacterStore.getState().character!.goldInPocket).toBe(25);
  });
});

describe('New Game+ run-launcher flow', () => {
  beforeEach(() => {
    resetStores();
    // A completed soul sitting at the title — a veteran by now, so a descent
    // crosses no onboarding (delve-count) unlock threshold and isn't parked at
    // the hub to show an unlock card before the run starts.
    useCharacterStore.setState({ character: makeFighter({ renown: 80 }) });
    useDelveStore.setState({ delve: null });
    useMetaStore.setState({
      gameCompleted: true,
      ascensionUnlocked: 3,
      selectedAscension: 0,
      delveCount: 30,
    });
    useScreenStore.setState({ screen: 'title', newGamePlusFlow: false });
  });

  it('goToAscensionSelect opens the launcher before character select', () => {
    useGameStore.getState().goToAscensionSelect();
    expect(useScreenStore.getState().screen).toBe('ascension-select');
    expect(useGameStore.getState().newGamePlusFlow).toBe(true);
  });

  it('confirmAscensionSelection stores the level and advances to character select, keeping the flow', () => {
    useGameStore.getState().goToAscensionSelect();
    useGameStore.getState().confirmAscensionSelection(2);
    expect(useMetaStore.getState().selectedAscension).toBe(2);
    expect(useScreenStore.getState().screen).toBe('character-creation');
    expect(useGameStore.getState().newGamePlusFlow).toBe(true);
  });

  it('the selectable level is clamped to the unlock ladder', () => {
    useMetaStore.getState().setSelectedAscension(99);
    expect(useMetaStore.getState().selectedAscension).toBe(3); // ascensionUnlocked
    useMetaStore.getState().setSelectedAscension(-1);
    expect(useMetaStore.getState().selectedAscension).toBe(0);
  });

  it('selectCharacterAndDescend descends straight into a run at the chosen ascension', async () => {
    useGameStore.getState().goToAscensionSelect();
    useGameStore.getState().confirmAscensionSelection(2);
    await useGameStore.getState().selectCharacterAndDescend('fighter');

    expect(useScreenStore.getState().screen).toBe('delve');
    expect(useGameStore.getState().newGamePlusFlow).toBe(false);
    const delve = useDelveStore.getState().delve;
    expect(delve).not.toBeNull();
    expect(delve!.ascensionLevel).toBe(2);
    // Carries the soul's renown across the launcher.
    expect(useCharacterStore.getState().character!.renown).toBe(80);
  });

  it('a pre-first-clear soul has no New Game+: gameCompleted false, ascension 0', () => {
    useMetaStore.setState({ gameCompleted: false, ascensionUnlocked: 0, selectedAscension: 0 });
    expect(useGameStore.getState().gameCompleted).toBe(false);
    // The ladder offers nothing above the base chain.
    useMetaStore.getState().setSelectedAscension(2);
    expect(useMetaStore.getState().selectedAscension).toBe(0);
  });

  it('a fresh base New Game keeps the clear-unlock flags but resets the soul + ascension', () => {
    useMetaStore.setState({ gameCompleted: true, ascensionUnlocked: 3, selectedAscension: 2 });
    useGameStore.getState().startNewGame('ng-seed');

    expect(useMetaStore.getState().gameCompleted).toBe(true);
    expect(useMetaStore.getState().ascensionUnlocked).toBe(3);
    expect(useMetaStore.getState().selectedAscension).toBe(0);
    expect(useCharacterStore.getState().character).toBeNull();
    expect(useScreenStore.getState().screen).toBe('character-creation');
    expect(useGameStore.getState().newGamePlusFlow).toBe(false);
  });
});

describe('Continue from a quit-to-title save (owner-hit 2026-06-12)', () => {
  it('loads a titled save with a living soul straight to the hub', async () => {
    const { useGameStore, SAVE_SLOT_KEY_PREFIX } = await import('./gameStore');
    const { useScreenStore } = await import('./screenStore');
    const { buildPlayerCharacter, presetCreationInput } = await import(
      '../engine/character/defaultCharacter'
    );
    const raw = localStorage.getItem(SAVE_SLOT_KEY_PREFIX + '0');
    const wrapper = raw ? JSON.parse(raw) : { state: {}, version: 21 };
    wrapper.state = {
      ...wrapper.state,
      screen: 'title',
      character: buildPlayerCharacter(presetCreationInput('fighter')),
      delve: null,
      combat: null,
    };
    localStorage.setItem(SAVE_SLOT_KEY_PREFIX + '0', JSON.stringify(wrapper));
    const res = useGameStore.getState().loadFromSlot(0);
    expect(res.ok).toBe(true);
    expect(useScreenStore.getState().screen).toBe('hub');
  });
});
