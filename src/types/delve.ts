import type { ItemRef } from '../schemas/item';
import type { EventOutcomeResult } from '../engine/delve/applyEventOutcome';
import type { SkillCheckResult } from '../engine/character/skillCheck';

export type RoomKind =
  | 'combat'
  | 'rest'
  | 'event'
  | 'boss'
  | 'shrine'
  | 'camp'
  | 'shop'
  | 'elite';

export interface RoomMonster {
  defId: string;
  count: number;
  /** Display prefix when multiple of the same monster ("Goblin A", "Goblin B"). */
  displayPrefix?: string;
  /**
   * Optional stat multiplier applied to this monster's HP and damage at spawn
   * (createCombat), on top of ascension scaling. Used to normalize the
   * chapter-agnostic ascendant elites to the chapter they appear in — see
   * {@link ascendantChapterScale}. Absent/1 = no scaling.
   */
  statMult?: number;
}

export interface RoomSpec {
  id: string;
  kind: RoomKind;
  title: string;
  flavorText: string;
  /** Combat / boss / elite rooms: monsters to spawn. */
  monsters?: RoomMonster[];
  /** Treasure: gold granted on entry. */
  goldReward?: number;
  /** Rest: short or long rest available. */
  restType?: 'short' | 'long';
  /** XP awarded for clearing (combat + boss + elite). */
  xpReward?: number;
  /** Event rooms: which template to render. Resolved against `getEvent(id)`. */
  eventTemplateId?: string;
  /**
   * Branching map: ids of the nodes reachable by stepping forward from this
   * one. Empty/absent marks a terminal node (the final boss). The chapter
   * camps and the intel→boss seam carry a single id (forced step); the earlier
   * layers carry several (a real route fork). Linear delves omit this entirely
   * and navigation falls back to the next array index.
   */
  next?: string[];
  /** Column on the chapter map (0 = chapter entry, boss = last). Layout only. */
  layer?: number;
  /** Which chapter (1–6) this node belongs to. Set by the branching generator. */
  chapter?: number;
  /**
   * Ascension dungeon twist riding this combat room (id into the twist
   * registry, see engine/delve/twists.ts). Assigned to a fraction of combat
   * rooms only at Ascension >= 4; absent otherwise. Telegraphed before the
   * fight and resolved into combat effects by createCombat.
   */
  twistId?: string;
  /**
   * Branching map: the node exists on the route but is not yet available to this
   * soul (e.g. an ELITE node before the elite-reveal unlock). Rendered greyed and
   * unselectable rather than hidden, so the player can see what is there and
   * route around it. The map generator guarantees a selectable alternate at every
   * step, so a locked node never traps the run.
   */
  locked?: boolean;
}

export type DelvePhase = 'in-room' | 'between-rooms' | 'completed' | 'failed';

/** Outcome of a campfire "Tempt the Dark" bones throw. */
export interface CampRiskResult {
  roll: number;
  outcome: 'win' | 'loss';
  blessingId: string | null;
  gold: number;
  damage: number;
}

export interface EventPick extends Pick<EventOutcomeResult, 'effectsApplied' | 'goldGained' | 'ambush'> {
  roomId: string;
  choiceId: string;
  /** Undefined when nothing was rolled. */
  succeeded?: boolean;
  /** The outcome's English text; the event room reads the Spanish one from the overlay. */
  resolution: string;
  check?: SkillCheckResult;
}

/** Somebody this run has helped or crossed. `content/bonds` says who they are and what they do about it. */
export interface BondTie {
  who: string;
  as: 'friend' | 'foe';
  /** Where it happened. */
  chapter: number;
  /** Where a foe waits. Moves ahead when the hero walks around it. */
  roomId?: string;
  /** The favour was called in, or the grudge was paid or fought out. */
  settled?: boolean;
}

/** Let it go for a favour, take what it has and make an enemy, or finish it for the experience. */
export type SurvivorChoice = 'spare' | 'rob' | 'finish';

