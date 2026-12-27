/**
 * Achievements — the player's permanent record of what they have done in the
 * dark. Each is a stable, named milestone with English copy inline (the source
 * of truth) and a Spanish overlay in `i18n/locales/es/achievements.json`, keyed
 * by id. The four categories shape the Achievements screen's grouping.
 *
 * Steam-shaped on purpose: Godwake is a web build today, so nothing here calls
 * the Steam API — but the ids are stable and named, the difficulty spread is
 * real, and `hidden` flags mirror Steam's spoiler-hidden achievements, so a
 * future desktop/Steamworks wrapper can map each id 1:1 to a Steam achievement.
 * Never rename or reuse an id once shipped — it is the save key AND the Steam
 * key. Add new ones at the end of their category.
 *
 * `criteria` is a PURE predicate over an {@link AchievementContext} snapshot of
 * account-level progress (gathered from metaStore in
 * engine/achievements/check.ts). Keep it pure + cheap: it runs over every
 * not-yet-unlocked achievement at each evaluation moment.
 */
import { listClasses } from './classes';
import { listMonsters } from './monsters';
import { LEGENDARY_ORDER } from './legendaries';
import { GEAR_SETS } from './sets';
import { LORE_BEATS } from './loreBeats';

export type AchievementCategory =
  | 'progression'
  | 'challenge'
  | 'quirky'
  | 'completionist';

export interface Achievement {
  /** Stable id. The save key AND the future Steam key — never rename or reuse. */
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  /**
   * Spoiler-hidden until earned. The screen masks the name + description behind
   * "???" until it is unlocked (the toast on unlock reveals it). Steam maps this
   * to its hidden-achievement flag.
   */
  hidden?: boolean;
  /** Pure predicate: is this achievement satisfied by the given snapshot? */
  criteria: (ctx: AchievementContext) => boolean;
}

/**
 * The snapshot every criteria reads. A flat bundle of account-level progress
 * (survives reincarnation, resets only on save-delete) plus the lightweight
 * counters metaStore keeps for the trickier criteria. Built in
 * engine/achievements/check.ts from the live stores.
 */
export interface AchievementContext {
  chaptersCleared: number;
  deathCount: number;
  delveCount: number;
  hasReincarnated: boolean;
  ascensionUnlocked: number;
  throneCompleted: boolean;
  ownedLegendaries: readonly string[];
  /** SET ids the soul has UNLOCKED (find any piece → whole set unlocks). */
  unlockedSets: readonly string[];
  discoveredMonsters: readonly string[];
  seenDialogueBeats: readonly string[];
  monsterKilledBy: Readonly<Record<string, number>>;
  /** Deepest chapter ever cleared with each class id (high-water per class). */
  classDeepestChapter: Readonly<Record<string, number>>;
  /** Class ids the soul has ever descended as. */
  classesPlayed: readonly string[];
  /** Highest ascension at which any run beat its final boss. -1 if never. */
  highestClearAscension: number;
  /** Highest ascension at which the FULL chain (Maevra) fell. -1 if never. */
  highestThroneAscension: number;
  /** Battles won with exactly 1 HP remaining (cumulative). */
  lowHpWins: number;
  /** Elites felled in open battle (cumulative). */
  eliteFightWins: number;
  /** Times the elite's toll was paid to slip past (cumulative). */
  eliteGoldTaken: number;
  /** Campfire "Tempt the Dark" gambles won (cumulative). */
  darkGambleWins: number;
}

// Read off the class registry, because the schema's enum also lists a cleric that doesn't exist.
const PLAYABLE_CLASS_IDS: readonly string[] = listClasses().map((c) => c.id);
const CASTER_CLASS_IDS: readonly string[] = ['wizard', 'druid', 'bard'];
const MARTIAL_CLASS_IDS: readonly string[] = PLAYABLE_CLASS_IDS.filter(
  (id) => !CASTER_CLASS_IDS.includes(id),
);

/** Velnaris is the Chapter-11 boss; the base chain is 11 chapters long. */
const IRENICUS_CHAPTER = 11;
/** The Throne of the Slain God chapters open at Chapter 12. */
const THRONE_CHAPTER = 12;
/** Slain-by flavour keys off the common goblin's bestiary def. */
const GOBLIN_DEF_ID = 'goblin';

