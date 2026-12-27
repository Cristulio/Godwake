import type { DelveState, RoomSpec } from '../../types/delve';
import { TOTAL_CHAPTERS, BASE_GAME_CHAPTERS } from './constants';
import { createRng, randomSeed } from '../dice/rng';
import { clampAscension, ascensionEliteVariants, ascensionDungeonTwists } from './ascension';
import { rollRoomTwist } from './twists';
import { ASCENDANT_ELITE_POOL, ascendantChapterScale } from './ascensionElitePool';
import { eventsForChapter } from '../../content/events';
import { intelEventIdFor, getBossIntelCard } from '../../content/bossIntel';
import type { EventTemplate } from '../../schemas/event';
import {
  WARMUP_POOL,
  EARLY_MID_POOL,
  MID_POOL,
  ELITE_POOL,
  type EncounterEntry,
} from './chapter1Pools';
import {
  WARMUP_POOL as ATH_WARMUP_POOL,
  EARLY_MID_POOL as ATH_EARLY_MID_POOL,
  MID_POOL as ATH_MID_POOL,
  ELITE_POOL as ATH_ELITE_POOL,
} from './chapter2Pools';
import {
  WARMUP_POOL as SPH_WARMUP_POOL,
  EARLY_MID_POOL as SPH_EARLY_MID_POOL,
  MID_POOL as SPH_MID_POOL,
  ELITE_POOL as SPH_ELITE_POOL,
} from './chapter3Pools';
import {
  WARMUP_POOL as UN_WARMUP_POOL,
  EARLY_MID_POOL as UN_EARLY_MID_POOL,
  MID_POOL as UN_MID_POOL,
  ELITE_POOL as UN_ELITE_POOL,
} from './chapter4Pools';
import {
  WARMUP_POOL as GW_WARMUP_POOL,
  EARLY_MID_POOL as GW_EARLY_MID_POOL,
  MID_POOL as GW_MID_POOL,
  ELITE_POOL as GW_ELITE_POOL,
} from './chapter5Pools';
import {
  WARMUP_POOL as LOOM_WARMUP_POOL,
  EARLY_MID_POOL as LOOM_EARLY_MID_POOL,
  MID_POOL as LOOM_MID_POOL,
  ELITE_POOL as LOOM_ELITE_POOL,
  CHAPTER6_FLAVOR,
} from './chapter6Pools';
// ─── Chapter 7 · The Drowned Archive (first chapter of the L20 expansion) ──
import {
  WARMUP_POOL as ARCHIVE_WARMUP_POOL,
  EARLY_MID_POOL as ARCHIVE_EARLY_MID_POOL,
  MID_POOL as ARCHIVE_MID_POOL,
  ELITE_POOL as ARCHIVE_ELITE_POOL,
  CHAPTER7_FLAVOR,
} from './chapter7Pools';
// ─── Chapter 8 · The Ashfall March ──────────────────────────────────────
import {
  WARMUP_POOL as ASH_WARMUP_POOL,
  EARLY_MID_POOL as ASH_EARLY_MID_POOL,
  MID_POOL as ASH_MID_POOL,
  ELITE_POOL as ASH_ELITE_POOL,
  CHAPTER8_FLAVOR,
} from './chapter8Pools';
// ─── Chapter 9 · The Court of Masks ──────────────────────────────────────
import {
  WARMUP_POOL as MASK_WARMUP_POOL,
  EARLY_MID_POOL as MASK_EARLY_MID_POOL,
  MID_POOL as MASK_MID_POOL,
  ELITE_POOL as MASK_ELITE_POOL,
  CHAPTER9_FLAVOR,
} from './chapter9Pools';
// ─── Chapter 10 · Tor Maladin (the Tree of Life) ───────────────────────
import {
  WARMUP_POOL as SULD_WARMUP_POOL,
  EARLY_MID_POOL as SULD_EARLY_MID_POOL,
  MID_POOL as SULD_MID_POOL,
  ELITE_POOL as SULD_ELITE_POOL,
  CHAPTER10_FLAVOR,
} from './chapter10Pools';
// ─── Chapter 11 · The Trials of the Pit (Hell + Velnaris) ─────────────────
import {
  WARMUP_POOL as PIT_WARMUP_POOL,
  EARLY_MID_POOL as PIT_EARLY_MID_POOL,
  MID_POOL as PIT_MID_POOL,
  ELITE_POOL as PIT_ELITE_POOL,
  CHAPTER11_FLAVOR,
} from './chapter11Pools';
// ─── Chapter 12 · The Siege of Karthen (Hargan-Vor) ──────────────────────
import {
  WARMUP_POOL as SARA_WARMUP_POOL,
  EARLY_MID_POOL as SARA_EARLY_MID_POOL,
  MID_POOL as SARA_MID_POOL,
  ELITE_POOL as SARA_ELITE_POOL,
  CHAPTER12_FLAVOR,
} from './chapter12Pools';
// ─── Chapter 13 · The Last of the Five (Szendra + Korvazel) ────────────────
import {
  WARMUP_POOL as FIVE_WARMUP_POOL,
  EARLY_MID_POOL as FIVE_EARLY_MID_POOL,
  MID_POOL as FIVE_MID_POOL,
  ELITE_POOL as FIVE_ELITE_POOL,
  CHAPTER13_FLAVOR,
} from './chapter13Pools';
// ─── Chapter 14 · The Throne of the Slain God (Maevra) — the L20 finale ─────────
import {
  WARMUP_POOL as THRONE_WARMUP_POOL,
  EARLY_MID_POOL as THRONE_EARLY_MID_POOL,
  MID_POOL as THRONE_MID_POOL,
  ELITE_POOL as THRONE_ELITE_POOL,
  CHAPTER14_FLAVOR,
} from './chapter14Pools';

interface Rng {
  next(): number;
}

/**
 * Draw `count` distinct entries from a pool via the seeded RNG. Used by the
 * longer Ch2–4 spans, which fill a fifth combat slot from the mid-tier pool and
 * must not repeat a composition within the same chapter. Only allows a repeat
 * if the pool is smaller than `count` (it isn't — every pool holds six entries).
 */
function pickN<T>(rng: Rng, pool: T[], count: number): T[] {
  if (pool.length === 0) throw new Error('Empty encounter pool');
  const remaining = [...pool];
  const out: T[] = [];
  for (let k = 0; k < count; k++) {
    if (remaining.length === 0) remaining.push(...pool);
    const idx = Math.floor(rng.next() * remaining.length);
    out.push(remaining[idx]);
    remaining.splice(idx, 1);
  }
  return out;
}

function combatRoom(id: string, e: EncounterEntry): RoomSpec {
  return {
    id,
    kind: 'combat',
    title: e.title,
    flavorText: e.flavorText,
    monsters: e.monsters,
    xpReward: e.xpReward,
    goldReward: e.goldReward,
  };
}

/**
 * Pick an event template from the pool of events available at or below the
 * given chapter, then wrap it as an event-kind RoomSpec. Used by the chained
 * Godwake delve to drop 1+ narrative beats per chapter. Picks via the same
 * seeded RNG that composes the combat slots, so a delve seed locks events too.
 */
function eventRoom(id: string, rng: Rng, chapter: number, excludeIds: Set<string>): { room: RoomSpec; templateId: string } {
  const eligible = eventsForChapter(chapter);
  const pool = eligible.filter((e) => !excludeIds.has(e.id));
  // Fall back to the unfiltered chapter pool if exclusion empties it (small chapter pools).
  const tpl = pickEventByRecency(rng, pool.length > 0 ? pool : eligible, chapter);
  return { room: eventRoomFromTemplate(id, tpl), templateId: tpl.id };
}

/**
 * Weighted draw that prefers events authored for the current chapter band over
 * older ones. `eventsForChapter` is cumulative (every event at or below the
 * chapter is eligible), so without this a Throne-of-the Slain God event room would
 * mostly serve Ch1 roadside fare by sheer count. Weight halves per chapter of
 * age (`2^-(chapter - minChapter)`), so the deep endgame is dominated by
 * deep-chapter events while the early game still mixes its small pools freely.
 */
