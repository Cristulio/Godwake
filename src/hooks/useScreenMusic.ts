import { useEffect } from 'react';
import { currentRoom } from '../engine/delve';
import { playMusic, stopMusic, type MusicId } from '../engine/audio';
import { useGameStore } from '../stores/gameStore';

type Game = Pick<ReturnType<typeof useGameStore.getState>, 'screen' | 'delve' | 'combat' | 'character' | 'newGamePlusFlow'>;

/** Music for the screens that don't choose their own. Null leaves it to the one that is up. */
export function screenMusic({ screen, delve, combat, character, newGamePlusFlow }: Game): MusicId | null {
  const room = delve ? currentRoom(delve) : null;
  const road: MusicId = (room?.chapter ?? 0) >= 7 ? 'map_theme_deep' : 'map_theme';
  switch (screen) {
    case 'ascension-select':
    case 'intro':
      return 'title_theme';
    case 'character-creation':
      return character && !newGamePlusFlow ? 'hub_theme' : 'title_theme';
    case 'codex':
      return 'library_theme';
    case 'inventory':
      return delve ? road : 'hub_theme';
    case 'spoils':
    case 'level-up':
      return road;
    case 'reincarnation':
      return 'death_theme';
    case 'delve':
      if (!delve) return null;
      if (delve.phase === 'failed') return 'death_theme';
      if (delve.phase === 'completed') return 'victory_theme';
      if (delve.phase === 'between-rooms') return road;
      return combat || room?.kind === 'combat' || room?.kind === 'boss' || room?.kind === 'shop' || room?.kind === 'event' ? null : road;
    default:
      return null;
  }
}

/** Mount once, beside the screens: the music goes on while they come and go. */
export function useScreenMusic(): void {
  const id = useGameStore(screenMusic);
  useEffect(() => {
    if (!id) return;
    playMusic(id);
    return stopMusic;
  }, [id]);
}
