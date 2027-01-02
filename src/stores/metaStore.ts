import { create } from 'zustand';
import type { Character } from '../types/character';
import type { ClassId } from '../schemas/ids';
import { applyPermanentUpgrade, type UnlockedUpgrades } from '../engine/character/upgrades';
import { getUpgrade, groveUpgradeCost } from '../content/upgrades';
import { MAX_ASCENSION } from '../engine/delve/ascension';
import { useCharacterStore } from './characterStore';
import { getActiveRoller } from '../engine/dice';
import { isRelic, RELIC_KINDS, relicKind, type RelicKind, type RelicPower } from '../content/relics';
import { findRelic } from '../engine/items/offers';

/**
 * Why a Grove purchase was refused. A stable CODE, not display text, so the UI
 * can localize the message (the `locked` case resolves to the upgrade's own
 * unlockLabel). `ok: true` carries no reason.
 */
export type UpgradePurchaseError =
  | 'no-character'
  | 'unknown-upgrade'
  | 'locked'
  | 'max-rank'
  | 'insufficient-renown';

/**
 * Long-term progress that survives reincarnation but resets on New Game:
 * codex discoveries, reincarnation counters, Grove purchases, chapter gates.
 *
 * Persisted as part of the facade's slot-0 snapshot.
 */
interface MetaStoreState {
  hasReincarnated: boolean;
  deathCount: number;
  /**
   * Account-level count of delves STARTED (incremented on every descent, see
   * delveStore.startDelve). Survives reincarnation like deathCount. Drives the
   * progressive-unlock ladder (engine/progression/unlocks.ts): features open as
   * this crosses authored thresholds. A brand-new soul starts at 0; migrated
   * veterans are floored to 999 so onboarding never re-gates them.
   */
  delveCount: number;
  /**
   * Cumulative RENOWN ever SPENT on Grove upgrades (account-level, survives
   * reincarnation like delveCount). Incremented by the purchase cost every time
   * renown is deducted in purchaseUpgrade. Drives the RELATIVE class-unlock ladder
   * (engine/progression/unlocks.ts): alternate souls open as this crosses the slot
   * bars (first offering, then 100 / 200 / 300 / 450 / 600). A brand-new soul
   * starts at 0; older saves default to 0 (no back-credit for past spends).
   */
  renownSpent: number;
  /**
   * The starter archetype the soul ORIGINALLY forged (fighter / wizard / ranger),
   * stamped once at first creation and never overwritten — it survives every
   * reincarnation. Anchors the RELATIVE class-unlock ladder
   * (engine/progression/unlocks.ts): the origin is always yours, the other two
   * starters open at delve 3 / 6, the rest at 9 / 12 / 15 / 18. `null` only before
   * the first soul is forged; a New Game clears it back to null for the next soul.
   */
  originClass: ClassId | null;
  discoveredMonsters: string[];
  monsterEncounters: Record<string, number>;
  /** Times the player has defeated each monster def. */
  monsterDefeats: Record<string, number>;
  /** Times each monster def has dealt the killing blow to the player. */
  monsterKilledBy: Record<string, number>;
  /** Per-def map of {abilityName: kills} — which attack a given monster used to finish the player. */
  monsterKillingAbilities: Record<string, Record<string, number>>;
  unlockedUpgrades: UnlockedUpgrades;
  /**
   * Highest number of chapter bosses felled in any single run. The continuous
   * chain is linear, so this doubles as "deepest chapter ever cleared" — the
   * small progression model the meta loop builds on (Ascension, deeper Grove
   * tiers). `chapter1Cleared` is the legacy boolean view of it (>= 1).
   */
  chaptersCleared: number;
  chapter1Cleared: boolean;
  druidGroveUnlocked: boolean;
  /**
   * Highest ascension level the player has unlocked (default 0 = base only).
   * Clearing the chain at this level unlocks the next (Spire-style); a lower
   * level may always be replayed. Gates the hub ascension selector and the
   * deeper Grove tiers. Persisted.
   */
  ascensionUnlocked: number;
  /**
   * NPC ids the player has been introduced to in-game. Drives whether the
   * soul-bond panel shows the real name (e.g. "Velnaris") or the pre-reveal
   * placeholder ("The Voice"). Persists across reincarnation — the reveal is
   * one-time-per-soul.
   */
  knownNpcs: string[];
  /**
   * Dialogue beat IDs the soul has already heard. Prevents one-time beats
   * (e.g. Inara's camp/rest whispers) from replaying on re-entry or in
   * subsequent runs. Soul-level — persists across reincarnations.
   */
  seenDialogueBeats: string[];
  /**
   * Tutorial ids the soul has already been shown. Phase-2 onboarding tutorials
   * mark themselves seen here so a one-time prompt never replays. Soul-level —
   * persists across reincarnation, reset only on New Game.
   */
  seenTutorials: string[];
  /** Relics found or bought. They are for good: only deleting the save takes them away. */
  ownedRelics: RelicPower[];
  /** The ones worn now, one of each kind. `applyRelicLoadout` puts them on the hero. */
  equippedRelics: Partial<Record<RelicKind, RelicPower>>;
  /** Sets worn whole at some point, by id, for the achievements. */
  setsWorn: string[];
  /**
   * Whether the soul has cleared the whole chain (felled Maevra) at least once.
   * Set the first time the final chapter is cleared. Gates the one-time
   * Throne-of-the Slain God ending capstone — later full clears fall straight through to
   * the normal reincarnation flow — and unlocks the title's New Game+ entry (the
   * ascension-select run-launcher). Account-level: survives reincarnation AND a
   * New Game (the mastery is permanent), reset only by deleting the save.
   */
  gameCompleted: boolean;
  /**
   * The ascension level the soul's current run is being played at. Chosen in the
   * New Game+ flow's ascension-select step and reused by every descent of that
   * run (incl. post-death hub re-descents), so the whole replay stays at one
   * difficulty. 0 = base chain. Clamped to `ascensionUnlocked`. Reset to 0 on a
   * fresh base New Game. Persisted.
   */
  selectedAscension: number;
  /**
   * Is the CURRENT campaign a New Game+ run? Set when the soul descends through
   * the post-completion NG+ launcher (selectCharacterAndDescend); cleared by a
   * fresh base New Game. Drives whether each descent — including the post-death
   * hub re-descents — builds the base Cells→Velnaris chain (11 chapters) or the
   * full chain to the Throne (14). Distinct from {@link gameCompleted}, the
   * PERMANENT mastery flag: a veteran can start a base New Game with NG+ still
   * unlocked on the title. Persisted, so the campaign mode survives a hub reload.
   */
  newGamePlusActive: boolean;
  /**
   * Whether the soul has felled Maevra at the Throne (the NG+ capstone) at
   * least once. Gates the one-time Throne ending and, exactly as
   * {@link gameCompleted} does for the base Velnaris ending, doubles as the
   * re-entry breaker the ending screen's finishDelve() relies on. Permanent
   * mastery: survives reincarnation and a New Game, reset only by save deletion.
   */
  throneCompleted: boolean;
  /**
   * Achievement ids the soul has unlocked (content/achievements.ts). Account
   * level — survives reincarnation, reset only on save-delete (mirrors
   * throneCompleted). evaluate/unlock flow lives in engine/achievements/check.ts.
   */
  unlockedAchievements: string[];
  /**
   * Lightweight achievement counters bumped at the event that produces them, for
   * criteria the meta snapshot can't otherwise derive. All account-level: survive
   * reincarnation, reset only on save-delete.
   */
  /** Battles won with exactly 1 HP remaining. */
  lowHpWins: number;
  /** Elites felled in open battle (the fight path, not the toll). */
  eliteFightWins: number;
  /** Times the elite's toll was paid to slip past. */
  eliteGoldTaken: number;
  /** Campfire "Tempt the Dark" gambles won. */
  darkGambleWins: number;
  /** Deepest chapter ever cleared with each class id (high-water per class). */
  classDeepestChapter: Record<string, number>;
  /** Class ids the soul has ever descended as. */
  classesPlayed: ClassId[];
  /** Highest ascension at which any run beat its final boss (-1 = never). */
  highestClearAscension: number;
  /** Highest ascension at which the FULL chain (Maevra) fell (-1 = never). */
  highestThroneAscension: number;