function pickEventByRecency(rng: Rng, pool: EventTemplate[], chapter: number): EventTemplate {
  if (pool.length === 0) throw new Error('Empty event pool');
  const weights = pool.map((e) => 2 ** -(chapter - (e.minChapter ?? 1)));
  const total = weights.reduce((a, w) => a + w, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll < 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function eventRoomFromTemplate(id: string, tpl: EventTemplate): RoomSpec {
  return {
    id,
    kind: 'event',
    title: tpl.title,
    flavorText: tpl.flavor,
    eventTemplateId: tpl.id,
  };
}

/**
 * Build the deterministic intel room placed 1 step before each chapter boss.
 * The event template is pulled by boss def id, so the player walks into the
 * same intel beat every run — preparation, not surprise.
 */
function intelRoomFor(id: string, bossDefId: string): RoomSpec {
  const card = getBossIntelCard(bossDefId);
  if (!card) throw new Error(`No intel card for boss ${bossDefId}`);
  return {
    id,
    kind: 'event',
    title: card.roomTitle,
    flavorText: card.roomFlavor,
    eventTemplateId: intelEventIdFor(bossDefId),
  };
}

/**
 * Godwake — the single continuous run, now a BRANCHING node map. Each of the
 * six chapters is a small layered DAG: parallel nodes the player routes
 * between (fight / shrine / rest / shop / elite / event), all converging on the
 * pre-boss intel beat and then the chapter boss. The camps remain the seams
 * between chapters.
 *
 *   Ch1 Iron Cells → Camp → Ch2 Stormhaven → Camp → Ch3 Glassreach → Camp →
 *     Ch4 Zhal Vasha → Camp → Ch5 The Godwake → Camp → Ch6 Beyond the Godwake.
 *     Ends at the Unmade, the still centre of the wheel.
 *
 * The flat `rooms` array holds every node in chapter-major, layer-minor order
 * (boss last in each chapter, camp right after), so the renown/boss bookkeeping
 * in `finishDelve` — which slices `rooms` up to `currentRoomIdx` — still counts
 * the convergence bosses correctly. The whole map — encounters, event picks AND
 * the per-chapter topology (column count, widths, kind placement, edges) — is
 * rolled from one seeded RNG, so a delve seed locks the entire road, but each
 * new run draws a genuinely different shape.
 */
export interface GodwakeDelveOptions {
  /** Seed for the encounter pool RNG. */
  seed?: number;
  /** Ascension level to play this run at (0 = base). Scales enemies + payout. */
  ascension?: number;
  /**
   * Build the full New Game+ chain (all {@link TOTAL_CHAPTERS} = 14 chapters,
   * Cells→Velnaris→Throne) instead of the base game. Default false: a base run
   * spans only the Cells→Velnaris arc ({@link BASE_GAME_CHAPTERS} = 11 chapters
   * + 10 camp seams), ending on Velnaris. NG+ extends it through Hargan-Vor,
   * Korvazel and Maevra. Set true only by the post-completion NG+ launcher.
   */
  fullChain?: boolean;
  /**
   * Whether elite nodes are unlocked for this soul. When false, elite nodes are
   * still laid out and rendered — greyed and unselectable (`locked`) — rather
   * than hidden or swapped, so the player sees what is there and routes around
   * it. The generator guarantees a selectable alternate at every step.
   */
  elitesEnabled?: boolean;
  /**
   * The soul's very first descent: whoever waits in room 1 has {@link FIRST_FIGHT_MULT}
   * of its usual HP and damage. Nothing past that room changes.
   */
  firstLife?: boolean;
}

/** Sim-tuned (docs/sim-findings/2026-12-overhaul.md): a first-timer who only ever attacks
 *  loses room 1 about 4% of the time as a Fighter and 1% as a Wizard or Ranger. */
export const FIRST_FIGHT_MULT = 0.45;

/** A chapter-map column slot. Combat slots draw from the chapter's themed pools. */
type SlotKind =
  | 'warmup'
  | 'earlyMid'
  | 'mid'
  | 'elite'
  | 'shop'
  | 'rest'
  | 'shrine'
  | 'event'
  | 'intel'
  | 'boss';

/**
 * Sane bounds for the procedurally-laid-out chapter. Every chapter is always
 * entry(warmup) → [middle columns] → intel → boss; only the middle varies by
 * seed — its column count, each column's width, which kinds sit where, and the
 * edge fan between columns. The special beats sit on a fixed budget plus a pad
 * of extra fights, so fights are a clear majority of the middle and the count
 * invariants (1 shrine, ≥1 rest, ≥1 event, a shop and an elite per chapter)
 * always hold. On top of the counts, ensureCombatPerColumn then guarantees every
 * choice column the player routes through offers at least one fight — so a step
 * is never all shrine/rest/omen.
 *
 * The pad upper bound is held so the middle never exceeds 12 slots: with each
 * column 2–3 wide that caps the column count at 6, the regime the rest cadence
 * (chooseCadenceColumns) is proven satisfiable in. specials max 6 (1 elite +
 * 2 rest + 1 event + 1 shrine + 1 shop) + pad max 6 = 12.
 */
const FORK_MIN_WIDTH = 2; // the chapter entry must open onto a real choice
const COLUMN_MAX_WIDTH = 3; // widest parallel column on the map
const COMBAT_PAD_MIN = 5; // extra fights beyond the special budget — fights dominate the middle
const COMBAT_PAD_MAX = 6;

/**
 * Rest cadence (applied after the rest of the layout is settled, so the spacing
 * is placed onto a clean map rather than left to where the budget dropped rests):
 *  - REST_MAX_GAP — the guarantee. From any node, a reachable rest (or the boss,
 *    whose camp seam restores) is never more than this many fights ahead on the
 *    best route — so the player always gets recovery within a few fights and no
 *    stretch runs dry. Measured in columns (≤ one fight per column), which
 *    upper-bounds the fight count.
 *  - REST_MIN_SPACING — rests never bunch: consecutive rest columns differ by at
 *    least this much, so two rests never share a column or sit in adjacent ones —
 *    recovery is spread across the chapter, not clustered. This sits on top of
 *    the #348 (no same-kind non-combat edge) and #353 (no same-kind non-combat
 *    column) rules, which already forbid a rest→rest edge or a doubled column.
 */
export const REST_MAX_GAP = 3;
export const REST_MIN_SPACING = 2;

/** Inclusive integer roll in [min, max] off the seeded RNG. */
function roll(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng.next() * (max - min + 1));
}

interface SlotBudget {
  eliteCount: number;
  restCount: number;
  eventCount: number;
  shrineCount: number;
  shopCount: number;
}

/**
 * Procedurally lay out one chapter's columns for the given seed-state RNG.
 * Returns rows of slot kinds (row = column on the map, multiple entries =
 * parallel nodes the player routes between). The first row is the lone warmup
 * entry and the last two are the intel→boss convergence; everything between is
 * randomized in width, kind placement and (later, via wireLayers) edge fan, so
 * each seed draws a genuinely different road.
 *
 * Budget per chapter: 1 shrine, 1–2 rests, 1 shop, 1 elite, 1 event (the
 * map's "omen"), the rest fights. The elite and the shop sit late (risk ramps
 * toward the boss); the lone shrine is seeded early so an opening route always
 * has an altar in reach. The shrine and event budgets are deliberately lean —
 * the player wants to be fighting, not walking past altars and omens.
 *
 * The budget rests are placed and deduped exactly as they always were, then
 * placeRestCadence re-homes them onto a spacing that guarantees the rest cadence
 * — preserving every per-kind slot total and column width, so the dedupe's
 * reachability / one-elite / sequencing work and the shared RNG stream all stand.
 */
function generateChapterPlan(rng: Rng): SlotKind[][] {
  // Exactly one elite per chapter. The historical 1–2 roll is still drawn (and
  // discarded) so the map RNG stream is unshifted: seeds that used to roll 1 keep
  // a byte-identical layout, and only seeds that rolled 2 lose their second elite.
  roll(rng, 1, 2);
  const budget: SlotBudget = {
    eliteCount: 1,
    restCount: roll(rng, 1, 2),
    eventCount: 1,
    shrineCount: 1,
    shopCount: 1,
  };
  const specials =
    budget.eliteCount +
    budget.restCount +
    budget.eventCount +
    budget.shrineCount +
    budget.shopCount;
  const middle = specials + roll(rng, COMBAT_PAD_MIN, COMBAT_PAD_MAX);

  // Every middle column is at least FORK_MIN_WIDTH wide, so the player can always
  // route around any single node (an elite especially) — no forced bottleneck.
  const widths = rollColumnWidths(rng, middle);

  const kinds = assignSlotKinds(rng, middle, budget);
  const middleColumns: SlotKind[][] = [];
  let cursor = 0;
  for (const w of widths) {
    middleColumns.push(kinds.slice(cursor, cursor + w));
    cursor += w;
  }

  // At most one elite per column: with elites locked (new souls) a node renders
  // greyed, and two greyed elites sharing a column could leave it with nothing
  // selectable. Relocate any surplus onto a plain combat slot elsewhere.
  spreadElites(middleColumns);

  const plan: SlotKind[][] = [['warmup'], ...middleColumns, ['intel'], ['boss']];

  // No two same-kind non-combat rooms back-to-back along an edge, and none
  // sharing a column (parallel choices must differ). Fights (warmup/earlyMid/
  // mid/elite) are exempt and may repeat both ways.
  dedupeRoomKinds(plan);

  // Re-home the rests onto a cadence-correct spacing. Runs after the dedupe so it
  // builds on the proven-clean layout; it preserves every per-kind slot total and
  // column width (so reachability, the one-elite rule and the sequencing rules all
  // still hold) and consumes NO RNG, leaving the shared delve stream unchanged.
  placeRestCadence(plan);

  // Guarantee every choice column offers a fight — no step is ever all
  // shrine/rest/omen. Preserves the dedupe rules, the rest cadence and the
  // one-elite rule (see ensureCombatPerColumn). RNG-free.
  ensureCombatPerColumn(plan);

  // Densifying the middle can expose a map whose lone rest is unreachable from a
  // shallow node on the actual DAG; repair it (edge-aware, RNG-free, rare).
  enforceRecoveryCadence(plan);

  return plan;
}

/**
 * Guarantee every middle column the player routes through offers at least one
 * fight — no column is all shrine/rest/event(omen)/shop. This is the
 * distribution complement to the count cuts: even when the budget drops a
 * fightless cluster (the opening OMEN/SHRINE/REST step the playtest flagged),
 * the player is never handed a step with no fight to pick.
 *
 * Runs after dedupe and the rest cadence. For each fightless middle column it
 * swaps a NON-REST special out for a plain-combat fight drawn from a donor column
 * that can spare one (≥2 fights, so it stays non-fightless), landing the special
 * where it breaks neither sequencing rule:
 *  - Rests never move here, so the column-heuristic cadence is left in place. Note
 *    that turning a free special into a fight CAN lengthen a route's fights-to-
 *    recovery (the column bound has edge-reachability holes); enforceRecoveryCadence
 *    runs right after to repair the rare map where that tips a node over REST_MAX_GAP.
 *  - The fight dropped into the fightless column is sequencing-exempt, so it never
 *    conflicts; the displaced special is tried shrine/shop first — each unique per
 *    chapter, so it has no same-kind twin anywhere to clash with — and the
 *    conflict check steers it clear of edges/columns regardless.
 *  - Donors give up only a PLAIN combat and keep ≥1 fight, so the one-elite rule
 *    and every column's fight-presence both survive the left-to-right sweep.
 *
 * The greedy swap clears all but one corner: a fightless [rest, omen] column whose
 * only fight-donor sits beside the event-kind intel beat (so the omen can't follow
 * the fight there without doubling the intel). For that residue, fall back to the
 * exact placement search with rests pinned to their cadence columns and the
 * combat-per-column constraint on — a full valid arrangement always exists (the
 * fights outnumber the columns), so the bounded backtrack finds one.
 */
function ensureCombatPerColumn(plan: SlotKind[][]): void {
  const isPlainCombat = (s: SlotKind): boolean => s === 'mid' || s === 'earlyMid';
  const combatCount = (col: SlotKind[]): number => col.filter((s) => COMBAT_SLOTS.has(s)).length;
  const M = plan.length - 3; // middle columns are plan[1 .. M]

  for (let c = 1; c <= M; c++) {
    if (combatCount(plan[c]) > 0) continue;
    // Candidate specials to evict, rests excluded (they hold the cadence); try
    // the always-conflict-free shrine/shop before the omen, which can clash with
    // the intel beat.
    const candidates = plan[c]
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s !== 'rest')
      .sort((a, b) => (a.s === 'event' ? 1 : 0) - (b.s === 'event' ? 1 : 0));

    let placed = false;
    for (const { s: special, i: evictIdx } of candidates) {
      for (let dl = 1; dl <= M && !placed; dl++) {
        if (dl === c || combatCount(plan[dl]) < 2) continue;
        for (let di = 0; di < plan[dl].length; di++) {
          if (!isPlainCombat(plan[dl][di])) continue;
          const combat = plan[dl][di];
          plan[c][evictIdx] = combat;
          plan[dl][di] = special;
          if (!conflictsAt(plan, dl, di, special) && !columnConflictsAt(plan, dl, di, special)) {
            placed = true;
            break;
          }
          plan[dl][di] = combat;
          plan[c][evictIdx] = special;
        }
      }
      if (placed) break;
    }
  }

  // Exact-search backstop for the one corner the greedy swap can't reach.
  const fightless = (): boolean => {
    for (let c = 1; c <= M; c++) if (combatCount(plan[c]) === 0) return true;
    return false;
  };
  if (fightless()) {
    const restColumns = new Set<number>();
    for (let c = 1; c <= M; c++) if (plan[c].includes('rest')) restColumns.add(c);
    resolveRoomKindsBySearch(plan, { restColumns, requireCombatPerColumn: true });
  }
}

