import type { SaveSlotMetadata } from '../../stores/gameStore';

/** What a save shows of itself. A soul that just died has no body to name. */
export function saveLine(save: SaveSlotMetadata, t: (key: string, params?: Record<string, string | number>) => string): string {
  if (!save.characterLevel) return t('ui.title.saveBetween');
  return t('ui.title.saveSummary', { name: save.characterName, level: save.characterLevel });
}
