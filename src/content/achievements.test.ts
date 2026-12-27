import { describe, it, expect } from 'vitest';
import {
  ACHIEVEMENTS,
  evaluateAchievements,
  getAchievement,
  PLATINUM_ID,
  type AchievementContext,
} from './achievements';
import { listMonsters } from './monsters';
import { LEGENDARY_ORDER } from './legendaries';
import { GEAR_SETS } from './sets';
import { LORE_BEATS } from './loreBeats';
import { listClasses } from './classes';
import { createGodwakeDelve } from '../engine/delve';
import esDeeds from '../i18n/locales/es/achievements.json';

function zeroCtx(): AchievementContext {
  return {
    chaptersCleared: 0,
    deathCount: 0,
    delveCount: 0,
    hasReincarnated: false,
    ascensionUnlocked: 0,
    throneCompleted: false,
    ownedLegendaries: [],
    unlockedSets: [],
    discoveredMonsters: [],
    seenDialogueBeats: [],
    monsterKilledBy: {},
    classDeepestChapter: {},
    classesPlayed: [],
    highestClearAscension: -1,
    highestThroneAscension: -1,
    lowHpWins: 0,
    eliteFightWins: 0,
    eliteGoldTaken: 0,
    darkGambleWins: 0,
  };
}

/** A snapshot that satisfies every non-platinum criterion (the 100% ledger). */
function maxedCtx(): AchievementContext {
  const allClasses = listClasses().map((c) => c.id);
  return {
    chaptersCleared: 14,
    deathCount: 25,
    delveCount: 50,
    hasReincarnated: true,
    ascensionUnlocked: 6,
    throneCompleted: true,
    ownedLegendaries: [...LEGENDARY_ORDER],
    unlockedSets: GEAR_SETS.map((s) => s.id),
    discoveredMonsters: listMonsters().map((m) => m.id),
    seenDialogueBeats: LORE_BEATS.map((b) => b.id),
    monsterKilledBy: { goblin: 1 },
    classDeepestChapter: Object.fromEntries(allClasses.map((id) => [id, 14])),
    classesPlayed: allClasses,
    highestClearAscension: 6,
    highestThroneAscension: 6,
    lowHpWins: 3,
    eliteFightWins: 10,
    eliteGoldTaken: 10,
    darkGambleWins: 5,
  };
}

describe('achievements — definitions', () => {
  it('has at least 40 achievements', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(40);
  });

  it('has unique, non-empty ids', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id.length > 0)).toBe(true);
  });

  it('every achievement has a name, description, category, and a function criteria', () => {
    for (const a of ACHIEVEMENTS) {
      expect(a.name.length, a.id).toBeGreaterThan(0);
      expect(a.description.length, a.id).toBeGreaterThan(0);
      expect(['progression', 'challenge', 'quirky', 'completionist']).toContain(a.category);
      expect(typeof a.criteria, a.id).toBe('function');
    }
  });

  it('covers all four categories', () => {
    const cats = new Set(ACHIEVEMENTS.map((a) => a.category));
    expect(cats).toEqual(new Set(['progression', 'challenge', 'quirky', 'completionist']));
  });

  it('hidden flag rides exactly the quirky bucket', () => {
    for (const a of ACHIEVEMENTS) {
      if (a.category === 'quirky') expect(a.hidden, a.id).toBe(true);
      else expect(a.hidden ?? false, a.id).toBe(false);
    }
  });

  it('has a resolvable platinum capstone in the completionist bucket', () => {
    const platinum = getAchievement(PLATINUM_ID);
    expect(platinum).toBeDefined();
    expect(platinum?.category).toBe('completionist');
  });
});

