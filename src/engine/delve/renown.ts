import type { Character } from '../../types/character';
import type { DelveState, RenownBreakdown, RoomSpec } from '../../types/delve';
import { renownSoulMarkMultiplier } from '../character/quirks';
import { getAscensionLevel } from './ascension';

/** Renown granted per successful delve clear (final boss felled). */
export const RENOWN_PER_DELVE_CLEAR = 50;
/**
 * Flat consolation for a failed delve. Deliberately tiny — an early death
 * should pay almost nothing. Real renown comes from PROGRESS (mobs felled,
 * bosses broken, depth reached), not from showing up and dying in room one.
 */
export const RENOWN_PER_DELVE_FAILURE = 3;
/**
 * Progress credit: renown for every monster felled this run. The bread of the
 * payout — a run that actually fought its way deep banks far more than one
 * that died shallow, regardless of the flat floor.
 */
export const RENOWN_PER_MOB_KILLED = 2;
/**
 * Hades-style partial credit: a fat bonus per chapter boss broken. Dying at
 * the Matron's door is worth far more than dying to a goblin in room one — and
 * a boss is worth many trash mobs.
 */
export const RENOWN_PER_CHAPTER_BOSS = 25;
/**
 * Depth credit: renown per room reached this run, paid on BOTH clear and
 * death. Rewards pushing deeper even between bosses, so dying at the Ch2 boss
 * after clearing twenty rooms pays far more than dying in room 1 — fixing the
 * old flat-failure formula where only boss kills moved the needle.
 */
export const RENOWN_PER_ROOM_REACHED = 1;

/** Renown a single cleared room contributes, before run-end multipliers. */
export function roomRenownReward(room: Pick<RoomSpec, 'kind' | 'monsters'>): number {
  const isCombat =
    room.kind === 'combat' || room.kind === 'elite' || room.kind === 'boss';
  if (!isCombat) return 0;
  const mobs = (room.monsters ?? []).reduce((n, m) => n + m.count, 0);
  const bossBonus = room.kind === 'boss' ? RENOWN_PER_CHAPTER_BOSS : 0;
  return RENOWN_PER_MOB_KILLED * mobs + bossBonus;
}

/**
 * The single source of truth for a run's renown payout. `finishDelve` banks
 * exactly this, and `DelveSummary` displays exactly this — they must never
 * drift. Pays for PROGRESS: mobs felled + bosses broken + depth reached, on
 * top of a tiny clear/fail floor, then scaled by soul-mark and ascension.
 */
export function computeDelveRenown(delve: DelveState, character: Character): RenownBreakdown {
  const wonBoss = delve.phase === 'completed';
  const bossLimitIdx = wonBoss ? delve.currentRoomIdx + 1 : delve.currentRoomIdx;
  const bossesKilled = delve.rooms
    .slice(0, bossLimitIdx)
    .filter((r) => r.kind === 'boss').length;
  const roomsVisited = delve.visitedRoomIds?.length;
  const roomsReached =
    roomsVisited !== undefined ? Math.max(0, roomsVisited - 1) : delve.currentRoomIdx;
  const mobsKilled = delve.mobsKilled ?? 0;
  const base =
    (wonBoss ? RENOWN_PER_DELVE_CLEAR : RENOWN_PER_DELVE_FAILURE) +
    RENOWN_PER_MOB_KILLED * mobsKilled +
    RENOWN_PER_CHAPTER_BOSS * bossesKilled +
    RENOWN_PER_ROOM_REACHED * roomsReached;
  // Soul-mark and ascension reward multipliers compose MULTIPLICATIVELY.
  const soulMarkMult = renownSoulMarkMultiplier(character);
  const ascensionMult = getAscensionLevel(delve.ascensionLevel ?? 0).renownMult;
  const multiplier = soulMarkMult * ascensionMult;
  return {
    base,
    multiplier,
    total: Math.floor(base * multiplier),
    // The run ledger, surfaced so the summary can SHOW the arithmetic — a
    // wiped or under-counted ledger is then visible at a glance (owner's
    // 204-renown Maevra run was undiagnosable from the bare total).
    mobsKilled,
    bossesKilled,
    roomsReached,
    soulMarkMult,
    ascensionMult,
  };
}
