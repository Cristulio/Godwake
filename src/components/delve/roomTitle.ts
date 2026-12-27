import type { RoomSpec } from '../../types/delve';
import { getLocalized, localizeRoomText } from '../../i18n';

/** Boss def id when this room is where you prepare for a boss, else null. */
export function bossDefIdForRoom(room: RoomSpec): string | null {
  const id = room.eventTemplateId;
  return id && id.startsWith('boss-intel-') ? id.slice('boss-intel-'.length) : null;
}

/** A room's title in the player's language. An event's comes with its own text, not with the chapter's rooms. */
export function roomTitle(room: RoomSpec): string {
  const boss = bossDefIdForRoom(room);
  if (boss) return getLocalized('bossIntel', boss, 'roomTitle', room.title);
  if (room.eventTemplateId) return getLocalized('events', room.eventTemplateId, 'title', room.title);
  return localizeRoomText(room.chapter, room.title);
}