/**
 * Repair the rare map whose rest cadence fails on the ACTUAL layered DAG even
 * though the column heuristic was satisfied: densifying the middle (more fights,
 * fewer free specials) can leave a shallow node whose only reachable recovery is
 * the distant boss, because the lone rest sits on a branch that node can't route
 * to. The column-distance bound the cadence reasons in doesn't see that.
 *
 * Runs last. When worstFightsToRecovery exceeds REST_MAX_GAP, re-place the movable
 * rooms via the exact search with edge-aware recovery + min-spacing + a fight in
 * every column all enforced together — rests free to move to a reachable slot.
 * This is count-preserving in practice (a valid arrangement of the SAME rooms
 * almost always exists — only the slots move); the extraRests escalation is a
 * belt-and-braces path for any map that genuinely needs another recovery point.
 */
function enforceRecoveryCadence(plan: SlotKind[][]): void {
  if (worstFightsToRecovery(plan) <= REST_MAX_GAP) return;
  for (let extraRests = 0; extraRests <= 3; extraRests++) {
    if (
      resolveRoomKindsBySearch(plan, {
        requireCombatPerColumn: true,
        requireRecovery: true,
        extraRests,
      })
    ) {
      return;
    }
  }
}

/**
 * The cadence columns to host the chapter's `count` rests, across `M` middle
 * columns (1-indexed 1..M; the warmup entry is column 0, the intel→boss
 * convergence is M+1, M+2). Returns a sorted, distinct set chosen so both
 * guarantees hold by construction. The bounds are reasoned in COLUMNS, which
 * upper-bounds fights — a route takes exactly one node per column, so a stretch
 * of `k` columns holds at most `k` fights:
 *  - max-gap: the first rest sits within REST_MAX_GAP columns of the entry, the
 *    last within REST_MAX_GAP of the boss (the camp seam after it restores), and
 *    any two consecutive rests leave at most REST_MAX_GAP columns between them —
 *    so no run between recovery points exceeds REST_MAX_GAP fights;
 *  - min-spacing: consecutive rest columns differ by at least REST_MIN_SPACING,
 *    so rests are never in the same or an adjacent column — they never bunch.
 * For the counts this generator produces (M = 3..6, count = 1..2) both bound
 * sets are jointly satisfiable, so the even spread below — nudged to honour the
 * spacing floor and the entry/boss caps — always yields a valid placement.
 */
function chooseCadenceColumns(M: number, count: number): number[] {
  const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
  // A single rest must lie within REST_MAX_GAP of BOTH ends; that window is
  // non-empty exactly while M <= 2 * REST_MAX_GAP, which holds for every M here.
  if (count <= 1) {
    const lo = Math.max(1, M - REST_MAX_GAP);
    const hi = Math.min(M, REST_MAX_GAP);
    return [clamp(Math.round((M + 1) / 2), lo, hi)];
  }
  const cols: number[] = [];
  for (let k = 0; k < count; k++) {
    cols.push(clamp(Math.round(((k + 1) * (M + 1)) / (count + 1)), 1, M));
  }
  // Push later rests right to honour the spacing floor; if that overshoots column
  // M, pull the whole run back left, preserving the floor as it goes.
  for (let i = 1; i < count; i++) {
    cols[i] = Math.max(cols[i], cols[i - 1] + REST_MIN_SPACING);
  }
  if (cols[count - 1] > M) {
    cols[count - 1] = M;
    for (let i = count - 2; i >= 0; i--) {
      cols[i] = Math.min(cols[i], cols[i + 1] - REST_MIN_SPACING);
    }
  }
  // Cap the entry-side and boss-side stretches.
  cols[0] = clamp(cols[0], 1, REST_MAX_GAP);
  cols[count - 1] = clamp(cols[count - 1], Math.max(1, M - REST_MAX_GAP), M);
  return cols;
}

/**
 * Re-home the chapter's rests onto a cadence that spreads them evenly and keeps
 * recovery in reach (see chooseCadenceColumns). The budget already dropped 1–2
 * rests somewhere; this moves them, preserving every per-kind slot total — so the
 * shared delve RNG stream stays byte-identical (same encounters drawn; only the
 * rest positions move).
 *
 * Fast path — a clean rest↔combat SWAP: a rest takes a target column's
 * plain-combat slot and the vacated slot inherits that combat's kind. Combat is
 * exempt from the sequencing rules, so the swap is conflict-free with no dedupe
 * re-sweep. The swap can only reach a column that holds a combat (or already a
 * rest), so the targets are drawn from those columns.
 *
 * Fallback — for the rare layout whose combat is so clustered that no clean swap
 * keeps the rests ≥ REST_MIN_SPACING apart, re-place the movable rooms by exact
 * search with the rests confined to a spaced cadence (resolveRoomKindsBySearch
 * with `restColumns`). That reaches placements a local swap cannot, still
 * preserving per-kind totals; the best-scoring column-sets are tried first.
 *
 * Both paths pick from rest-column sets scored by the worst column-stretch to the
 * entry / between rests / to the boss — an upper bound on the fights between
 * recovery points, since a route takes one node per column. M ≤ 6 and 1–2 rests,
 * so every brute-force here is a handful of combinations.
 */
function placeRestCadence(plan: SlotKind[][]): void {
  // plan = [warmup], middle[1..M], [intel], [boss]; M middle columns.
  const M = plan.length - 3;
  if (M < 1) return;
  const combatSlot = (c: number): number => plan[c].findIndex((s) => s === 'mid' || s === 'earlyMid');

  const restCols: number[] = [];
  for (let c = 1; c <= M; c++) if (plan[c].includes('rest')) restCols.push(c);
  const count = restCols.length;
  if (count === 0) return;

  // The worst column-stretch between recovery points for a rest-column set: the
  // entry→first-rest run, the gaps between consecutive rests, and the last-rest→
  // boss run. A route takes one node per column, so this upper-bounds the fights
  // between recoveries — and because ensureCombatPerColumn later fills every
  // column with a fight, the bound must hold in COLUMNS, not just in fights.
  const worstStretch = (s: number[]): number => {
    let worst = s[0];
    for (let i = 1; i < s.length; i++) worst = Math.max(worst, s[i] - s[i - 1] - 1);
    return Math.max(worst, M - s[s.length - 1]);
  };

  // Spaced rest-column sets of the right size, best (most even, smallest stretch)
  // first.
  const ideal = chooseCadenceColumns(M, count);
  const rankSpacedSets = (cols: number[]): number[][] =>
    kSubsets(cols, count)
      .filter((s) => s.every((c, i) => i === 0 || c - s[i - 1] >= REST_MIN_SPACING))
      .map((s) => {
        const drift = s.reduce((d, c, i) => d + Math.abs(c - (ideal[i] ?? c)), 0);
        return { s, score: worstStretch(s) * 100 + drift };
      })
      .sort((a, b) => a.score - b.score)
      .map((x) => x.s);

  // Fast path: clean rest↔combat swaps onto the best spaced set of swap-reachable
  // columns (those holding a combat, plus the columns already holding a rest).
  // Only taken when that set keeps every column-stretch within REST_MAX_GAP; a
  // sparser swap-reachable set that would leave a 4-column run defers to the
  // search, which ranges over all columns and can reach a tighter placement.
  const swapCols: number[] = [];
  for (let c = 1; c <= M; c++) if (plan[c].includes('rest') || combatSlot(c) !== -1) swapCols.push(c);
  const swapTarget = rankSpacedSets(swapCols)[0];
  if (swapTarget && worstStretch(swapTarget) <= REST_MAX_GAP) {
    const targetSet = new Set(swapTarget);
    const toAdd = swapTarget.filter((c) => !restCols.includes(c));
    const toRemove = restCols.filter((c) => !targetSet.has(c));
    for (let k = 0; k < toAdd.length; k++) {
      const ds = combatSlot(toAdd[k]);
      plan[toRemove[k]][plan[toRemove[k]].indexOf('rest')] = plan[toAdd[k]][ds];
      plan[toAdd[k]][ds] = 'rest';
    }
    return;
  }

  // Fallback: search the full column range, rests confined to a spaced cadence.
  for (const target of rankSpacedSets([...Array(M)].map((_, i) => i + 1))) {
    if (resolveRoomKindsBySearch(plan, { restColumns: new Set(target) })) return;
  }
}

/** All size-`k` subsets of `items` (ascending), for the tiny k ≤ 2 here. */
function kSubsets(items: number[], k: number): number[][] {
  if (k <= 0) return [[]];
  if (k > items.length) return [];
  const out: number[][] = [];
  const pick = (start: number, acc: number[]): void => {
    if (acc.length === k) {
      out.push([...acc]);
      return;
    }
    for (let i = start; i < items.length; i++) {
      acc.push(items[i]);
      pick(i + 1, acc);
      acc.pop();
    }
  };
  pick(0, []);
  return out;
}

/**
 * The forward edges wireLayers draws between a column of `a` nodes and the next
 * of `b`: `targets[i]` is the list of next-column indices prev node `i` points
 * at. Single source of truth shared by the actual wiring and the adjacency
 * dedupe, so the two can never disagree on what counts as adjacent.
 */
function layerEdges(a: number, b: number): number[][] {
  const targets: number[][] = [];
  for (let i = 0; i < a; i++) {
    const j = Math.min(b - 1, Math.floor((i * b) / a));
    const t = [j];
    if (b >= 2) t.push(j + 1 < b ? j + 1 : j - 1);
    targets.push(t);
  }
  for (let j = 0; j < b; j++) {
    if (targets.some((t) => t.includes(j))) continue;
    const i = b === 1 ? a - 1 : Math.min(a - 1, Math.floor((j * a) / b));
    targets[i].push(j);
  }
  return targets;
}

/** Combat/fight slots — exempt from the no-repeat rule (fight→fight is fine). */
const COMBAT_SLOTS: ReadonlySet<SlotKind> = new Set<SlotKind>([
  'warmup',
  'earlyMid',
  'mid',
  'elite',
]);
/**
 * Slots the dedupe may move when breaking a same-kind adjacency. Plain combat
 * and the non-combat specials are all fair game; warmup (the fixed entry),
 * elite (held to one-per-column by spreadElites), and the intel→boss
 * convergence stay put so the layout invariants are untouched.
 */
