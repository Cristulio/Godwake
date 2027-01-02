// Dev only: opens any screen of the game in a known state. The checks import it into the running page.
import { ACHIEVEMENTS } from '../../src/content/achievements';
import type { BlessingId } from '../../src/content/blessings';
import { BOSS_INTEL_CARDS, intelEventIdFor } from '../../src/content/bossIntel';
import { listEvents } from '../../src/content/events';
import { getMonster, listMonsters } from '../../src/content/monsters';
import { RELICS } from '../../src/content/relics';
import { EQUIP_SLOTS, wear } from '../../src/engine/character/equip';
import { offerItems } from '../../src/engine/items';
import { createCombat } from '../../src/engine/combat';
import { withResetActionEconomy } from '../../src/engine/character/actions';
import { giveBlessing } from '../../src/engine/character/blessings';
import { presetCreationInput } from '../../src/engine/character/defaultCharacter';
import { applyLevelUp, xpForLevel } from '../../src/engine/character/leveling';
import { createGodwakeDelve } from '../../src/engine/delve';
import { setActiveRoller } from '../../src/engine/dice';
import { getLocalized } from '../../src/i18n';
import type { ClassId } from '../../src/schemas/ids';
import type { Character } from '../../src/types/character';
import type { DelveState, RoomSpec } from '../../src/types/delve';
import { useCharacterStore } from '../../src/stores/characterStore';
import { NOTHING_CARRIED, useDelveStore } from '../../src/stores/delveStore';
import { useGameStore } from '../../src/stores/gameStore';
import { useMetaStore } from '../../src/stores/metaStore';
import { useScreenStore } from '../../src/stores/screenStore';
import { useSettingsStore } from '../../src/stores/settingsStore';

type Screen = ReturnType<typeof useScreenStore.getState>['screen'];

const TUTORIALS = ['combat-intro', 'elite-intro', 'grove', 'guard-intro', 'boss-intel', 'relics', 'grove-deep'];
const BEATS = ['imoen-rest-whisper', 'imoen-camp-whisper'];

/** A soul that has seen everything once, in the body of `classId`. */
export function begin(classId: ClassId, locale: 'en' | 'es', level = 1) {
  useSettingsStore.setState({ locale, autoBattle: false, speedMultiplier: 1 });
  setActiveRoller('checks');
  const game = useGameStore.getState();
  game.startNewGame('checks');
  game.commitCharacterCreation(presetCreationInput(classId));
  const seen = listMonsters().map((m) => m.id);
  useMetaStore.setState({
    hasReincarnated: true, seenTutorials: TUTORIALS, seenDialogueBeats: BEATS,
    delveCount: 9, deathCount: 6, renownSpent: 260, chaptersCleared: 6, ascensionUnlocked: 4,
    discoveredMonsters: seen, ownedRelics: RELICS.filter((_, i) => i % 2 === 0), equippedRelics: { blood: 'heartwood-talisman', blade: 'sages-diadem', road: 'idol-of-the-threefold-hunt' },
    unlockedAchievements: ACHIEVEMENTS.map((a) => a.id),
  });
  useScreenStore.setState({ introSeen: true });
  let hero = useCharacterStore.getState().character!;
  while (hero.level < level) hero = applyLevelUp(hero);
  useCharacterStore.setState({ character: { ...hero, name: 'Aldric', renown: 137, goldInPocket: 240, gift: 'old-soldier' } });
}

function go(screen: Screen, taunt: ReturnType<typeof useScreenStore.getState>['taunt'] = null) {
  useScreenStore.setState({ screen, taunt, tutorialQueue: [], hubUnlockQueue: [], achievementToasts: [] });
}

function enter(kind: RoomSpec['kind'], chapter: number, phase: 'in-room' | 'between-rooms' = 'in-room') {
  for (let seed = 1; seed < 200; seed++) {
    const delve = createGodwakeDelve({ seed, elitesEnabled: true, fullChain: true });
    const at = delve.rooms.findIndex((r) => r.kind === kind && r.chapter === chapter);
    if (at < 0) continue;
    const id = delve.rooms[at].id;
    useCharacterStore.setState((s) => ({ character: { ...s.character!, gift: 'old-soldier', giftOffer: undefined } }));
    useScreenStore.setState({ postmortem: null });
    useGameStore.getState().setCombat(null);
    // Whatever the last fight left on the table goes: a room with loot waiting doesn't pay again.
    useDelveStore.setState({ ...NOTHING_CARRIED, delve: { ...delve, currentRoomIdx: at, currentRoomId: id, visitedRoomIds: [id], phase, startedAt: 1 } });
    return;
  }
  throw new Error(`no ${kind} in chapter ${chapter}`);
}

