import { useEffect } from 'react';
import { BUSTS } from '../assets/busts';
import iconsUrl from '../assets/icons/icons.png';
import { loadAhead } from '../assets/pictures';
import { sceneIds, sceneUrl } from '../assets/scenes';
import diceUrl from '../assets/ui/d20.png';
import { castIds, castUrl } from '../components/combat/castSprites';
import { useGameStore } from '../stores/gameStore';
import type { DelveState } from '../types/delve';

const FONTS = ['400 20px "Jersey 20"', '400 20px "Alegreya Sans"', '500 20px "Alegreya Sans"', '700 20px "Alegreya Sans"', '400 20px "Alegreya"', 'italic 400 20px "Alegreya"', '700 20px "Alegreya"'];

const chapterOf = (scene: string) => Number(/^(?:ch|camp-)(\d+)/.exec(scene)?.[1] ?? 0);
const scenesOf = (chapter: number) => sceneIds().filter((id) => chapterOf(id) === chapter).map(sceneUrl);
const heroes = () => castIds().filter((id) => id.startsWith('hero-')).map(castUrl);

/** What the player could see next, nearest first. */
export function artAhead(delve: Pick<DelveState, 'rooms' | 'currentRoomIdx'> | null): string[] {
  const everywhere = [iconsUrl, diceUrl, ...Object.values(BUSTS), ...heroes(), ...scenesOf(0)];
  if (!delve) return [...everywhere, ...scenesOf(1), ...castIds().map(castUrl)];
  const chapter = delve.rooms[delve.currentRoomIdx]?.chapter ?? 1;
  const foes = delve.rooms.filter((r) => r.chapter === chapter).flatMap((r) => (r.monsters ?? []).map((m) => castUrl(m.defId)));
  return [...scenesOf(chapter), ...foes, ...everywhere, ...castIds().map(castUrl), ...scenesOf(chapter + 1)];
}

/** Keeps the pictures a step ahead of the player. */
export function useArtAhead(): void {
  const running = useGameStore((s) => s.delve !== null);
  const chapter = useGameStore((s) => s.delve?.rooms[s.delve.currentRoomIdx]?.chapter);
  useEffect(() => {
    for (const font of FONTS) void document.fonts?.load(font).catch(() => {});
  }, []);
  useEffect(() => {
    loadAhead(artAhead(useGameStore.getState().delve));
  }, [running, chapter]);
}