const MOVABLE_SLOTS: ReadonlySet<SlotKind> = new Set<SlotKind>([
  'earlyMid',
  'mid',
  'shop',
  'rest',
  'shrine',
  'event',
]);

/**
 * The kind two adjacent rooms are compared on. Combat slots collapse to null
 * (exempt). `intel` rooms are built as `event`-kind RoomSpecs, so they share the
 * comparison kind of an `event` — an event sitting just before the intel beat
 * would otherwise read as two events in a row.
 */
function adjacencyKind(slot: SlotKind): SlotKind | null {
  if (COMBAT_SLOTS.has(slot)) return null;
  return slot === 'intel' ? 'event' : slot;
}

/** Positions of every node sharing an edge with column `l`, slot `idx`. */
function neighborPositions(plan: SlotKind[][], l: number, idx: number): [number, number][] {
  const out: [number, number][] = [];
  if (l > 0) {
    const back = layerEdges(plan[l - 1].length, plan[l].length);
    for (let i = 0; i < plan[l - 1].length; i++) {
      if (back[i].includes(idx)) out.push([l - 1, i]);
    }
  }
  if (l < plan.length - 1) {
    const fwd = layerEdges(plan[l].length, plan[l + 1].length);
    for (const j of fwd[idx]) out.push([l + 1, j]);
  }
  return out;
}

/** Adjacency kinds of every node sharing an edge with column `l`, slot `idx`. */
function neighborKinds(plan: SlotKind[][], l: number, idx: number): Set<SlotKind> {
  const out = new Set<SlotKind>();
  for (const [nl, ni] of neighborPositions(plan, l, idx)) {
    const k = adjacencyKind(plan[nl][ni]);
    if (k !== null) out.add(k);
  }
  return out;
}

/** True if dropping `kind` into (l, idx) sits it beside a same-kind room. */
function conflictsAt(plan: SlotKind[][], l: number, idx: number, kind: SlotKind): boolean {
  const ak = adjacencyKind(kind);
  return ak !== null && neighborKinds(plan, l, idx).has(ak);
}

/**
 * True if dropping `kind` into column `l` puts a second node of the same
 * non-combat kind in that one column — i.e. the parallel choices at the step
 * would offer two identical non-combat rooms. Combat kinds collapse to null and
 * are exempt (a column may hold several fights/elites).
 */
function columnConflictsAt(plan: SlotKind[][], l: number, idx: number, kind: SlotKind): boolean {
  const ak = adjacencyKind(kind);
  if (ak === null) return false;
  for (let i = 0; i < plan[l].length; i++) {
    if (i === idx) continue;
    if (adjacencyKind(plan[l][i]) === ak) return true;
  }
  return false;
}

/**
 * Resolve a same-kind clash by swapping the non-combat special at (cl, ci) with
 * another movable slot, so the room mix and per-kind counts are unchanged.
 * Accepts a swap that leaves both endpoints clear of the edge rule AND the
 * column rule — a plain-combat partner trivially satisfies both at its own end,
 * so combat is the usual landing spot; a special↔special swap covers the tighter
 * maps. When the destination's only remaining edge conflict is a movable
 * same-kind neighbour (e.g. the duplicate's own sibling fanning into the same
 * next column, so every direct landing is event-adjacent), it recursively pushes
 * that blocker aside first — so a clash that genuinely needs two moves still
 * resolves. `frozen` holds the positions mid-relocation, which both breaks
 * cycles and bounds the recursion. Returns false only if no chain clears it.
 */
function relocateSpecial(
  plan: SlotKind[][],
  cl: number,
  ci: number,
  frozen: Set<string> = new Set(),
): boolean {
  const kind = plan[cl][ci];
  const srcKey = `${cl},${ci}`;
  frozen.add(srcKey);
  for (let tl = 0; tl < plan.length; tl++) {
    for (let ti = 0; ti < plan[tl].length; ti++) {
      if (frozen.has(`${tl},${ti}`)) continue;
      if (!MOVABLE_SLOTS.has(plan[tl][ti])) continue;
      const other = plan[tl][ti];
      if (other === kind) continue;
      plan[cl][ci] = other;
      plan[tl][ti] = kind;
      // The vacated source endpoint takes `other`; it must end clean outright
      // (no chaining on the side we are trying to settle), and neither endpoint
      // may break the column rule.
      const srcClean =
        !conflictsAt(plan, cl, ci, other) &&
        !columnConflictsAt(plan, cl, ci, other) &&
        !columnConflictsAt(plan, tl, ti, kind);
      if (srcClean && clearEdgeByChaining(plan, tl, ti, frozen)) {
        frozen.delete(srcKey);
        return true;
      }
      plan[cl][ci] = kind;
      plan[tl][ti] = other;
    }
  }
  frozen.delete(srcKey);
  return false;
}

/**
 * Make the node now sitting at (l, idx) satisfy the edge rule, recursively
 * relocating any movable same-kind neighbour that blocks it. Returns true once
 * no same-kind neighbour remains (trivially true when there were none).
 */
function clearEdgeByChaining(
  plan: SlotKind[][],
  l: number,
  idx: number,
  frozen: Set<string>,
): boolean {
  const ak = adjacencyKind(plan[l][idx]);
  if (ak === null) return true;
  const selfKey = `${l},${idx}`;
  frozen.add(selfKey);
  for (const [nl, ni] of neighborPositions(plan, l, idx)) {
    if (adjacencyKind(plan[nl][ni]) !== ak) continue;
    if (frozen.has(`${nl},${ni}`) || !MOVABLE_SLOTS.has(plan[nl][ni]) || !relocateSpecial(plan, nl, ni, frozen)) {
      frozen.delete(selfKey);
      return false;
    }
  }
  frozen.delete(selfKey);
  return !conflictsAt(plan, l, idx, plan[l][idx]);
}

/**
 * One sweep of the edge rule: for every edge A→B in the column DAG, A and B
 * must not be the same non-combat kind (fights exempt). On a violation,
 * relocates the movable endpoint onto a plain-combat slot (preserving the mix).
 * The intel beat is fixed in place, so a conflict against it is resolved by
 * moving the offending upstream event instead. Returns whether anything moved.
 */
function dedupeAdjacentNonCombatPass(plan: SlotKind[][]): boolean {
  let changed = false;
  for (let l = 0; l < plan.length - 1; l++) {
    const edges = layerEdges(plan[l].length, plan[l + 1].length);
    for (let i = 0; i < plan[l].length; i++) {
      const ki = adjacencyKind(plan[l][i]);
      if (ki === null) continue;
      for (const j of edges[i]) {
        if (adjacencyKind(plan[l + 1][j]) !== ki) continue;
        // Prefer moving the downstream node; if it is the fixed intel beat,
        // move the upstream event instead.
        const moved =
          plan[l + 1][j] === 'intel'
            ? relocateSpecial(plan, l, i)
            : relocateSpecial(plan, l + 1, j) || relocateSpecial(plan, l, i);
        if (moved) changed = true;
      }
    }
  }
  return changed;
}

/**
 * One sweep of the column rule: within a single column, no two nodes may be the
 * same non-combat kind — the parallel choices at a step must differ (two rests
 * side by side is a fake choice). Combat is exempt (a column may hold several
 * fights/elites). On a duplicate, relocates the second occurrence onto a movable
 * slot elsewhere. Returns whether anything moved.
 */
function dedupeSameColumnNonCombatPass(plan: SlotKind[][]): boolean {
  let changed = false;
  for (let l = 0; l < plan.length; l++) {
    const seen = new Set<SlotKind>();
    for (let i = 0; i < plan[l].length; i++) {
      const k = adjacencyKind(plan[l][i]);
      if (k === null) continue;
      if (!seen.has(k)) {
        seen.add(k);
        continue;
      }
      if (relocateSpecial(plan, l, i)) {
        // The swapped-in kind may itself now collide; rescan this column.
        changed = true;
        seen.clear();
        i = -1;
      }
    }
  }
  return changed;
}

/**
 * Enforce both room-sequencing rules together until the layout is stable: no
 * two same-kind non-combat rooms back-to-back along an edge (#348), and no two
 * same-kind non-combat rooms sharing a column (the parallel-choice complement).
 * Each successful relocation passes both checks at both endpoints, so it removes
 * one violation and introduces neither kind — the two passes converge jointly
 * and the bounded sweep always terminates.
 */
function dedupeRoomKinds(plan: SlotKind[][]): void {
  for (let pass = 0; pass < plan.length * 8; pass++) {
    const edgeChanged = dedupeAdjacentNonCombatPass(plan);
    const columnChanged = dedupeSameColumnNonCombatPass(plan);
    if (!edgeChanged && !columnChanged) break;
  }
  // The pairwise-swap heuristic above is fast but incomplete: a few tight
  // layouts (e.g. two events boxed between a shrine column and the event-kind
  // intel beat) need a multi-room permutation it can't reach by local swaps. A
  // valid arrangement always exists — combat slots are free landing spots — so
  // fall back to an exact placement search whenever a conflict survives.
  if (hasNonCombatConflict(plan)) resolveRoomKindsBySearch(plan);
}

/**
 * The worst (largest) fights-to-recovery over the plan's layered DAG: for every
 * slot, the fewest fights the best forward route passes before a rest or the boss
 * (combat/elite cost 1, everything else 0), maximised across all slots. Mirrors
 * the test's metric exactly — it walks the same layerEdges fan — so it sees real
 * edge reachability, not just column distance, which the column heuristic can't.
 */
function worstFightsToRecovery(plan: SlotKind[][]): number {
  const f = plan.map((col) => col.map(() => Infinity as number));
  let worst = 0;
  for (let l = plan.length - 1; l >= 0; l--) {
    const edges = l < plan.length - 1 ? layerEdges(plan[l].length, plan[l + 1].length) : null;
    for (let i = 0; i < plan[l].length; i++) {
      const k = plan[l][i];
      if (k === 'rest' || k === 'boss') {
        f[l][i] = 0;
        continue;
      }
      const cost = COMBAT_SLOTS.has(k) ? 1 : 0;
      let best = Infinity;
      if (edges) for (const j of edges[i]) best = Math.min(best, f[l + 1][j]);
      f[l][i] = best === Infinity ? cost : cost + best;
      if (f[l][i] > worst) worst = f[l][i];
    }
  }
  return worst;
}