/** A fight against exactly these creatures. With `auto` it plays itself, and nobody can die. */
export function fight(chapter: number, monsters: string[], kind: 'combat' | 'elite' | 'boss' = 'combat', seed = 'checks', auto = false) {
  enter(kind, chapter);
  useSettingsStore.setState({ autoBattle: auto });
  if (auto) {
    const hero = useCharacterStore.getState().character!;
    useCharacterStore.setState({ character: { ...hero, hp: { ...hero.hp, current: 9999, max: 9999 } } });
  }
  const roller = setActiveRoller(seed);
  const names = monsters.map((id) => getLocalized('monsters', id, 'name', getMonster(id).name));
  const combat = createCombat({
    roller,
    character: withResetActionEconomy(useCharacterStore.getState().character!),
    monsters: monsters.map((id, i) => ({
      def: getMonster(id),
      displayName: names.filter((n) => n === names[i]).length > 1 ? `${names[i]} ${String.fromCharCode(65 + names.slice(0, i).filter((n) => n === names[i]).length)}` : names[i],
    })),
    chapter,
    isBoss: kind === 'boss',
    isElite: kind === 'elite',
  });
  useDelveStore.setState((s) => ({ delve: { ...s.delve!, eliteEngaged: true } }));
  useGameStore.getState().setCharacter(combat.character);
  useGameStore.getState().setCombat(combat.state);
  go('delve');
}

function room(kind: RoomSpec['kind'], chapter: number) {
  enter(kind, chapter);
  go('delve');
}

/** Something with a power in each of the five places, and the relics of the loadout. */
function wearGear(chapter: number) {
  useMetaStore.getState().applyRelicLoadout();
  let hero = useCharacterStore.getState().character!;
  for (let k = 0; k < 12; k++) for (const ref of offerItems(hero, { seed: `checks-${k}`, chapter, count: 1 })) hero = wear(hero, ref);
  useCharacterStore.setState({ character: hero });
  if (EQUIP_SLOTS.some((slot) => !hero.equipped[slot])) console.warn('a place is still empty');
}

/** Won, with a chest on the table. */
function wonWithChest(kind: 'elite' | 'boss', chapter: number, taken?: number) {
  enter(kind, chapter);
  const hero = useCharacterStore.getState().character!;
  const delve = useDelveStore.getState().delve!;
  const items = offerItems(hero, { seed: 'checks', chapter, count: 3, boss: kind === 'boss' });
  useDelveStore.setState({
    lastLoot: { gold: 38, xp: 120, renown: 3, potions: ['potion-of-healing'], relic: taken === undefined ? undefined : { id: 'bulwark-sigil', worn: false } },
    delve: { ...delve, chest: { roomId: delve.currentRoomId!, items, gold: 60, taken } },
  });
  if (taken !== undefined) useCharacterStore.setState({ character: wear(hero, items[taken]) });
  go('spoils');
}

function wake(hero: Partial<Character>, firstPick?: DelveState['firstPick']) {
  enter('combat', 1, 'between-rooms');
  useCharacterStore.setState((s) => ({ character: { ...s.character!, blessings: [], ...hero } }));
  useDelveStore.setState((s) => ({ delve: { ...s.delve!, firstPick } }));
  go('delve');
}

const hurt = () => useCharacterStore.setState((s) => ({ character: { ...s.character!, hp: { ...s.character!.hp, current: Math.ceil(s.character!.hp.max / 3) } } }));

const bless = (...ids: BlessingId[]) => useCharacterStore.setState((s) => ({ character: ids.reduce(giveBlessing, { ...s.character!, blessings: [] }) }));