function clearedWith(ctx: AchievementContext, classId: string, min = 1): boolean {
  return (ctx.classDeepestChapter[classId] ?? 0) >= min;
}

function ownsAll(owned: readonly string[], full: readonly string[]): boolean {
  return full.every((id) => owned.includes(id));
}

/**
 * The platinum capstone's id. Its criteria is special-cased in
 * {@link evaluateAchievements} (it depends on every OTHER achievement being
 * unlocked, which a per-snapshot predicate can't see), so its inline `criteria`
 * is a placeholder that never fires on its own.
 */
export const PLATINUM_ID = 'godwake-eternal';

export const ACHIEVEMENTS: Achievement[] = [
  // ── Progression — the spine of a playthrough ──────────────────────────────
  {
    id: 'the-wheel-turns',
    name: 'The Wheel Turns',
    description: 'Wake up in a new body for the first time.',
    category: 'progression',
    criteria: (c) => c.hasReincarnated || c.deathCount >= 1,
  },
  {
    id: 'first-door',
    name: 'The First Door',
    description: 'Clear Chapter 1.',
    category: 'progression',
    criteria: (c) => c.chaptersCleared >= 1,
  },
  {
    id: 'deeper-in',
    name: 'Deeper In',
    description: 'Clear Chapter 3.',
    category: 'progression',
    criteria: (c) => c.chaptersCleared >= 3,
  },
  {
    id: 'the-long-road',
    name: 'The Long Road',
    description: 'Clear Chapter 5.',
    category: 'progression',
    criteria: (c) => c.chaptersCleared >= 5,
  },
  {
    id: 'into-the-deep-dark',
    name: 'Into the Deep Dark',
    description: 'Clear Chapter 8.',
    category: 'progression',
    criteria: (c) => c.chaptersCleared >= 8,
  },
  {
    id: 'the-mage-unmade',
    name: 'Somebody Make a Note',
    description: 'Kill Velnaris at the end of Chapter 11.',
    category: 'progression',
    criteria: (c) => c.chaptersCleared >= IRENICUS_CHAPTER,
  },
  {
    id: 'beyond-the-cells',
    name: 'Beyond the Cells',
    description: 'Go on past Velnaris and clear Chapter 12.',
    category: 'progression',
    criteria: (c) => c.chaptersCleared >= THRONE_CHAPTER,
  },
  {
    id: 'godwake',
    name: 'Godwake',
    description: 'Kill Maevra at the Throne, at the end of Chapter 14.',
    category: 'progression',
    criteria: (c) => c.throneCompleted,
  },
  {
    id: 'a-second-skin',
    name: 'A Second Skin',
    description: 'Start runs with 2 different classes.',
    category: 'progression',
    criteria: (c) => c.classesPlayed.length >= 2,
  },
  {
    id: 'relic-bound',
    name: 'Relic-Bound',
    description: 'Get your first legendary relic.',
    category: 'progression',
    criteria: (c) => c.ownedLegendaries.length >= 1,
  },
  {
    id: 'a-matched-thread',
    name: 'A Matched Thread',
    description: 'Find a set piece, which unlocks its whole set.',
    category: 'progression',
    criteria: (c) => c.unlockedSets.length >= 1,
  },
  {
    id: 'into-deeper-dark',
    name: 'Into Deeper Dark',
    description: 'Win a run, which opens Ascension 1.',
    category: 'progression',
    criteria: (c) => c.ascensionUnlocked >= 1,
  },
  {
    id: 'bard-debut',
    name: 'Song in the Dark',
    description: 'Clear Chapter 1 as a Bard.',
    category: 'progression',
    criteria: (c) => clearedWith(c, 'bard', 1),
  },

  // ── Challenge — skill and the Ascension ladder ────────────────────────────
  {
    id: 'ascendant-i',
    name: 'Ascendant I',
    description: 'Win a run at Ascension 1 or higher.',
    category: 'challenge',
    criteria: (c) => c.highestClearAscension >= 1,
  },
  {
    id: 'ascendant-ii',
    name: 'Ascendant II',
    description: 'Win a run at Ascension 2 or higher.',
    category: 'challenge',
    criteria: (c) => c.highestClearAscension >= 2,
  },
  {
    id: 'ascendant-iii',
    name: 'Ascendant III',
    description: 'Win a run at Ascension 3 or higher.',
    category: 'challenge',
    criteria: (c) => c.highestClearAscension >= 3,
  },
  {
    id: 'ascendant-iv',
    name: 'Ascendant IV',
    description: 'Win a run at Ascension 4 or higher.',
    category: 'challenge',
    criteria: (c) => c.highestClearAscension >= 4,
  },
  {
    id: 'ascendant-v',
    name: 'Ascendant V',
    description: 'Win a run at Ascension 5 or higher.',
    category: 'challenge',
    criteria: (c) => c.highestClearAscension >= 5,
  },
  {
    id: 'ascendant-vi',
    name: 'Ascendant VI',
    description: 'Win a run at Ascension 6.',
    category: 'challenge',
    criteria: (c) => c.highestClearAscension >= 6,
  },
  {
    id: 'throne-of-the-deepest-dark',
    name: 'The Hardest Chair',
    description: 'Kill Maevra at Ascension 6.',
    category: 'challenge',
    criteria: (c) => c.highestThroneAscension >= 6,
  },
  {
    id: 'a-single-heartbeat',
    name: 'A Single Heartbeat',
    description: 'Win a fight with exactly 1 HP left.',
    category: 'challenge',
    criteria: (c) => c.lowHpWins >= 1,
  },
  {
    id: 'edge-walker',
    name: 'Edge-Walker',
    description: 'Win 3 fights with exactly 1 HP left.',
    category: 'challenge',
    criteria: (c) => c.lowHpWins >= 3,
  },
  {
    id: 'sword-and-spell',
    name: 'Sword and Spell',
    description: 'Clear Chapter 1 with a Wizard, Druid or Bard, and also with any other class.',
    category: 'challenge',
    criteria: (c) =>
      CASTER_CLASS_IDS.some((id) => clearedWith(c, id)) &&
      MARTIAL_CLASS_IDS.some((id) => clearedWith(c, id)),
  },
  {
    id: 'toll-refused',
    name: 'Toll Refused',
    description: 'Beat an elite in a fight.',
    category: 'challenge',
    criteria: (c) => c.eliteFightWins >= 1,
  },
  {
    id: 'elite-hunter',
    name: 'Elite-Hunter',
    description: 'Beat 10 elites in a fight.',
    category: 'challenge',
    criteria: (c) => c.eliteFightWins >= 10,
  },
  {
    id: 'bard-last-verse',
    name: 'The Last Verse',
    description: 'Kill Velnaris as a Bard.',
    category: 'challenge',
    criteria: (c) => clearedWith(c, 'bard', IRENICUS_CHAPTER),
  },
  {
    id: 'bard-the-show-goes-on',
    name: 'The Show Goes On',
    description: 'Clear Chapter 12 as a Bard.',
    category: 'challenge',
    criteria: (c) => clearedWith(c, 'bard', THRONE_CHAPTER),
  },

  // ── Quirky / hidden — masked until earned ─────────────────────────────────
  {
    id: 'the-dark-answered',
    name: 'The Dark Answered',
    description: 'Throw the bones at a camp and win.',
    category: 'quirky',
    hidden: true,
    criteria: (c) => c.darkGambleWins >= 1,
  },
  {
    id: 'fortunes-fool',
    name: "Fortune's Fool",
    description: 'Throw the bones at a camp and win, 5 times.',
    category: 'quirky',
    hidden: true,
    criteria: (c) => c.darkGambleWins >= 5,
  },
  {
    id: 'the-cowards-tithe',
    name: 'Grab and Run',
    description: "Take an elite's gold and run, 10 times.",
    category: 'quirky',
    hidden: true,
    criteria: (c) => c.eliteGoldTaken >= 10,
  },
  {
    id: 'inglorious-end',
    name: 'Inglorious End',
    description: 'Get killed by a goblin.',
    category: 'quirky',
    hidden: true,
    criteria: (c) => (c.monsterKilledBy[GOBLIN_DEF_ID] ?? 0) >= 1,
  },
  {
    id: 'matched',
    name: 'Matched',
    description: 'Unlock 3 sets.',
    category: 'quirky',
    hidden: true,
    criteria: (c) => c.unlockedSets.length >= 3,
  },
  {
    id: 'the-wheel-grinds-on',
    name: 'The Wheel Grinds On',
    description: 'Die 25 times.',
    category: 'quirky',
    hidden: true,
    criteria: (c) => c.deathCount >= 25,
  },
  {
    id: 'many-masks',
    name: 'Many Masks',
    description: 'Start runs with 4 different classes.',
    category: 'quirky',
    hidden: true,
    criteria: (c) => c.classesPlayed.length >= 4,
  },
  {
    id: 'tireless',
    name: 'Tireless',
    description: 'Start 50 runs.',
    category: 'quirky',
    hidden: true,
    criteria: (c) => c.delveCount >= 50,
  },

  // ── Completionist — the long grind to a full ledger ───────────────────────
  {
    id: 'the-whole-bestiary',
    name: 'The Whole Bestiary',
    description: 'Meet every creature in the bestiary.',
    category: 'completionist',
    criteria: (c) => ownsAll(c.discoveredMonsters, listMonsters().map((m) => m.id)),
  },
  {
    id: 'every-relic',
    name: 'Every Relic',
    description: 'Own every legendary relic.',
    category: 'completionist',
    criteria: (c) => ownsAll(c.ownedLegendaries, LEGENDARY_ORDER),
  },
  {
    id: 'every-set',
    name: 'Every Set',
    description: 'Unlock every set.',
    category: 'completionist',
    criteria: (c) => ownsAll(c.unlockedSets, GEAR_SETS.map((s) => s.id)),
  },
  {
    id: 'every-soul',
    name: 'Every Class',
    description: 'Clear Chapter 1 with every class.',
    category: 'completionist',
    criteria: (c) => PLAYABLE_CLASS_IDS.every((id) => clearedWith(c, id)),
  },
  {
    id: 'eight-masters',
    name: 'Every Kind of Killer',
    description: 'Kill Velnaris with every class.',
    category: 'completionist',
    criteria: (c) => PLAYABLE_CLASS_IDS.every((id) => clearedWith(c, id, IRENICUS_CHAPTER)),
  },
  {
    id: 'the-whole-truth',
    name: 'The Whole Truth',
    description: 'Hear every part of the story. The last one comes after Maevra is dead.',
    category: 'completionist',
    criteria: (c) => ownsAll(c.seenDialogueBeats, LORE_BEATS.map((b) => b.id)),
  },
  {
    id: 'the-deepest-dark',
    name: 'The Deepest Dark',
    description: 'Open Ascension 6 by winning a run at Ascension 5.',
    category: 'completionist',
    criteria: (c) => c.ascensionUnlocked >= 6,
  },
  {
    id: PLATINUM_ID,
    name: 'Godwake Eternal',
    description: 'Earn every other deed.',
    category: 'completionist',
    // Special-cased in evaluateAchievements (depends on all others); never fires
    // from this placeholder on its own.
    criteria: () => false,
  },
];