  discoverMonster: (defId: string) => void;
  recordMonsterDefeat: (defId: string) => void;
  recordPlayerKilledBy: (defId: string, abilityName?: string) => void;
  purchaseUpgrade: (upgradeId: string) => { ok: boolean; reason?: UpgradePurchaseError };
  setHasReincarnated: (v: boolean) => void;
  incrementDeathCount: () => void;
  /** Bump the account-level delve counter by one (called on every descent). */
  incrementDelveCount: () => void;
  /**
   * Stamp the soul's origin starter on first creation. Write-once: a no-op once
   * set, so reincarnation never re-anchors the relative unlock ladder. Cleared
   * to null only by resetMeta (a New Game forges a fresh soul).
   */
  setOriginClass: (classId: ClassId) => void;
  /**
   * Record that `count` chapters were cleared in a run. Raises the all-time
   * high water mark and keeps the legacy `chapter1Cleared` flag in sync.
   */
  recordChapterCleared: (count: number) => void;
  setChapter1Cleared: (v: boolean) => void;
  setDruidGroveUnlocked: (v: boolean) => void;
  /**
   * Clear-the-chain payoff: if the run was played at the current highest
   * unlocked level, open the next rung (capped at MAX_ASCENSION). Replaying a
   * lower level unlocks nothing new.
   */
  unlockNextAscension: (clearedAtLevel: number) => void;
  setUnlockedUpgrades: (u: UnlockedUpgrades) => void;
  markNpcKnown: (npcId: string) => void;
  markDialogueBeatSeen: (beatId: string) => void;
  /** Record that a one-time tutorial has been shown to this soul. */
  markTutorialSeen: (tutorialId: string) => void;
  /** Finds a relic the soul doesn't own yet, or null when none is left. */
  findNewRelic: () => { id: RelicPower; worn: boolean } | null;
  /** Keeps a relic for good. It goes on at once when nothing of its kind is worn: `worn` says so. Null if it was already owned. */
  keepRelic: (id: RelicPower) => { id: RelicPower; worn: boolean } | null;
  equipRelic: (id: RelicPower) => void;
  unequipRelic: (kind: RelicKind) => void;
  /** Puts the worn relics on the active hero, leaving out anything that isn't owned. Used on load and when the hero changes. */
  applyRelicLoadout: () => void;
  recordSetWorn: (set: string) => void;
  /**
   * Mark the whole chain cleared (felled Maevra). Set once the Throne-of-the Slain God
   * ending capstone has played; idempotent. Unlocks the title's New Game+ entry.
   */
  markGameCompleted: () => void;
  /** Record the Throne (Maevra / NG+ capstone) felled — gates the Throne ending. */
  markThroneCompleted: () => void;
  /** Mark an achievement unlocked (idempotent). */
  unlockAchievement: (id: string) => void;
  /** Bump the count of battles won at exactly 1 HP. */
  recordLowHpWin: () => void;
  /** Bump the count of elites felled in open battle. */
  recordEliteFightWin: () => void;
  /** Bump the count of elite tolls paid to slip past. */
  recordEliteGoldTaken: () => void;
  /** Bump the count of campfire gambles won. */
  recordDarkGambleWin: () => void;
  /** Record the soul has descended as `classId` (idempotent). */
  recordClassPlayed: (classId: ClassId) => void;
  /** Raise the per-class deepest-chapter high-water mark for `classId`. */
  recordClassChapterClear: (classId: ClassId, chapters: number) => void;
  /** Raise the highest-ascension-cleared (any final boss) high-water mark. */
  recordClearAscension: (level: number) => void;
  /** Raise the highest-ascension full-chain (Maevra) high-water mark. */
  recordThroneAscension: (level: number) => void;
  /** Mark the current campaign a New Game+ run (full chain) or a base run. */
  setNewGamePlusActive: (active: boolean) => void;
  /** Set the run's ascension level, clamped to 0..ascensionUnlocked. */
  setSelectedAscension: (level: number) => void;
  resetMeta: () => void;
}