/** True if any room shares its non-combat kind with a column-mate or edge neighbour. */
function hasNonCombatConflict(plan: SlotKind[][]): boolean {
  for (let l = 0; l < plan.length; l++) {
    for (let i = 0; i < plan[l].length; i++) {
      const k = plan[l][i];
      if (conflictsAt(plan, l, i, k) || columnConflictsAt(plan, l, i, k)) return true;
    }
  }
  return false;
}

/**
 * Exact placement search for the room-sequencing rules: re-place every movable
 * room (combat fills + the non-combat specials, including rests) into the movable
 * slots so no two same-kind non-combat rooms share a column or an edge. Fixed
 * nodes (warmup, the one-per-column elites, intel, boss) stay put and constrain
 * the search. Column widths and the edge fan are untouched, so reachability and
 * the alternate-route guarantee are preserved — only which slot holds which kind
 * changes. Plans are tiny (≤ ~20 nodes, a handful of specials), so the bounded
 * backtrack is cheap. Combat fills collapse to a single kind for the search and
 * are written back as `mid` (the grading is cosmetic and this path is rare).
 *
 * Four callers, via SearchConstraints: the dedupe fallback (no constraints, rests
 * free to land anywhere clean); the rest-cadence fallback (`restColumns` pins
 * rests to the cadence columns — one per column, since the multiset holds exactly
 * that many rests and the column rule bars two in one column); the
 * combat-per-column fallback (pins rests to their settled cadence columns AND sets
 * `requireCombatPerColumn` so every middle column ends with a fight); and the
 * recovery repair (`requireRecovery` + optional `extraRests`, rests free to move
 * to an edge-reachable slot). Returns whether a full arrangement was found; on
 * failure the plan is left untouched, so a caller can try the next candidate.
 */
interface SearchConstraints {
  /** Rests may land only in these columns (cadence pinning). */
  restColumns?: ReadonlySet<number>;
  /** Every middle column must end with a fight (no all-non-combat step). */
  requireCombatPerColumn?: boolean;
  /**
   * Rests must end ≥ REST_MIN_SPACING columns apart AND the ACTUAL layered-DAG
   * fights-to-recovery must be ≤ REST_MAX_GAP from every node — a stronger,
   * edge-aware check than the column heuristic, used to repair the rare map where
   * a lone rest sits on a branch a shallow node can't route to.
   */
  requireRecovery?: boolean;
  /** Convert this many combat fills into extra rests before placing (repair escalation). */
  extraRests?: number;
}

function resolveRoomKindsBySearch(
  plan: SlotKind[][],
  {
    restColumns,
    requireCombatPerColumn = false,
    requireRecovery = false,
    extraRests = 0,
  }: SearchConstraints = {},
): boolean {
  const positions: [number, number][] = [];
  plan.forEach((col, l) => col.forEach((_, i) => positions.push([l, i])));
  const indexOf = new Map<string, number>();
  positions.forEach(([l, i], idx) => indexOf.set(`${l},${i}`, idx));

  // Every position that shares a column or an edge with this one — the full set
  // a placed kind must differ from. Depends only on the (fixed) structure.
  const related: number[][] = positions.map(([l, i]) => {
    const set = new Set<number>();
    for (let j = 0; j < plan[l].length; j++) if (j !== i) set.add(indexOf.get(`${l},${j}`)!);
    for (const [nl, ni] of neighborPositions(plan, l, i)) set.add(indexOf.get(`${nl},${ni}`)!);
    return [...set];
  });

  const movable = positions
    .map((_, idx) => idx)
    .filter((idx) => MOVABLE_SLOTS.has(plan[positions[idx][0]][positions[idx][1]]));

  // Multiset of kinds to place; collapse the two combat fills into `mid`.
  const remaining = new Map<SlotKind, number>();
  for (const idx of movable) {
    const raw = plan[positions[idx][0]][positions[idx][1]];
    const k: SlotKind = raw === 'earlyMid' ? 'mid' : raw;
    remaining.set(k, (remaining.get(k) ?? 0) + 1);
  }
  // Repair escalation: trade combat fills for extra rests so a map whose recovery
  // can't be met by relocating the existing rests alone still resolves.
  if (extraRests > 0) {
    const mids = remaining.get('mid') ?? 0;
    if (mids < extraRests) return false;
    remaining.set('mid', mids - extraRests);
    remaining.set('rest', (remaining.get('rest') ?? 0) + extraRests);
  }

  // Working assignment: fixed nodes keep their kind, movable start empty.
  const assign: (SlotKind | null)[] = positions.map(([l, i]) =>
    MOVABLE_SLOTS.has(plan[l][i]) ? null : plan[l][i],
  );
  const fits = (idx: number, kind: SlotKind): boolean => {
    // Cadence: rests may only land in the requested columns.
    if (kind === 'rest' && restColumns && !restColumns.has(positions[idx][0])) return false;
    const ak = adjacencyKind(kind);
    if (ak === null) return true;
    return !related[idx].some((r) => assign[r] !== null && adjacencyKind(assign[r]!) === ak);
  };

  // Every middle column (plan[1 .. length-3]) carries a combat in the final
  // assignment — the no-all-non-combat-column guarantee, checked once the
  // multiset is fully placed. Fixed elites already satisfy their column.
  const everyMiddleColumnHasFight = (): boolean => {
    for (let l = 1; l <= plan.length - 3; l++) {
      const hasFight = plan[l].some((_, i) => {
        const a = assign[indexOf.get(`${l},${i}`)!];
        return a !== null && COMBAT_SLOTS.has(a);
      });
      if (!hasFight) return false;
    }
    return true;
  };

  // Rests spaced ≥ REST_MIN_SPACING apart and the actual layered-DAG recovery
  // within REST_MAX_GAP from every node, validated on the fully-assigned map.
  const restsSpacedAndRecovered = (): boolean => {
    const restCols: number[] = [];
    for (let l = 1; l <= plan.length - 3; l++) {
      if (plan[l].some((_, i) => assign[indexOf.get(`${l},${i}`)!] === 'rest')) restCols.push(l);
    }
    for (let k = 1; k < restCols.length; k++) {
      if (restCols[k] - restCols[k - 1] < REST_MIN_SPACING) return false;
    }
    const assigned: SlotKind[][] = plan.map((col, l) =>
      col.map((_, i) => assign[indexOf.get(`${l},${i}`)!]!),
    );
    return worstFightsToRecovery(assigned) <= REST_MAX_GAP;
  };

  const place = (t: number): boolean => {
    if (t === movable.length) {
      if (requireCombatPerColumn && !everyMiddleColumnHasFight()) return false;
      if (requireRecovery && !restsSpacedAndRecovered()) return false;
      return true;
    }
    const idx = movable[t];
    for (const [kind, count] of remaining) {
      if (count <= 0 || !fits(idx, kind)) continue;
      assign[idx] = kind;
      remaining.set(kind, count - 1);
      if (place(t + 1)) return true;
      remaining.set(kind, count);
      assign[idx] = null;
    }
    return false;
  };

  if (!place(0)) return false; // leave the plan untouched on failure
  for (const idx of movable) plan[positions[idx][0]][positions[idx][1]] = assign[idx]!;
  return true;
}

/**
 * Split `total` middle slots into columns, each at least FORK_MIN_WIDTH wide and
 * at most COLUMN_MAX_WIDTH, summing exactly to `total`. The minimum-2 floor is
 * the alternate-route guarantee: no middle column is ever a single forced node.
 * Column count is rolled within the bounds that keep the floor satisfiable, then
 * the surplus over the floor is sprinkled across random columns.
 */
function rollColumnWidths(rng: Rng, total: number): number[] {
  const minCols = Math.max(1, Math.ceil(total / COLUMN_MAX_WIDTH));
  const maxCols = Math.max(1, Math.floor(total / FORK_MIN_WIDTH));
  const cols = roll(rng, minCols, maxCols);
  const widths = new Array<number>(cols).fill(FORK_MIN_WIDTH);
  let extra = total - FORK_MIN_WIDTH * cols;
  const order = [...widths.keys()];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (const c of order) {
    if (extra <= 0) break;
    const add = Math.min(COLUMN_MAX_WIDTH - widths[c], extra);
    widths[c] += add;
    extra -= add;
  }
  return widths;
}

/**
 * Move any surplus elite past the first in a column onto a plain combat slot in
 * an elite-free column, so no column holds more than one elite. Preserves the
 * total elite and combat counts — only swaps which slot is which.
 */
function spreadElites(columns: SlotKind[][]): void {
  const hasElite = (col: SlotKind[]): boolean => col.some((s) => s === 'elite');
  for (const col of columns) {
    while (col.filter((s) => s === 'elite').length > 1) {
      const surplusIdx = col.indexOf('elite', col.indexOf('elite') + 1);
      const target = columns.find(
        (c) => c !== col && !hasElite(c) && c.some((s) => s === 'earlyMid' || s === 'mid'),
      );
      if (!target) break;
      const slotIdx = target.findIndex((s) => s === 'earlyMid' || s === 'mid');
      col[surplusIdx] = target[slotIdx];
      target[slotIdx] = 'elite';
    }
  }
}

/**
 * Place the special beats into `n` flat middle slots (slot 0 sits just after
 * the entry, slot n-1 just before intel), then fill the rest with fights graded
 * by position: early slots draw the early-mid pool, later slots the mid pool.
 * Each beat reserves a slot inside a position window so the difficulty ramp
 * roughly holds; a full window falls back to any open slot so the whole budget
 * always lands (n is sized to leave plenty of room).
 */
function assignSlotKinds(rng: Rng, n: number, budget: SlotBudget): SlotKind[] {
  const slots: (SlotKind | null)[] = new Array(n).fill(null);

  const reserve = (loFrac: number, hiFrac: number, kind: SlotKind): void => {
    const lo = Math.floor(loFrac * n);
    const hi = Math.min(n - 1, Math.max(lo, Math.ceil(hiFrac * n) - 1));
    const free: number[] = [];
    for (let i = lo; i <= hi; i++) if (slots[i] === null) free.push(i);
    if (free.length === 0) for (let i = 0; i < n; i++) if (slots[i] === null) free.push(i);
    if (free.length === 0) return;
    slots[free[Math.floor(rng.next() * free.length)]] = kind;
  };

  for (let k = 0; k < budget.eliteCount; k++) reserve(0.55, 1, 'elite');
  for (let k = 0; k < budget.shopCount; k++) reserve(0.4, 0.95, 'shop');
  for (let k = 0; k < budget.shrineCount; k++) reserve(k === 0 ? 0 : 0.45, k === 0 ? 0.55 : 1, 'shrine');
  for (let k = 0; k < budget.restCount; k++) reserve(0.2, 0.85, 'rest');
  for (let k = 0; k < budget.eventCount; k++) reserve(0.1, 0.9, 'event');

  for (let i = 0; i < n; i++) {
    if (slots[i] === null) slots[i] = i / n < 0.45 ? 'earlyMid' : 'mid';
  }
  return slots as SlotKind[];
}