const ACHIEVEMENTS_BY_ID: Record<string, Achievement> = ACHIEVEMENTS.reduce(
  (acc, a) => {
    acc[a.id] = a;
    return acc;
  },
  {} as Record<string, Achievement>,
);

export function listAchievements(): Achievement[] {
  return ACHIEVEMENTS;
}

export function getAchievement(id: string): Achievement | undefined {
  return ACHIEVEMENTS_BY_ID[id];
}

/** Every achievement except the platinum capstone — what the platinum requires. */
const NON_PLATINUM_IDS: readonly string[] = ACHIEVEMENTS.filter(
  (a) => a.id !== PLATINUM_ID,
).map((a) => a.id);

/**
 * Pure evaluation: given a progress snapshot and the ids already unlocked,
 * return the ids NEWLY satisfied (never already-unlocked ones). The platinum
 * capstone is handled separately — it unlocks once every other achievement is
 * (already or newly) unlocked, so a single pass over the full set fixes it
 * without a second evaluation round.
 */
export function evaluateAchievements(
  ctx: AchievementContext,
  alreadyUnlocked: readonly string[],
): string[] {
  const have = new Set(alreadyUnlocked);
  const newly: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (a.id === PLATINUM_ID || have.has(a.id)) continue;
    if (a.criteria(ctx)) newly.push(a.id);
  }
  if (!have.has(PLATINUM_ID)) {
    const unlockedNonPlatinum = NON_PLATINUM_IDS.every(
      (id) => have.has(id) || newly.includes(id),
    );
    if (unlockedNonPlatinum) newly.push(PLATINUM_ID);
  }
  return newly;
}
