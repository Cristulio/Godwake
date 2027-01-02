import { useEffect } from 'react';
import { BUSTS } from '../assets/busts';
import iconsUrl from '../assets/icons/icons.webp';
import { loadAhead, quiet } from '../assets/pictures';
import { hasScene, sceneIds, sceneUrl, SKIES } from '../assets/scenes';
import { oldRoomUrl } from '../assets/scenes/old';
import diceUrl from '../assets/ui/d20.png';
import { castIds, castUrl } from '../components/combat/castSprites';
import { hasStage } from '../components/fight/hasStage';
import { stillUrls } from '../components/fight/stills';
import { foeOutfit } from '../components/fight/wardrobe';
import { getMonster } from '../content/monsters';
import { useGameStore } from '../stores/gameStore';
import type { DelveState } from '../types/delve';

const FONTS = ['400 20px "Alegreya Sans"', '500 20px "Alegreya Sans"', '700 20px "Alegreya Sans"', '400 20px "Alegreya"', 'italic 400 20px "Alegreya"', '700 20px "Alegreya"'];

const heroes = () => castIds().filter((id) => id.startsWith('hero-')).map(castUrl);
const TOWN = ['hub', 'library', 'grove', 'souls'];
const ROAD = ['shop', 'shrine', 'treasure', 'fallen'];
const FIGHTS = ['combat', 'elite', 'boss'];
const ofChapter = (n: number) => [`ch${n}-vista`, `ch${n}-event`, `camp-${n}`, ...FIGHTS.map((kind) => `ch${n}-${kind}`)].filter(hasScene).map(sceneUrl);
const oldRooms = (n: number) => FIGHTS.map((kind) => oldRoomUrl(`ch${n}-${kind}`)).filter(Boolean);
const told = (story: string) => sceneIds().filter((id) => id.startsWith(story)).map(sceneUrl);

/** What the player could see next, nearest first. What is far away waits: the endings until the last chapters. */
export function artAhead(delve: Pick<DelveState, 'rooms' | 'currentRoomIdx'> | null, deaths = 0, pastThePit = false): string[] {
  const nextLife = [deaths + 1, deaths].map((n) => sceneUrl(`rebirth-${n % SKIES}`));
  const everywhere = [iconsUrl, diceUrl, ...stillUrls(), ...Object.values(BUSTS), ...heroes()];
  if (!delve) return [...everywhere, ...(pastThePit ? [sceneUrl('end-throne')] : []), ...(deaths ? [] : told('intro-')), ...TOWN.map(sceneUrl), ...nextLife, ...ofChapter(1), ...oldRooms(1), ...castIds().map(castUrl)];
  const chapter = delve.rooms[delve.currentRoomIdx]?.chapter ?? 1;
  const foes = delve.rooms.filter((r) => r.chapter === chapter).flatMap((r) => (r.monsters ?? []).map((m) => castUrl(m.defId)));
  return [...ofChapter(chapter), ...oldRooms(chapter), ...ROAD.map(sceneUrl), ...foes, ...nextLife, ...everywhere, ...ofChapter(chapter + 1), ...oldRooms(chapter + 1), ...(chapter >= 10 ? told('end-') : []), ...castIds().map(castUrl)];
}

/** Everybody who could be in the next fight, with whoever they call. */
export function castAhead(delve: Pick<DelveState, 'rooms' | 'currentRoomIdx'> | null): string[] {
  const here = delve?.rooms[delve.currentRoomIdx], next = new Set([here?.id, ...(here?.next ?? [])]);
  const met = (delve?.rooms ?? []).filter((r) => next.has(r.id)).flatMap((r) => (r.monsters ?? []).map((m) => m.defId));
  const called = met.flatMap((id) => getMonster(id).actions.flatMap((a) => ('summonDefId' in a ? [a.summonDefId] : [])));
  return [...new Set([...met, ...called])];
}

/** Keeps the pictures a step ahead of the player. */
export function useArtAhead(): void {
  const running = useGameStore((s) => s.delve !== null);
  const chapter = useGameStore((s) => s.delve?.rooms[s.delve.currentRoomIdx]?.chapter);
  useEffect(() => {
    for (const font of FONTS) void document.fonts?.load(font).catch(() => {});
  }, []);
  useEffect(() => {
    const { delve, deathCount, gameCompleted } = useGameStore.getState();
    loadAhead(artAhead(delve, deathCount, gameCompleted));
  }, [running, chapter]);
  const idx = useGameStore((s) => s.delve?.currentRoomIdx);
  useEffect(() => {
    const cast = hasStage({ combatants: [] }) ? castAhead(useGameStore.getState().delve).map(foeOutfit).filter((o) => o !== null) : [];
    if (cast.length > 0) void quiet().then(() => import('../components/fight/figures')).then((m) => m.fetchAhead(cast)).catch(() => {});
  }, [running, idx]);
}