interface RoomFlavor {
  title: string;
  flavorText: string;
}

function shrineRoom(id: string, f: RoomFlavor): RoomSpec {
  return { id, kind: 'shrine', title: f.title, flavorText: f.flavorText };
}

function restRoomNode(id: string, f: RoomFlavor): RoomSpec {
  return { id, kind: 'rest', title: f.title, flavorText: f.flavorText, restType: 'short' };
}

function shopRoom(id: string, f: RoomFlavor): RoomSpec {
  return { id, kind: 'shop', title: f.title, flavorText: f.flavorText };
}

/**
 * Elite node: a tougher pull from the chapter's ELITE pool, sweetened with extra
 * coin so the detour reads as risk-for-reward on the map. Spawns like ordinary
 * combat (no boss mechanic), just harder and richer.
 */
function eliteRoom(id: string, e: EncounterEntry, chapter: number): RoomSpec {
  // Ascendant elites carry a fixed endgame stat block; normalize it (and its
  // reward) to the chapter they landed in. Normal elites: scale = 1 (untouched).
  const scale = e.scaleToChapter ? ascendantChapterScale(chapter) : 1;
  const monsters =
    scale === 1
      ? e.monsters
      : e.monsters.map((m) => ({ ...m, statMult: (m.statMult ?? 1) * scale }));
  return {
    id,
    kind: 'elite',
    title: e.title,
    flavorText: e.flavorText,
    monsters,
    xpReward: Math.round(e.xpReward * scale),
    goldReward: Math.round((e.goldReward ?? 0) * scale) + 20 + chapter * 10,
  };
}

function campNode(id: string, chapter: number, f: RoomFlavor): RoomSpec {
  return { id, kind: 'camp', title: f.title, flavorText: f.flavorText, chapter };
}

function bossRoomNode(id: string, content: ChapterContent): RoomSpec {
  return {
    id,
    kind: 'boss',
    title: content.boss.title,
    flavorText: content.boss.flavorText,
    monsters: [{ defId: content.bossDefId, count: 1 }],
    xpReward: content.boss.xpReward,
    ...(content.boss.goldReward !== undefined ? { goldReward: content.boss.goldReward } : {}),
  };
}

/**
 * Wire two adjacent map columns into a forward-fanning DAG. Each prev node
 * connects to its aligned next node and one neighbour, so paths fan out without
 * crossing (Slay-the-Spire style); a coverage pass guarantees every next node is
 * reachable and the column stays fully connected to the boss.
 *
 * Whenever the next column has 2+ nodes, every prev node gets two distinct
 * targets (the last node fans left instead of right), so no node ever offers a
 * single forced step except at the intel→boss convergence (width 1). Combined
 * with the at-most-one-elite-per-column rule, that means at least one of a prev
 * node's targets is always a selectable (non-locked) node — a locked elite can
 * never be the only way forward.
 */
function wireLayers(prev: RoomSpec[], next: RoomSpec[]): void {
  const targets = layerEdges(prev.length, next.length);
  for (let i = 0; i < prev.length; i++) {
    prev[i].next = targets[i].map((t) => next[t].id);
  }
}

interface ChapterContent {
  chapter: number;
  prefix: string;
  pools: {
    warmup: EncounterEntry[];
    earlyMid: EncounterEntry[];
    mid: EncounterEntry[];
    elite: EncounterEntry[];
  };
  shrines: RoomFlavor[];
  rests: RoomFlavor[];
  shop: RoomFlavor;
  bossDefId: string;
  boss: { title: string; flavorText: string; xpReward: number; goldReward?: number };
}

/**
 * Build one chapter's branching node graph: roll a fresh layout for the chapter
 * (column count, widths, kind placement), draw exactly as many distinct combat
 * compositions per tier as the layout calls for (so a chapter never repeats a
 * fight unless its pool is exhausted), set `layer`/`chapter` for the map, then
 * wire the columns into a forward-fanning DAG. The boss's outgoing edge is left
 * for the caller to point at the camp (or terminal for the final chapter).
 * Returned flat in chapter-major, column-minor order.
 */
function buildChapterNodes(
  rng: Rng,
  moodRng: Rng,
  content: ChapterContent,
  nextEvent: (id: string, chapter: number) => RoomSpec,
  elitesEnabled = true,
  ascension = 0,
): RoomSpec[] {
  const plan = generateChapterPlan(rng);
  const slotCount = (kind: SlotKind): number =>
    plan.reduce((sum, col) => sum + col.filter((s) => s === kind).length, 0);

  const warmupQ = pickN(rng, content.pools.warmup, slotCount('warmup'));
  const emQ = pickN(rng, content.pools.earlyMid, slotCount('earlyMid'));
  const eliteSlots = slotCount('elite');
  const midQ = pickN(rng, content.pools.mid, slotCount('mid'));
  // At Ascension ≥ 2 the ascendant horrors are mixed INTO the chapter's own elite
  // pool (augment, never replace), so an elite detour can now field a tougher,
  // chapter-agnostic threat — ascension changes what you fight, not just its HP.
  const elitePool = ascensionEliteVariants(ascension)
    ? [...content.pools.elite, ...ASCENDANT_ELITE_POOL]
    : content.pools.elite;
  // Elite slots are always laid out and filled; when the elite-reveal unlock has
  // not fired for this soul they render greyed (locked) rather than vanishing or
  // being swapped for another room type. The map is byte-identical either way —
  // only the `locked` flag differs — so the route never silently reshapes.
  const eliteQ = pickN(rng, elitePool, eliteSlots);
  // Ascension dungeon twists ride a fraction of the routed combat rooms only at
  // Ascension >= 4. The roll consumes RNG only when twists are live, so low-
  // ascension maps draw the exact same stream they always did.
  const twistsLive = ascensionDungeonTwists(ascension);
  // A chapter holds one shrine and one or two rests, so the first one met has to
  // be drawn: counting from zero left every chapter's second altar unseen.
  let shrineI = roll(moodRng, 0, content.shrines.length - 1);
  let restI = roll(moodRng, 0, content.rests.length - 1);

  const layers: RoomSpec[][] = plan.map((slots, layer) =>
    slots.map((slot, slotIdx) => {
      const id = `${content.prefix}-l${layer}-s${slotIdx}`;
      let node: RoomSpec;
      switch (slot) {
        case 'warmup':
          node = combatRoom(id, warmupQ.shift()!);
          break;
        case 'earlyMid':
          node = combatRoom(id, emQ.shift()!);
          break;
        case 'mid':
          node = combatRoom(id, midQ.shift()!);
          break;
        case 'elite':
          node = eliteRoom(id, eliteQ.shift()!, content.chapter);
          if (!elitesEnabled) node.locked = true;
          break;
        case 'shop':
          node = shopRoom(id, content.shop);
          break;
        case 'rest':
          node = restRoomNode(id, content.rests[restI++ % content.rests.length]);
          break;
        case 'shrine':
          node = shrineRoom(id, content.shrines[shrineI++ % content.shrines.length]);
          break;
        case 'event':
          node = nextEvent(id, content.chapter);
          break;
        case 'intel':
          node = intelRoomFor(id, content.bossDefId);
          break;
        case 'boss':
          node = bossRoomNode(id, content);
          break;
        default:
          throw new Error(`Unknown slot kind: ${slot as string}`);
      }
      node.layer = layer;
      node.chapter = content.chapter;
      // Twist the routed mid-road fights (not the warmup opener, elites or the
      // boss), so a chapter holds a few telegraphed hazard rooms.
      if (twistsLive && (slot === 'earlyMid' || slot === 'mid')) {
        const twistId = rollRoomTwist(rng);
        if (twistId) node.twistId = twistId;
      }
      return node;
    }),
  );

  for (let l = 0; l < layers.length - 1; l++) wireLayers(layers[l], layers[l + 1]);
  return layers.flat();
}

// ── Per-chapter content: pools + map flavor reused from the chapter delves ──

