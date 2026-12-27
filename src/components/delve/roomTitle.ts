import type { RoomSpec } from '../../types/delve';
import { getLocalized, localizeRoomText } from '../../i18n';

/** A room's name in the player's language. Events keep theirs with the event, the rest with the chapter. */
export function roomTitle(room: RoomSpec): string {
  const event = room.eventTemplateId;
  if (event?.startsWith('boss-intel-')) return getLocalized('bossIntel', event.slice('boss-intel-'.length), 'roomTitle', room.title);
  if (event) return getLocalized('events', event, 'title', room.title);
  return localizeRoomText(room.chapter, room.title);
}