export interface DelveState {
  dungeonName: string;
  chapterId: string;
  /** What this descent was drawn from. Room ids repeat every run, so merchants mix it in. Absent on older saves. */
  seed?: number;
  rooms: RoomSpec[];
  currentRoomIdx: number;
  /**
   * Id of the current node. Mirrors `rooms[currentRoomIdx].id` and is the
   * source of truth the branching map reads. Absent on legacy linear delves,
   * where `currentRoomIdx` alone drives navigation.
   */
  currentRoomId?: string;
  /**
   * Ids of every node the soul has entered this run, in order. Drives the map's
   * lit "road taken"; the branches not chosen stay dark. Seeded with the entry
   * node at generation.
   */
  visitedRoomIds?: string[];
  phase: DelvePhase;
  roomsCleared: number;
  /** Cumulative gold/xp awarded this delve; surfaced on DelveSummary. */
  goldEarned: number;
  xpEarned: number;
  /**
   * Count of monsters felled this run (every mob in every combat/elite/boss
   * room cleared, the boss included). Feeds the progress-scaled renown payout
   * so a run that actually fought pays more than one that walked past rooms.
   */
  mobsKilled?: number;
  /**
   * Set true the moment the Ch1 boss (Karzok) is killed inside a combined
   * Godwake delve. Lets us credit `chapter1Cleared` even if the player then
   * presses south, dies in Ch2, and the delve technically fails.
   */
  chapter1BossKilled?: boolean;
  /**
   * The mutually-exclusive choice the player made at the CURRENT roadside camp.
   * Set by `pickCampChoice`; locks the other two options while at that camp.
   * Cleared on every room entry (and on delve end) so each camp offers a fresh
   * fork — the per-camp boon resolution lives in `campBoons`, keyed by tier.
   */
  campChoice?: 'rest';
  /**
   * The mutually-exclusive choice made at the CURRENT rest room: 'rest' (the 70%
   * heal + resource refresh, today's behaviour) or 'hone' (forgo the heal to
   * raise one carried item's enhancement +1 for the rest of the run). Set by
   * `pickRestChoice`; locks the other option. Cleared on every room entry (like
   * `campChoice`) so each rest room offers a fresh fork — persisting it here, not
   * in component state, keeps the gate alive across a trip to the backpack and
   * back (the camp-bones unmount exploit, #444).
   */
  restChoice?: 'rest' | 'hone';
  /**
   * Elite node risk/reward gate. Undefined while the decision is pending (the
   * EliteRoom panel shows); set true once the player chooses to FIGHT, which
   * lets the spawn-on-enter effect build the encounter. Taking the gold instead
   * advances past the node without engaging. Cleared on every room entry.
   */
  eliteEngaged?: boolean;
  /**
   * Per-camp boon resolutions: one entry appended each time the player
   * picks a boon OR explicitly skips the picker at a camp. `boonId === null`
   * means "skipped, do not offer again at this camp". `tier` is the
   * number of the camp in this delve (1st, 2nd, 3rd...). Cleared on delve end.
   */
  campBoons?: Array<{ tier: number; boonId: string | null }>;
  /**
   * Resolution of the campfire "Tempt the Dark" gamble at the CURRENT camp.
   * Set by `resolveCampRisk` once the bones are thrown; locks the fork so the
   * throw can't be repeated. Cleared on every room entry (like `campChoice`)
   * so each camp offers one fresh throw — persisting it here, rather than in
   * component state, keeps the gate alive across a trip to the backpack and back.
   */
  campRisk?: CampRiskResult;
  /**
   * The choice made at an event room and how it went. Stamped with its room, so
   * entering the next one needs no reset. Lives here, not in component state, for
   * the same reason as `restChoice`: a trip to the backpack must not offer the
   * event again.
   */
  eventPick?: EventPick;
  /** The blessings a shrine offered and the one taken, stamped with its room like `eventPick`. */
  altar?: { roomId: string; options: string[]; chosen: string | null };
  bonds?: BondTie[];
  /** The last enemy of a fight, still breathing, and what the hero did about it. */
  survivor?: { roomId: string; defId: string; choice?: SurvivorChoice };
  /** The room whose grudge the hero has agreed to fight. */
  grudgeFaced?: string;
  /** What merchants have heard: every price changes by `percent` in the next `shops` of them. */
  rumour?: { percent: number; shops: number };
  rumourHere?: { roomId: string; percent: number };
  /**
   * Items sold at the CURRENT shop this visit, most-recent last — the buyback
   * stack. A misclicked sale can be undone by rebuying at the same price it
   * fetched. Lives on the delve (not shop component state) so it survives a trip
   * to the backpack, and is cleared on every room entry (leaving the shop).
   */
  recentlySold?: ItemRef[];
  /**
   * Ascension level this run is being played at (0 = base). Stamped at delve
   * creation from the hub selector; read by combat spawning (enemy HP/damage),
   * starting-gold scaling, and the renown payout on clear/death.
   */
  ascensionLevel?: number;
  /**
   * How many chapters THIS run spans — the base game's Cells→Velnaris arc
   * (`BASE_GAME_CHAPTERS` = 11) or the full New Game+ chain to the Throne
   * (`TOTAL_CHAPTERS` = 14). Stamped at delve creation so finishDelve fires the
   * win when the run beats its OWN final chapter instead of a global constant:
   * a base run ends on Velnaris, a NG+ run on Maevra. Absent on legacy
   * hand-built delves, which fall back to the full chain.
   */
  chapterCount?: number;
  /**
   * Set when a final-chapter WIN banks its renown at the win moment, before the
   * narrative ending screen. The ending's conclude re-enters `finishDelve` to run
   * the deferred settle (reincarnation, hub); this flag tells that re-entry the
   * renown is already paid so it isn't banked twice. Saved with the run: a
   * reload during the ending settles the rest on load, still without paying twice.
   */
  renownSettled?: boolean;
  /** The exact payout banked at settle time (death settles with the DYING
   *  soul's marks — recomputing later with the reborn soul would show less
   *  than was paid). The summary prefers this when present. */
  renownSettledBreakdown?: RenownBreakdown;
}


/** The arithmetic behind a run's renown payout — computed by
 *  computeDelveRenown (delveStore), stashed on the delve at settle time. */
export interface RenownBreakdown {
  base: number;
  multiplier: number;
  total: number;
  mobsKilled: number;
  bossesKilled: number;
  roomsReached: number;
  soulMarkMult: number;
  ascensionMult: number;
}
