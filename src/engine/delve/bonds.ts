import type { BondTie, DelveState, RoomMonster, RoomSpec } from '../../types/delve';
import type { EventEffect, EventTemplate } from '../../schemas/event';
import { getBond, SURVIVORS, type Bond } from '../../content/bonds';
import { listSequels } from '../../content/events';
import { getMonster } from '../../content/monsters';
import { hashString } from '../dice';
import { TOTAL_CHAPTERS } from './constants';
import { eventGoldScale, scaleGold } from './eventGoldScale';

/** Merchants a rumour reaches before it dies down. */
const RUMOUR_SHOPS = 2;
/** A grudge fight is the room's own, plus somebody worth this share of it. */
const FOE_SHARE = 0.55;
const FOE_MIN = 0.3;
const FOE_MAX = 1.3;
/** Past this many enemies there's no room left for another. */
const FULL_ROOM = 3;

const chapterOf = (room: RoomSpec | undefined) => room?.chapter ?? 1;
const headcount = (room: RoomSpec) => (room.monsters ?? []).reduce((n, m) => n + m.count, 0);

/** Rooms the road can still lead to, nearest first, with how many steps away each is. */
function roadAhead(delve: DelveState): { room: RoomSpec; steps: number }[] {
  const byId = new Map(delve.rooms.map((r) => [r.id, r]));
  const start = delve.rooms[delve.currentRoomIdx];
  const seen = new Set([start?.id]);
  const road: { room: RoomSpec; steps: number }[] = [];
  let edge = start ? [start] : [];
  for (let steps = 1; edge.length > 0; steps++) {
    const found: RoomSpec[] = [];
    for (const id of edge.flatMap((r) => r.next ?? [])) {
      const room = byId.get(id);
      if (!room || seen.has(id)) continue;
      seen.add(id);
      found.push(room);
      road.push({ room, steps });
    }
    edge = found;
  }
  return road;
}

/**
 * Give every open grudge a room further on: an ordinary fight at least two steps
 * away, in this chapter when there's one left. Walk around it and they pick
 * another one ahead of you.
 */
export function placeGrudges(delve: DelveState): DelveState {
  const open = (delve.bonds ?? []).filter((b) => b.as === 'foe' && !b.settled);
  if (open.length === 0) return delve;
  const road = roadAhead(delve);
  const ahead = new Set([delve.currentRoomId, ...road.map((r) => r.room.id)]);
  const taken = new Set(open.filter((b) => b.roomId && ahead.has(b.roomId)).map((b) => b.roomId!));
  const bonds = delve.bonds!.map((b): BondTie => {
    if (b.as !== 'foe' || b.settled || (b.roomId && ahead.has(b.roomId))) return b;
    const spots = road.filter(({ room, steps }) => steps > 1 && room.kind === 'combat' && !room.locked && headcount(room) < FULL_ROOM && !taken.has(room.id));
    const nearest = spots.filter(({ room }) => chapterOf(room) === chapterOf(spots[0].room));
    if (nearest.length === 0) return { ...b, roomId: undefined };
    const { room } = nearest[hashString(`${delve.seed ?? 0}${b.who}${delve.currentRoomId}`) % nearest.length];
    taken.add(room.id);
    return { ...b, roomId: room.id };
  });
  return { ...delve, bonds };
}

/** Whoever is waiting for the hero in this room. */
export function grudgeIn(delve: DelveState, room: RoomSpec): { tie: BondTie; bond: Bond; debt: number } | undefined {
  const tie = delve.bonds?.find((b) => b.as === 'foe' && !b.settled && b.roomId === room.id);
  if (!tie) return undefined;
  const bond = getBond(tie.who);
  return { tie, bond, debt: scaleGold(bond.foe!.debt, eventGoldScale(chapterOf(room), tie.chapter)) };
}

/** The enemies of a room, with whoever was waiting there among them. */
export function roomFoes(delve: DelveState, room: RoomSpec): RoomMonster[] {
  const own = room.monsters ?? [];
  const grudge = grudgeIn(delve, room);
  if (!grudge) return own;
  const defId = grudge.bond.foe!.monster;
  const health = own.reduce((sum, m) => sum + m.count * getMonster(m.defId).maxHp * (m.statMult ?? 1), 0);
  const statMult = Math.min(FOE_MAX, Math.max(FOE_MIN, (FOE_SHARE * health) / getMonster(defId).maxHp));
  return [...own, { defId, count: 1, statMult }];
}

/** Share of the ordinary fights that leave somebody breathing. The third one of a run always does, if it can. */
const SURVIVOR_PCT = 22;
const SURE_SURVIVOR_AT = 2;
const SURVIVOR_GOLD = 30;
const SURVIVOR_XP_SHARE = 0.35;

/** Who is still breathing after this fight, if anybody. The same every time you ask. */
export function lastOneBreathing(delve: DelveState, room: RoomSpec): string | undefined {
  if (room.kind !== 'combat' || grudgeIn(delve, room)) return undefined;
  const talkers = (room.monsters ?? []).map((m) => m.defId).filter((id) => SURVIVORS[id]);
  const luck = hashString(`${delve.seed ?? 0}${room.id}breath`);
  if (talkers.length === 0 || (delve.roomsCleared !== SURE_SURVIVOR_AT && luck % 100 >= SURVIVOR_PCT)) return undefined;
  return talkers[luck % talkers.length];
}