const SHOW = {
  title: () => go('title'),
  intro: () => go('intro'),
  creation: () => go('character-creation'),
  ascension: () => go('ascension-select'),
  town: () => go('hub'),
  grove: () => go('druid-grove'),
  library: () => go('codex'),
  map: () => { enter('combat', 1, 'between-rooms'); go('delve'); },
  // Chapter 1 has the new fight, which `trial`, `fights`, `sight` and `book` check. These are for the chapters that keep the old one.
  fight: () => fight(2, ['goblin', 'skeleton', 'goblin']),
  crowd: () => fight(6, ['drow-warrior', 'drow-crossbowman', 'spider-broodmother', 'driderling', 'driderling', 'shadow'], 'elite'),
  boss: () => fight(2, ['duergar-ilyich'], 'boss'),
  giant: () => fight(12, ['yaga-shura'], 'boss'),
  elite: () => room('elite', 2),
  event: () => room('event', 1),
  // The gift with the longest words of each kind, and the one that works its numbers out.
  gift: () => wake({ gift: undefined, giftOffer: ['gamblers-soul', 'magpies-eye', 'glassbone'] }),
  // Taken from the gifts on offer, as a player does, so it gets what the game would give.
  'gift-item': () => { SHOW.gift(); useGameStore.getState().chooseGift('magpies-eye'); },
  'gift-blessing': () => wake({ gift: 'empty-purse' }, { blessings: ['tyche-wink', 'atlas-patience', 'silvanus-venom'] }),
  rest: () => { hurt(); room('rest', 1); },
  shrine: () => { bless('ares-fury', 'tyche-wink'); room('shrine', 1); },
  shop: () => { wearGear(2); room('shop', 3); },
  camp: () => { hurt(); wearGear(1); room('camp', 2); },
  gamble: () => {
    wearGear(1);
    room('camp', 2);
    useGameStore.getState().stakeAtCamp('mainHand');
  },
  pack: () => { enter('combat', 4); wearGear(3); go('inventory'); },
  levelup: () => {
    enter('combat', 3);
    const hero = useCharacterStore.getState().character!;
    useCharacterStore.setState({ character: { ...hero, level: 3, xp: xpForLevel(4) } });
    go('level-up');
  },
  path: () => {
    enter('combat', 1);
    const hero = useCharacterStore.getState().character!;
    useCharacterStore.setState({ character: { ...hero, level: 1, subclassId: undefined, xp: xpForLevel(2) } });
    go('level-up');
  },
  // Before `spoils`: these two are the same room, and no curtain comes down between them.
  found: () => wonWithChest('elite', 3, 1),
  spoils: () => wonWithChest('elite', 3),
  survivor: () => {
    enter('combat', 1);
    const at = useDelveStore.getState().delve!;
    const room = at.rooms[at.currentRoomIdx];
    useDelveStore.setState({ pendingSpoilsRoom: room, lastLoot: { gold: 14, xp: 40, renown: 3, potions: [] }, delve: { ...at, survivor: { roomId: room.id, defId: 'goblin' } } });
    go('spoils');
  },
  death: () => {
    enter('boss', 1);
    useDelveStore.setState((s) => ({ delve: { ...s.delve!, phase: 'failed' } }));
    useScreenStore.setState({ postmortem: { killerName: 'Karzok the Duergar', killerDefId: 'duergar-ilyich', attackName: 'War Pick', damageDealt: 14, damageType: 'piercing', crit: true, unspent: [] } });
    go('delve');
  },
  won: () => {
    enter('boss', 11);
    useDelveStore.setState((s) => ({ delve: { ...s.delve!, phase: 'completed', roomsCleared: 84, goldEarned: 6120, mobsKilled: 151 } }));
    go('delve');
  },
  rebirth: () => go('reincarnation'),
  ending: () => go('ending'),
  inara: () => { enter('rest', 1); go('delve', { speaker: 'imoen', context: 'rest', seed: 1, at: { kind: 'rest', chapter: 1 } }); },
  velnaris: () => { enter('boss', 2); go('delve', { speaker: 'irenicus', context: 'chapter-clear', seed: 3, chapter: 2, at: { kind: 'boss', chapter: 2 } }); },
} satisfies Record<string, () => void>;

/** The parts of the game that load on demand, loaded now, so no picture is taken halfway. */
export const ready = Promise.all([
  import('../../src/components/creation/CharacterCreationScreen'),
  import('../../src/components/delve/DelveScreen'),
  import('../../src/components/hub/DruidGroveScreen'),
  import('../../src/components/inventory/InventoryScreen'),
  import('../../src/components/level/LevelUpScreen'),
  import('../../src/components/library/LibraryScreen'),
  import('../../src/components/lore/EndingScreen'),
  import('../../src/components/lore/ReincarnationReveal'),
  import('../../src/components/lore/SoulVoice'),
  import('../../src/components/spoils/SpoilsScreen'),
  import('../../src/components/system/AchievementToast'),
  import('../../src/components/system/UnlockTutorialCard'),
  import('../../src/components/title/AscensionSelectScreen'),
  import('../../src/components/title/IntroScreen'),
]).then(() => document.fonts.ready).then(() => undefined);

/** Every event, in the last chapter it can happen in, where its numbers are the longest. */
export const EVENTS = [...listEvents().map((e): [string, number] => [e.id, e.maxChapter ?? 14]), ...BOSS_INTEL_CARDS.map((c): [string, number] => [intelEventIdFor(c.bossDefId), c.chapter])];

export function showEvent(id: string, chapter: number) {
  SHOW.event();
  useDelveStore.setState(({ delve: d }) => ({ delve: { ...d!, eventPick: undefined, rooms: d!.rooms.map((r, i) => (i === d!.currentRoomIdx ? { ...r, id: `room-${id}`, eventTemplateId: id, chapter } : r)) } }));
}

export type ScreenName = keyof typeof SHOW;
export const SCREENS = Object.keys(SHOW) as ScreenName[];

export function show(name: ScreenName) {
  SHOW[name]();
}