export const useMetaStore = create<MetaStoreState>()((set, get) => ({
  hasReincarnated: false,
  deathCount: 0,
  delveCount: 0,
  renownSpent: 0,
  originClass: null,
  discoveredMonsters: [],
  monsterEncounters: {},
  monsterDefeats: {},
  monsterKilledBy: {},
  monsterKillingAbilities: {},
  unlockedUpgrades: {},
  chaptersCleared: 0,
  chapter1Cleared: false,
  druidGroveUnlocked: false,
  ascensionUnlocked: 0,
  knownNpcs: [],
  seenDialogueBeats: [],
  seenTutorials: [],
  ownedRelics: [],
  equippedRelics: {},
  setsWorn: [],
  gameCompleted: false,
  selectedAscension: 0,
  newGamePlusActive: false,
  throneCompleted: false,
  unlockedAchievements: [],
  lowHpWins: 0,
  eliteFightWins: 0,
  eliteGoldTaken: 0,
  darkGambleWins: 0,
  classDeepestChapter: {},
  classesPlayed: [],
  highestClearAscension: -1,
  highestThroneAscension: -1,

  discoverMonster: (defId) =>
    set((s) => {
      const already = s.discoveredMonsters.includes(defId);
      const prevCount = s.monsterEncounters[defId] ?? 0;
      return {
        discoveredMonsters: already ? s.discoveredMonsters : [...s.discoveredMonsters, defId],
        monsterEncounters: { ...s.monsterEncounters, [defId]: prevCount + 1 },
      };
    }),

  recordMonsterDefeat: (defId) =>
    set((s) => ({
      monsterDefeats: {
        ...s.monsterDefeats,
        [defId]: (s.monsterDefeats[defId] ?? 0) + 1,
      },
    })),

  recordPlayerKilledBy: (defId, abilityName) =>
    set((s) => {
      const prevForDef = s.monsterKillingAbilities[defId] ?? {};
      const nextForDef = abilityName
        ? { ...prevForDef, [abilityName]: (prevForDef[abilityName] ?? 0) + 1 }
        : prevForDef;
      return {
        monsterKilledBy: {
          ...s.monsterKilledBy,
          [defId]: (s.monsterKilledBy[defId] ?? 0) + 1,
        },
        monsterKillingAbilities: abilityName
          ? { ...s.monsterKillingAbilities, [defId]: nextForDef }
          : s.monsterKillingAbilities,
      };
    }),

  purchaseUpgrade: (upgradeId) => {
    const character = useCharacterStore.getState().character;
    if (!character) return { ok: false, reason: 'no-character' };
    let up;
    try {
      up = getUpgrade(upgradeId);
    } catch {
      return { ok: false, reason: 'unknown-upgrade' };
    }
    const requiredAscension = up.unlock?.ascension ?? 0;
    if (get().ascensionUnlocked < requiredAscension) {
      return { ok: false, reason: 'locked' };
    }
    const currentRank = get().unlockedUpgrades[upgradeId] ?? 0;
    if (currentRank >= up.maxRank) {
      return { ok: false, reason: 'max-rank' };
    }
    const nextRank = currentRank + 1;
    // Price scales with the soul's ascension STANDING — same value the Grove
    // screen displays via groveUpgradeCost(ascensionUnlocked).
    const cost = groveUpgradeCost(up, nextRank, get().ascensionUnlocked);
    if (character.renown < cost) return { ok: false, reason: 'insufficient-renown' };
    let next: Character = { ...character, renown: character.renown - cost };
    if (up.kind === 'permanent') {
      next = applyPermanentUpgrade(next, upgradeId, nextRank);
      // permanent HP upgrades raise the soul's HP ceiling. applyPermanentUpgrade
      // only bumps permanentBonuses.hp — the value startDelve / reincarnateSoul
      // fold back into hp.max on the next life. Unlike AC / attack / damage
      // (read live through derived.ts), hp.max is a stored absolute, so without
      // this the hub header keeps showing the old max until the next descent.
      // Mirror the delta onto the live pool now so the purchase reads immediately.
      const hpDelta =
        (next.permanentBonuses?.hp ?? 0) - (character.permanentBonuses?.hp ?? 0);
      if (hpDelta !== 0) {
        next = {
          ...next,
          hp: {
            ...next.hp,
            max: next.hp.max + hpDelta,
            current: next.hp.current + hpDelta,
          },
        };
      }
    }
    useCharacterStore.getState().setCharacter(next);
    set({
      unlockedUpgrades: { ...get().unlockedUpgrades, [upgradeId]: nextRank },
      // Cumulative renown spent paces the class-unlock ladder — credit this spend.
      renownSpent: get().renownSpent + cost,
    });
    return { ok: true };
  },

  setHasReincarnated: (v) => set({ hasReincarnated: v }),
  incrementDeathCount: () => set((s) => ({ deathCount: s.deathCount + 1 })),
  incrementDelveCount: () => set((s) => ({ delveCount: s.delveCount + 1 })),
  setOriginClass: (classId) =>
    set((s) => (s.originClass == null ? { originClass: classId } : s)),
  recordChapterCleared: (count) =>
    set((s) => ({
      chaptersCleared: Math.max(s.chaptersCleared, count),
      chapter1Cleared: s.chapter1Cleared || count >= 1,
    })),
  setChapter1Cleared: (v) => set({ chapter1Cleared: v }),
  setDruidGroveUnlocked: (v) => set({ druidGroveUnlocked: v }),
  unlockNextAscension: (clearedAtLevel) =>
    set((s) =>
      clearedAtLevel >= s.ascensionUnlocked && s.ascensionUnlocked < MAX_ASCENSION
        ? { ascensionUnlocked: s.ascensionUnlocked + 1 }
        : s,
    ),
  setUnlockedUpgrades: (u) => set({ unlockedUpgrades: u }),
  markNpcKnown: (npcId) =>
    set((s) =>
      s.knownNpcs.includes(npcId)
        ? s
        : { knownNpcs: [...s.knownNpcs, npcId] },
    ),

  markDialogueBeatSeen: (beatId) =>
    set((s) =>
      s.seenDialogueBeats.includes(beatId)
        ? s
        : { seenDialogueBeats: [...s.seenDialogueBeats, beatId] },
    ),

  markTutorialSeen: (tutorialId) =>
    set((s) =>
      s.seenTutorials.includes(tutorialId)
        ? s
        : { seenTutorials: [...s.seenTutorials, tutorialId] },
    ),

  findNewRelic: () => {
    const id = findRelic(getActiveRoller(), get().ownedRelics);
    return id && get().keepRelic(id);
  },

  keepRelic: (id) => {
    const { ownedRelics, equippedRelics } = get();
    if (ownedRelics.includes(id)) return null;
    const worn = equippedRelics[relicKind(id)] === undefined;
    set({ ownedRelics: [...ownedRelics, id] });
    if (worn) get().equipRelic(id);
    return { id, worn };
  },

  equipRelic: (id) => {
    if (!get().ownedRelics.includes(id)) return;
    set({ equippedRelics: { ...get().equippedRelics, [relicKind(id)]: id } });
    get().applyRelicLoadout();
  },

  unequipRelic: (kind) => {
    set({ equippedRelics: { ...get().equippedRelics, [kind]: undefined } });
    get().applyRelicLoadout();
  },

  applyRelicLoadout: () => {
    const { ownedRelics, equippedRelics } = get();
    const next: Partial<Record<RelicKind, RelicPower>> = {};
    for (const kind of Object.keys(RELIC_KINDS) as RelicKind[]) {
      const id = equippedRelics[kind];
      if (id && isRelic(id) && relicKind(id) === kind && ownedRelics.includes(id)) next[kind] = id;
    }
    set({ equippedRelics: next });
    const charSlice = useCharacterStore.getState();
    const character = charSlice.character;
    if (character) charSlice.setCharacter({ ...character, powerRelics: Object.values(next) });
  },

  recordSetWorn: (id) => set((s) => (s.setsWorn.includes(id) ? s : { setsWorn: [...s.setsWorn, id] })),

  markGameCompleted: () =>
    set((s) => (s.gameCompleted ? s : { gameCompleted: true })),

  markThroneCompleted: () =>
    set((s) => (s.throneCompleted ? s : { throneCompleted: true })),

  unlockAchievement: (id) =>
    set((s) =>
      s.unlockedAchievements.includes(id)
        ? s
        : { unlockedAchievements: [...s.unlockedAchievements, id] },
    ),
  recordLowHpWin: () => set((s) => ({ lowHpWins: s.lowHpWins + 1 })),
  recordEliteFightWin: () => set((s) => ({ eliteFightWins: s.eliteFightWins + 1 })),
  recordEliteGoldTaken: () => set((s) => ({ eliteGoldTaken: s.eliteGoldTaken + 1 })),
  recordDarkGambleWin: () => set((s) => ({ darkGambleWins: s.darkGambleWins + 1 })),
  recordClassPlayed: (classId) =>
    set((s) =>
      s.classesPlayed.includes(classId)
        ? s
        : { classesPlayed: [...s.classesPlayed, classId] },
    ),
  recordClassChapterClear: (classId, chapters) =>
    set((s) => ({
      classDeepestChapter: {
        ...s.classDeepestChapter,
        [classId]: Math.max(s.classDeepestChapter[classId] ?? 0, chapters),
      },
    })),
  recordClearAscension: (level) =>
    set((s) => ({ highestClearAscension: Math.max(s.highestClearAscension, level) })),
  recordThroneAscension: (level) =>
    set((s) => ({ highestThroneAscension: Math.max(s.highestThroneAscension, level) })),

  setNewGamePlusActive: (active) => set({ newGamePlusActive: active }),

  setSelectedAscension: (level) =>
    set((s) => ({
      selectedAscension: Math.max(0, Math.min(Math.floor(level), s.ascensionUnlocked)),
    })),

  resetMeta: () =>
    set({
      hasReincarnated: false,
      deathCount: 0,
      delveCount: 0,
      renownSpent: 0,
      originClass: null,
      discoveredMonsters: [],
      monsterEncounters: {},
      monsterDefeats: {},
      monsterKilledBy: {},
      monsterKillingAbilities: {},
      unlockedUpgrades: {},
      chaptersCleared: 0,
      chapter1Cleared: false,
      druidGroveUnlocked: false,
      ascensionUnlocked: 0,
      knownNpcs: [],
      seenDialogueBeats: [],
      seenTutorials: [],
      ownedRelics: [],
      equippedRelics: {},
      setsWorn: [],
      gameCompleted: false,
      selectedAscension: 0,
      newGamePlusActive: false,
      throneCompleted: false,
      unlockedAchievements: [],
      lowHpWins: 0,
      eliteFightWins: 0,
      eliteGoldTaken: 0,
      darkGambleWins: 0,
      classDeepestChapter: {},
      classesPlayed: [],
      highestClearAscension: -1,
      highestThroneAscension: -1,
    }),
}));