const GODWAKE_CHAPTERS: ChapterContent[] = [
  {
    chapter: 1,
    prefix: 'c1',
    pools: {
      warmup: WARMUP_POOL,
      earlyMid: EARLY_MID_POOL,
      mid: MID_POOL,
      elite: ELITE_POOL,
    },
    shrines: [
      {
        title: 'The Forgotten Altar',
        flavorText:
          'Somebody still lights candles for the gods down here. Say a prayer. One of them might be listening.',
      },
      {
        title: "The Prisoners' Saint",
        flavorText:
          'The prisoners carved this saint out of the wall with a spoon. It took them years, and some god was watching.',
      },
    ],
    rests: [
      {
        title: 'A Patch of Daylight',
        flavorText:
          "There's a hole in the roof, with real sunlight coming through. The guards never look in here, so sit down for a bit.",
      },
      {
        title: 'The Fallen Roof',
        flavorText:
          'The roof came down behind you and blocked the passage. Nobody can get at you in here for a while.',
      },
    ],
    shop: {
      title: "The Prisoner's Shop",
      flavorText:
        'One of the prisoners runs a shop, and the guards take a cut. Everything on the counter belonged to somebody who died here.',
    },
    bossDefId: 'duergar-ilyich',
    boss: {
      title: "Karzok's Hall",
      flavorText:
        'Karzok the slaver is sitting in front of the only stair out. "Another one of his pets," he says. "This one walks."',
      xpReward: 250,
    },
  },
  {
    chapter: 2,
    prefix: 'c2',
    pools: {
      warmup: ATH_WARMUP_POOL,
      earlyMid: ATH_EARLY_MID_POOL,
      mid: ATH_MID_POOL,
      elite: ATH_ELITE_POOL,
    },
    shrines: [
      {
        title: "Pecunia's Shrine",
        flavorText:
          'Pecunia is the goddess of money, and this is her city. Once in a while, even she gives something away.',
      },
      {
        title: "Atlas's Corner",
        flavorText:
          "Atlas weeps for everyone in chains, so he isn't popular here. Somebody lights his candles every night all the same.",
      },
    ],
    rests: [
      {
        title: 'The Bronze Lion',
        flavorText:
          'The innkeeper sees the marks on your wrists and asks no questions. She brings you soup and a chair by the back door.',
      },
      {
        title: "The Notary's House",
        flavorText:
          'The notary left town in a hurry and forgot to lock up. His bed is narrow, but the door bolts from the inside.',
      },
    ],
    shop: {
      title: 'The Market Stall',
      flavorText:
        'This man buys from the slavers and sells to anyone. He looks at your purse before he looks at you.',
    },
    bossDefId: 'athkatla-magistrate',
    boss: {
      title: "The Magistrate's Court",
      flavorText:
        'The man who signed your sale is sitting at the bench. "You\'re not on today\'s list," he says, and writes you in.',
      xpReward: 700,
      goldReward: 80,
    },
  },
  {
    chapter: 3,
    prefix: 'c3',
    pools: {
      warmup: SPH_WARMUP_POOL,
      earlyMid: SPH_EARLY_MID_POOL,
      mid: SPH_MID_POOL,
      elite: SPH_ELITE_POOL,
    },
    shrines: [
      {
        title: 'The Hidden Altar',
        flavorText:
          "The patients keep an altar to Hecate, goddess of magic, behind a bookcase. The wardens don't read, so it's safe.",
      },
      {
        title: 'The Red Knot',
        flavorText:
          'Someone paints the red knot of Atlas, the crying god, on this wall every night. The wardens scrub it off every morning.',
      },
    ],
    rests: [
      {
        title: 'The Exercise Yard',
        flavorText:
          "Nobody has been out here since the last riot. There's a bench, and you can hear the sea.",
      },
      {
        title: 'The Old Garden',
        flavorText:
          "The wardens can't see this corner from the tower. Somebody has hidden half a loaf of bread under the bench.",
      },
    ],
    shop: {
      title: 'Confiscated Goods',
      flavorText:
        "A crooked warden sells what they took from the patients. He doesn't give receipts.",
    },
    bossDefId: 'asylum-director',
    boss: {
      title: "The Director's Office",
      flavorText:
        'These shelves are full of notes on people like you. "Hold still," the Director says, and opens a new page.',
      xpReward: 1100,
      goldReward: 140,
    },
  },
  {
    chapter: 4,
    prefix: 'c4',
    pools: {
      warmup: UN_WARMUP_POOL,
      earlyMid: UN_EARLY_MID_POOL,
      mid: UN_MID_POOL,
      elite: UN_ELITE_POOL,
    },
    shrines: [
      {
        title: 'The Chalk Moon',
        flavorText:
          'Praying to Selene, the moon, is forbidden down here. Somebody drew her in chalk anyway, and the chalk is glowing.',
      },
      {
        title: "The Slaves' Candle",
        flavorText:
          'The slaves have kept one candle lit for the moon for thirty years. The drow have never found it.',
      },
    ],
    rests: [
      {
        title: 'The Mushroom Lake',
        flavorText:
          "The mushrooms give just enough light to see by. The drow don't come to this lake, because the fish bite.",
      },
      {
        title: 'The Empty Camp',
        flavorText:
          'Slaves used to sleep on this shore. The straw is still here, but nobody comes to count the beds.',
      },
    ],
    shop: {
      title: "The Smuggler's Stall",
      flavorText:
        'A gray dwarf sells goods from the surface. The priestesses would burn him for it, so he talks fast.',
    },
    bossDefId: 'drow-matron-mother',
    boss: {
      title: 'The Spider Throne',
      flavorText:
        'The Matron Mother doesn\'t get up. "I can smell the dead god in you," she says. "Arachne will want a taste."',
      xpReward: 1650,
      goldReward: 220,
    },
  },
  {
    chapter: 5,
    prefix: 'c5',
    pools: {
      warmup: GW_WARMUP_POOL,
      earlyMid: GW_EARLY_MID_POOL,
      mid: GW_MID_POOL,
      elite: GW_ELITE_POOL,
    },
    shrines: [
      {
        title: 'The First Light',
        flavorText:
          "There's a jar on the altar with the world's first sunrise in it. It's gone cold, but it still works.",
      },
      {
        title: 'The Pocket God',
        flavorText:
          'A pilgrim carried a small, kind god up here in his pocket. He left it for whoever came next.',
      },
    ],
    rests: [
      {
        title: 'The Candle Field',
        flavorText:
          'Everyone who comes this way lights a candle with their name on it. You find yours three times.',
      },
      {
        title: 'The Stone Hand',
        flavorText:
          "One of the god's stone hands has fallen here. You can sleep in the palm, out of the light.",
      },
    ],
    shop: {
      title: 'Lost Property',
      flavorText:
        'An old pilgrim sells whatever the dead left behind on the climb. Some of it might have been yours.',
    },
    bossDefId: 'hollow-dawn',
    boss: {
      title: 'Where Morning Stopped',
      flavorText:
        'The dying god says your first name, the one you\'ve forgotten. "You again," it says. "Stay. I\'m so tired of mornings."',
      xpReward: 2000,
      goldReward: 280,
    },
  },
  // Ch6 · Beyond the Godwake — the Loom of Souls, the wheel itself, terminal
  // chapter. All non-combat flavor + the boss ship ready-to-wire in
  // CHAPTER6_FLAVOR; this entry only binds them to the pools.
  {
    chapter: CHAPTER6_FLAVOR.chapter,
    prefix: CHAPTER6_FLAVOR.prefix,
    pools: {
      warmup: LOOM_WARMUP_POOL,
      earlyMid: LOOM_EARLY_MID_POOL,
      mid: LOOM_MID_POOL,
      elite: LOOM_ELITE_POOL,
    },
    shrines: CHAPTER6_FLAVOR.shrines,
    rests: CHAPTER6_FLAVOR.rests,
    shop: CHAPTER6_FLAVOR.shop,
    bossDefId: CHAPTER6_FLAVOR.bossDefId,
    boss: CHAPTER6_FLAVOR.boss,
  },
  // ─── Chapter 7 · The Drowned Archive — the flooded vault of forbidden
  // knowledge that opens the L20 descent toward the captor, sunk below the
  // wheel. All non-combat flavor + the boss ship ready-to-wire in
  // CHAPTER7_FLAVOR; this entry only binds them to the pools. (Append-only:
  // sibling Ch8/Ch9 lanes add their entries after this one — keep-both.)
  {
    chapter: CHAPTER7_FLAVOR.chapter,
    prefix: CHAPTER7_FLAVOR.prefix,
    pools: {
      warmup: ARCHIVE_WARMUP_POOL,
      earlyMid: ARCHIVE_EARLY_MID_POOL,
      mid: ARCHIVE_MID_POOL,
      elite: ARCHIVE_ELITE_POOL,
    },
    shrines: CHAPTER7_FLAVOR.shrines,
    rests: CHAPTER7_FLAVOR.rests,
    shop: CHAPTER7_FLAVOR.shop,
    bossDefId: CHAPTER7_FLAVOR.bossDefId,
    boss: CHAPTER7_FLAVOR.boss,
  },
  // Ch8 · The Ashfall March — the war-burnt waste further down the descent
  // toward the captor, past the drowned archive. All non-combat flavor + the
  // boss ship ready-to-wire in CHAPTER8_FLAVOR; this entry only binds them to
  // the pools. (Sibling Ch9 lane appends after this one — keep-both, no reorder.)
  {
    chapter: CHAPTER8_FLAVOR.chapter,
    prefix: CHAPTER8_FLAVOR.prefix,
    pools: {
      warmup: ASH_WARMUP_POOL,
      earlyMid: ASH_EARLY_MID_POOL,
      mid: ASH_MID_POOL,
      elite: ASH_ELITE_POOL,
    },
    shrines: CHAPTER8_FLAVOR.shrines,
    rests: CHAPTER8_FLAVOR.rests,
    shop: CHAPTER8_FLAVOR.shop,
    bossDefId: CHAPTER8_FLAVOR.bossDefId,
    boss: CHAPTER8_FLAVOR.boss,
  },
  // Ch9 · The Court of Masks — the captor's fallen seat of liars and illusions,
  // deeper still on the descent: a ruined hall where nothing wears its true face.
  // All non-combat flavor + the boss ship ready-to-wire in CHAPTER9_FLAVOR; this
  // entry only binds them to the pools.
  {
    chapter: CHAPTER9_FLAVOR.chapter,
    prefix: CHAPTER9_FLAVOR.prefix,
    pools: {
      warmup: MASK_WARMUP_POOL,
      earlyMid: MASK_EARLY_MID_POOL,
      mid: MASK_MID_POOL,
      elite: MASK_ELITE_POOL,
    },
    shrines: CHAPTER9_FLAVOR.shrines,
    rests: CHAPTER9_FLAVOR.rests,
    shop: CHAPTER9_FLAVOR.shop,
    bossDefId: CHAPTER9_FLAVOR.bossDefId,
    boss: CHAPTER9_FLAVOR.boss,
  },
  // Ch10 · Tor Maladin — the hidden elven city stormed and burning as the
  // player climbs it toward the Tree of Life; Velnaris's green dragon guards the
  // last stair. All non-combat flavor + the boss ship in CHAPTER10_FLAVOR.
  {
    chapter: CHAPTER10_FLAVOR.chapter,
    prefix: CHAPTER10_FLAVOR.prefix,
    pools: {
      warmup: SULD_WARMUP_POOL,
      earlyMid: SULD_EARLY_MID_POOL,
      mid: SULD_MID_POOL,
      elite: SULD_ELITE_POOL,
    },
    shrines: CHAPTER10_FLAVOR.shrines,
    rests: CHAPTER10_FLAVOR.rests,
    shop: CHAPTER10_FLAVOR.shop,
    bossDefId: CHAPTER10_FLAVOR.bossDefId,
    boss: CHAPTER10_FLAVOR.boss,
  },
  // Ch11 · The Trials of the Pit — Velnaris's hells, each trial a sin made flesh,
  // ending in the captor himself (the SoA climax). Flavor + boss in CHAPTER11_FLAVOR.
  {
    chapter: CHAPTER11_FLAVOR.chapter,
    prefix: CHAPTER11_FLAVOR.prefix,
    pools: {
      warmup: PIT_WARMUP_POOL,
      earlyMid: PIT_EARLY_MID_POOL,
      mid: PIT_MID_POOL,
      elite: PIT_ELITE_POOL,
    },
    shrines: CHAPTER11_FLAVOR.shrines,
    rests: CHAPTER11_FLAVOR.rests,
    shop: CHAPTER11_FLAVOR.shop,
    bossDefId: CHAPTER11_FLAVOR.bossDefId,
    boss: CHAPTER11_FLAVOR.boss,
  },
  // Ch12 · The Siege of Karthen — ToB opens: the besieged city and the
  // fire-giant warlord Hargan-Vor whose heart is hidden away. Flavor + boss in
  // CHAPTER12_FLAVOR.
  {
    chapter: CHAPTER12_FLAVOR.chapter,
    prefix: CHAPTER12_FLAVOR.prefix,
    pools: {
      warmup: SARA_WARMUP_POOL,
      earlyMid: SARA_EARLY_MID_POOL,
      mid: SARA_MID_POOL,
      elite: SARA_ELITE_POOL,
    },
    shrines: CHAPTER12_FLAVOR.shrines,
    rests: CHAPTER12_FLAVOR.rests,
    shop: CHAPTER12_FLAVOR.shop,
    bossDefId: CHAPTER12_FLAVOR.bossDefId,
    boss: CHAPTER12_FLAVOR.boss,
  },
  // Ch13 · The Last of the Five — Szendra's Enclave and Korvazel's Lair, the last
  // Slainkin lords before the throne. Flavor + boss in CHAPTER13_FLAVOR.
  {
    chapter: CHAPTER13_FLAVOR.chapter,
    prefix: CHAPTER13_FLAVOR.prefix,
    pools: {
      warmup: FIVE_WARMUP_POOL,
      earlyMid: FIVE_EARLY_MID_POOL,
      mid: FIVE_MID_POOL,
      elite: FIVE_ELITE_POOL,
    },
    shrines: CHAPTER13_FLAVOR.shrines,
    rests: CHAPTER13_FLAVOR.rests,
    shop: CHAPTER13_FLAVOR.shop,
    bossDefId: CHAPTER13_FLAVOR.bossDefId,
    boss: CHAPTER13_FLAVOR.boss,
  },
  // Ch14 · The Throne of the Slain God — the finale: the Threshold throne and
  // Maevra, the biggest statblock in the game. The final chapter of the chain;
  // its boss room is left terminal by the stitcher below. Flavor + boss in
  // CHAPTER14_FLAVOR.
  {
    chapter: CHAPTER14_FLAVOR.chapter,
    prefix: CHAPTER14_FLAVOR.prefix,
    pools: {
      warmup: THRONE_WARMUP_POOL,
      earlyMid: THRONE_EARLY_MID_POOL,
      mid: THRONE_MID_POOL,
      elite: THRONE_ELITE_POOL,
    },
    shrines: CHAPTER14_FLAVOR.shrines,
    rests: CHAPTER14_FLAVOR.rests,
    shop: CHAPTER14_FLAVOR.shop,
    bossDefId: CHAPTER14_FLAVOR.bossDefId,
    boss: CHAPTER14_FLAVOR.boss,
  },
];