describe('evaluateAchievements', () => {
  it('unlocks nothing on a fresh, empty snapshot', () => {
    expect(evaluateAchievements(zeroCtx(), [])).toEqual([]);
  });

  it('unlocks the first-door milestone once a chapter falls', () => {
    const ctx = { ...zeroCtx(), chaptersCleared: 1 };
    expect(evaluateAchievements(ctx, [])).toContain('first-door');
  });

  it('never re-returns an already-unlocked id', () => {
    const ctx = { ...zeroCtx(), chaptersCleared: 1 };
    const first = evaluateAchievements(ctx, []);
    expect(first).toContain('first-door');
    expect(evaluateAchievements(ctx, first)).not.toContain('first-door');
  });

  it('keys the low-HP achievements off the win counter', () => {
    expect(evaluateAchievements({ ...zeroCtx(), lowHpWins: 1 }, [])).toContain('a-single-heartbeat');
    expect(evaluateAchievements({ ...zeroCtx(), lowHpWins: 1 }, [])).not.toContain('edge-walker');
    expect(evaluateAchievements({ ...zeroCtx(), lowHpWins: 3 }, [])).toContain('edge-walker');
  });

  it('requires both a caster and a martial clear for sword-and-spell', () => {
    const casterOnly = { ...zeroCtx(), classDeepestChapter: { wizard: 1 } };
    expect(evaluateAchievements(casterOnly, [])).not.toContain('sword-and-spell');
    const both = { ...zeroCtx(), classDeepestChapter: { wizard: 1, fighter: 1 } };
    expect(evaluateAchievements(both, [])).toContain('sword-and-spell');
  });

  it('a full ledger unlocks every achievement including the platinum', () => {
    const newly = evaluateAchievements(maxedCtx(), []);
    expect(newly.length).toBe(ACHIEVEMENTS.length);
    expect(newly).toContain(PLATINUM_ID);
  });

  it('withholds the platinum while any other achievement is unattainable', () => {
    // A ledger complete in every way except one milestone (Maevra never felled),
    // so 'godwake' can never satisfy from this snapshot and the platinum stays shut.
    const ctx = { ...maxedCtx(), throneCompleted: false };
    const newly = evaluateAchievements(ctx, []);
    expect(newly).not.toContain('godwake');
    expect(newly).not.toContain(PLATINUM_ID);
  });

  it('grants the platinum the instant the last non-platinum is unlocked', () => {
    const allButPlatinum = ACHIEVEMENTS.map((a) => a.id).filter((id) => id !== PLATINUM_ID);
    expect(evaluateAchievements(maxedCtx(), allButPlatinum)).toEqual([PLATINUM_ID]);
  });
});

describe('deed descriptions match what the code checks', () => {
  const classes = listClasses().map((c) => c.id);
  /** Progress of size `n` towards each deed whose description names a number. */
  const counted: Record<string, (n: number) => Partial<AchievementContext>> = {
    ...Object.fromEntries(
      ['first-door', 'deeper-in', 'the-long-road', 'into-the-deep-dark', 'the-mage-unmade', 'beyond-the-cells'].map((id) => [
        id,
        (n: number) => ({ chaptersCleared: n }),
      ]),
    ),
    ...Object.fromEntries(
      ['bard-debut', 'bard-the-show-goes-on'].map((id) => [id, (n: number) => ({ classDeepestChapter: { bard: n } })]),
    ),
    ...Object.fromEntries(
      ['i', 'ii', 'iii', 'iv', 'v', 'vi'].map((r) => [`ascendant-${r}`, (n: number) => ({ highestClearAscension: n })]),
    ),
    'throne-of-the-deepest-dark': (n) => ({ highestThroneAscension: n }),
    'into-deeper-dark': (n) => ({ ascensionUnlocked: n }),
    'the-deepest-dark': (n) => ({ ascensionUnlocked: n }),
    'a-second-skin': (n) => ({ classesPlayed: classes.slice(0, n) }),
    'many-masks': (n) => ({ classesPlayed: classes.slice(0, n) }),
    'edge-walker': (n) => ({ lowHpWins: n }),
    'elite-hunter': (n) => ({ eliteFightWins: n }),
    'fortunes-fool': (n) => ({ darkGambleWins: n }),
    'the-cowards-tithe': (n) => ({ eliteGoldTaken: n }),
    matched: (n) => ({ unlockedSets: GEAR_SETS.slice(0, n).map((s) => s.id) }),
    'the-wheel-grinds-on': (n) => ({ deathCount: n }),
    tireless: (n) => ({ delveCount: n }),
    'every-soul': (n) => ({ classDeepestChapter: Object.fromEntries(classes.map((c) => [c, n])) }),
  };

  it.each(Object.entries(counted))('%s', (id, progress) => {
    const { description, criteria } = getAchievement(id)!;
    const es = (esDeeds as Record<string, { description: string }>)[id].description;
    const target = Number(description.match(/\d+/)![0]);
    expect(Number(es.match(/\d+/)![0])).toBe(target);
    expect(criteria({ ...zeroCtx(), ...progress(target) })).toBe(true);
    expect(criteria({ ...zeroCtx(), ...progress(target - 1) })).toBe(false);
  });
});

describe('the bestiary deed can be earned', () => {
  it('every creature turns up somewhere: in a room, in an ambush or called in by another', () => {
    const missing = new Set(listMonsters().map((m) => m.id));
    for (const m of listMonsters()) {
      for (const a of [...m.actions, ...(m.phases ?? []).flatMap((p) => p.addActions ?? [])]) {
        if (a.kind === 'summon') missing.delete(a.summonDefId);
      }
    }
    for (let seed = 1; missing.size > 0 && seed <= 400; seed++) {
      const delve = createGodwakeDelve({ seed, fullChain: true, ascension: (seed % 3) * 3 });
      for (const room of delve.rooms) for (const m of room.monsters ?? []) missing.delete(m.defId);
    }
    expect([...missing]).toEqual([]);
  });
});