export function survivorPay(room: RoomSpec): { gold: number; xp: number } {
  return { gold: scaleGold(SURVIVOR_GOLD, eventGoldScale(chapterOf(room))), xp: Math.round((room.xpReward ?? 0) * SURVIVOR_XP_SHARE) };
}

export function settleGrudge(delve: DelveState, roomId: string): DelveState {
  return { ...delve, bonds: delve.bonds?.map((b) => (b.as === 'foe' && b.roomId === roomId ? { ...b, settled: true } : b)) };
}

export function readyFavours(delve: DelveState | null): string[] {
  return (delve?.bonds ?? []).filter((b) => b.as === 'friend' && !b.settled && getBond(b.who).friend).map((b) => b.who);
}

export function spendFavours(delve: DelveState, called: readonly string[]): DelveState {
  const left = [...called];
  return {
    ...delve,
    bonds: delve.bonds?.map((b) => {
      const i = b.as === 'friend' && !b.settled ? left.indexOf(b.who) : -1;
      if (i < 0) return b;
      left.splice(i, 1);
      return { ...b, settled: true };
    }),
  };
}

/** Write down what an event's outcome leaves behind for the rest of the run. */
export function rememberOutcome(delve: DelveState, effects: readonly EventEffect[], chapter: number): DelveState {
  let next = delve;
  for (const e of effects) {
    if (e.kind === 'bond') next = { ...next, bonds: [...(next.bonds ?? []), { who: e.who, as: e.as, chapter }] };
    if (e.kind === 'shop_prices') next = { ...next, rumour: { percent: e.percent, shops: RUMOUR_SHOPS } };
  }
  return next === delve ? delve : placeSequels(placeGrudges(next));
}

/** What this merchant multiplies every price by. */
export function priceFactor(delve: DelveState | null, roomId: string): number {
  const heard = delve?.rumourHere?.roomId === roomId ? delve.rumourHere.percent : 0;
  return (1 + heard / 100) * (1 + (delve?.dearer ?? 0) / 100);
}

/** Whether this event can follow, in this chapter, from something the hero did in an earlier one. */
const follows = (delve: DelveState, { minChapter = 1, maxChapter = TOTAL_CHAPTERS, sequelTo }: EventTemplate, chapter: number): boolean =>
  minChapter <= chapter && chapter <= maxChapter && delve.bonds?.some((b) => b.as === sequelTo!.as && (!sequelTo!.who || b.who === sequelTo!.who) && b.chapter < chapter) === true;

const leadsToBoss = (delve: DelveState, room: RoomSpec): boolean => (room.next ?? []).some((id) => delve.rooms.find((r) => r.id === id)?.kind === 'boss');

/**
 * Gives every event that follows from what the hero did a room of its own: the nearest event ahead, in place of the one
 * that was there. The map can say so from that moment. Walk around it and it takes another one further on.
 */
function placeSequels(delve: DelveState): DelveState {
  const met = new Set(delve.rooms.map((r) => r.eventTemplateId));
  const due = delve.bonds?.length ? listSequels().filter((e) => !met.has(e.id)) : [];
  const road = roadAhead(delve).filter(({ room }) => room.kind === 'event' && !leadsToBoss(delve, room));
  const sequels = (delve.sequels ?? []).filter((s) => due.some((e) => e.id === s.eventId) && road.some(({ room }) => room.id === s.roomId));
  for (const e of due) {
    if (sequels.some((s) => s.eventId === e.id)) continue;
    const spot = road.find(({ room }) => follows(delve, e, chapterOf(room)) && !sequels.some((s) => s.roomId === room.id));
    if (spot) sequels.push({ eventId: e.id, roomId: spot.room.id });
  }
  return sequels.length > 0 || delve.sequels ? { ...delve, sequels } : delve;
}

/** A room as the hero will find it: its event may be one that follows from what they did. */
export function roomToCome(delve: DelveState, room: RoomSpec): RoomSpec {
  const eventId = delve.sequels?.find((s) => s.roomId === room.id)?.eventId;
  const sequel = eventId && listSequels().find((e) => e.id === eventId);
  return sequel ? { ...room, title: sequel.title, flavorText: sequel.flavor, eventTemplateId: sequel.id } : room;
}

/** What the run remembers changes the room the hero just walked into. */
export function arrive(delve: DelveState): DelveState {
  const room = delve.rooms[delve.currentRoomIdx];
  let next = placeGrudges(delve);
  if (room.kind === 'shop' && next.rumour) {
    const { percent, shops } = next.rumour;
    next = { ...next, rumourHere: { roomId: room.id, percent }, rumour: shops > 1 ? { percent, shops: shops - 1 } : undefined };
  }
  const found = roomToCome(next, room);
  if (found !== room) next = { ...next, rooms: next.rooms.map((r) => (r.id === room.id ? found : r)) };
  return placeSequels(next);
}