/**
 * Chapter-count constants, re-exported for consumers that import them from the
 * delve barrel. TOTAL_CHAPTERS (14) is the full NG+ chain to Maevra;
 * BASE_GAME_CHAPTERS (11) is where the base game ends, on Velnaris. finishDelve
 * fires the win against the delve's OWN chapterCount, not these globals.
 */
export { TOTAL_CHAPTERS, BASE_GAME_CHAPTERS };

export interface MonsterHome {
  chapter: number;
  kind: 'combat' | 'elite' | 'boss';
}

/** Every ordinary fight a chapter can draw: no elites, no boss. */
export function normalFights(chapter: number): EncounterEntry[] {
  const { warmup, earlyMid, mid } = GODWAKE_CHAPTERS[chapter - 1].pools;
  return [...warmup, ...earlyMid, ...mid];
}

/**
 * What a chapter's ordinary fights pay on average, before the enemies' own gold.
 * A fight started by an event has no pay of its own written down, so it uses this.
 */
export function normalFightReward(chapter: number): { goldReward: number; xpReward: number } {
  const fights = normalFights(chapter);
  const average = (pay: (fight: EncounterEntry) => number) =>
    Math.round(fights.reduce((sum, fight) => sum + pay(fight), 0) / fights.length);
  return { goldReward: average((f) => f.goldReward ?? 0), xpReward: average((f) => f.xpReward) };
}

/** The first chapter each creature shows up in, and in which kind of room. */
export function monsterHomes(): Map<string, MonsterHome> {
  const homes = new Map<string, MonsterHome>();
  const add = (id: string, home: MonsterHome) => {
    if (!homes.has(id)) homes.set(id, home);
  };
  for (const { chapter, pools, bossDefId } of GODWAKE_CHAPTERS) {
    add(bossDefId, { chapter, kind: 'boss' });
    for (const e of normalFights(chapter)) for (const m of e.monsters) add(m.defId, { chapter, kind: 'combat' });
    for (const e of pools.elite) for (const m of e.monsters) add(m.defId, { chapter, kind: 'elite' });
  }
  return homes;
}

/** The fires between chapters, in order: number N burns after the boss of chapter N. */
const GODWAKE_CAMPS: RoomFlavor[] = [
  {
    title: 'The Roadside Fire',
    flavorText:
      "You're out, and the sky is still there. A merchant on his way to Stormhaven makes room for you at his fire.",
  },
  {
    title: 'The Night Pier',
    flavorText:
      "The Magistrate is dead, and nobody has found him yet. A boatman will take you to Glassreach once you've had some tea.",
  },
  {
    title: "The Smuggler's Cave",
    flavorText:
      'Your sister is gone. They took her down, toward the drow city. A smuggler shares his fire, and he knows the way.',
  },
  {
    title: 'The Crack of Dawn',
    flavorText:
      "The Matron is dead. An old gnome keeps a fire by a crack full of daylight. He's never seen anyone come back out of it.",
  },
  {
    title: 'Under the Wheel',
    flavorText:
      'The dawn has gone out. Behind it turns the wheel that brings you back each time. An old pilgrim has a fire going underneath.',
  },
  {
    title: 'The Flooded Stair',
    flavorText:
      'The wheel has stopped. A stair runs down from it into black water, and a woman with a lamp is fishing for books.',
  },
  {
    title: 'The Last Wet Stone',
    flavorText:
      'An old soldier is drying his socks where the water ends. He deserted a hundred years ago. He can still hear the drums.',
  },
  {
    title: 'The Broken Mirrors',
    flavorText:
      'Somebody in a hood has lit a fire on the dance floor, among the broken mirrors. The reflection waves at you first.',
  },
  {
    title: 'The Burning Trees',
    flavorText:
      "An elf sits with his bow across his knees and watches his city burn. The man you're after is up there, climbing the Tree.",
  },
  {
    title: 'The Ledge',
    flavorText:
      'You got to the Tree too late, and he killed you there. You wake on a ledge above the Pit. Somebody has left a light on.',
  },
  {
    title: 'The Hill Above Karthen',
    flavorText:
      "The Pit has let you go. On a hill above a burning city, some refugees give you what's left of their soup.",
  },
  {
    title: 'The Fork',
    flavorText:
      'A woman from the Quiet Hand is waiting where the road splits. There are two names left on her list: Szendra and Korvazel.',
  },
  {
    title: 'The Last Fire',
    flavorText:
      'There\'s one door left. "It was Maevra," your sister says across the fire. "She walked us here so she could take the Throne."',
  },
];

/** Called with nothing at all, it builds a soul's very first descent. */
export function createGodwakeDelve(
  optsOrSeed: number | GodwakeDelveOptions = { firstLife: true },
): DelveState {
  const opts: GodwakeDelveOptions =
    typeof optsOrSeed === 'number' ? { seed: optsOrSeed } : optsOrSeed;
  const seed = opts.seed ?? randomSeed();
  const rng = createRng(seed);
  // Its own stream: which altar or alcove you meet must not shift the map a seed draws.
  const moodRng = createRng(~seed);

  // One delve never repeats a narrative beat: the event picker tracks used
  // templates across every chapter filter (eventsForChapter is cumulative).
  const usedEventIds = new Set<string>();
  function nextEvent(id: string, chapter: number): RoomSpec {
    const { room, templateId } = eventRoom(id, rng, chapter, usedEventIds);
    usedEventIds.add(templateId);
    return room;
  }

  const elitesEnabled = opts.elitesEnabled ?? true;
  const ascension = clampAscension(opts.ascension ?? 0);
  // Base run = the Cells→Velnaris arc (11 chapters); New Game+ = the full chain
  // to the Throne (14). Slice chapters AND camps together: the chain needs
  // exactly chapterCount-1 camp seams between bosses or the room graph silently
  // disconnects — the build stays green and only the reachability test catches
  // it (camp-seam invariant).
  const chapterCount = opts.fullChain ? TOTAL_CHAPTERS : BASE_GAME_CHAPTERS;
  const chapters = GODWAKE_CHAPTERS.slice(0, chapterCount).map((c) =>
    buildChapterNodes(rng, moodRng, c, nextEvent, elitesEnabled, ascension),
  );
  const camps = GODWAKE_CAMPS.slice(0, chapterCount - 1).map((f, i) =>
    campNode(`camp-${i + 1}`, i + 1, f),
  );

  // Stitch the chapters together through the camp seams: each chapter boss
  // points at its camp, each camp at the next chapter's entry node. The run's
  // final boss (Velnaris at Ch11 for a base run, Maevra at Ch14 for NG+) is
  // left terminal.
  const rooms: RoomSpec[] = [];
  chapters.forEach((nodes, i) => {
    rooms.push(...nodes);
    if (i < camps.length) {
      const boss = nodes[nodes.length - 1];
      boss.next = [camps[i].id];
      camps[i].next = [chapters[i + 1][0].id];
      rooms.push(camps[i]);
    }
  });

  const entry = rooms[0];
  if (opts.firstLife) {
    entry.monsters = entry.monsters?.map((m) => ({ ...m, statMult: FIRST_FIGHT_MULT }));
  }
  return {
    dungeonName: 'Godwake',
    chapterId: 'godwake',
    seed,
    chapterCount,
    rooms,
    currentRoomIdx: 0,
    currentRoomId: entry.id,
    visitedRoomIds: [entry.id],
    phase: 'in-room',
    roomsCleared: 0,
    goldEarned: 0,
    xpEarned: 0,
    ascensionLevel: ascension,
  };
}

export function currentRoom(state: DelveState): RoomSpec {
  return state.rooms[state.currentRoomIdx];
}

export function isFinalRoom(state: DelveState): boolean {
  return state.currentRoomIdx >= state.rooms.length - 1;
}

/** Look up a node by id. */
export function roomById(state: DelveState, id: string): RoomSpec | undefined {
  return state.rooms.find((r) => r.id === id);
}

/**
 * The nodes reachable by stepping forward from `room`. Empty for a terminal
 * node or a legacy linear delve (which navigates by array index instead).
 */
export function reachableRooms(state: DelveState, room: RoomSpec): RoomSpec[] {
  if (!room.next || room.next.length === 0) return [];
  return room.next
    .map((id) => roomById(state, id))
    .filter((r): r is RoomSpec => r !== undefined);
}

/**
 * Every non-camp node of a chapter, for the route map. Camps are the seams
 * between chapters and render as their own full screen, so they're excluded.
 */
export function chapterMapNodes(state: DelveState, chapter: number): RoomSpec[] {
  return state.rooms.filter((r) => r.chapter === chapter && r.kind !== 'camp');
}
