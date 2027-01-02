import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createGodwakeDelve } from '../engine/delve';
import { setActiveRoller } from '../engine/dice';
import { makeHero } from '../test/fight';
import { firstActs, hero as powerHero, HIT, meet, pass, sturdy, swing } from '../test/powers';
import type { DelveState } from '../types/delve';
import { useCharacterStore } from './characterStore';
import { useCombatStore } from './combatStore';
import { useDelveStore } from './delveStore';
import { useGameStore } from './gameStore';
import { useMetaStore } from './metaStore';
import { useScreenStore } from './screenStore';

const SLOT = 1 as const;
const game = () => useGameStore.getState();
const run = () => useDelveStore.getState();
const hero = () => useCharacterStore.getState().character!;
const screen = () => useScreenStore.getState().screen;

/** What closing the page does: everything not in the save is gone. */
function reload() {
  game().saveToSlot(SLOT);
  useDelveStore.setState({ delve: null, lastLoot: null, pendingSpoilsRoom: null, purchasedShopKeys: {} });
  useCombatStore.setState({ combat: null });
  useScreenStore.setState({ screen: 'title', hubUnlockQueue: [], pendingDescent: false, taunt: null, tauntQueue: [] });
  expect(game().loadFromSlot(SLOT).ok).toBe(true);
}

/** Stand in the first room of a kind, its fight just won. */
function winRoom(kind: 'combat' | 'boss'): DelveState {
  const delve = createGodwakeDelve(1);
  const idx = delve.rooms.findIndex((r) => r.kind === kind);
  const here = { ...delve, currentRoomIdx: idx, currentRoomId: delve.rooms[idx].id, phase: 'in-room' as const };
  useDelveStore.setState({ delve: here });
  useScreenStore.setState({ screen: 'delve' });
  run().resolveRoomVictory(here.rooms[idx]);
  expect(screen()).toBe('spoils');
  return here;
}

beforeEach(() => {
  localStorage.clear();
  game().startNewGame('reload');
  setActiveRoller('reload');
  useMetaStore.setState({ gameCompleted: false, throneCompleted: false, ascensionUnlocked: 0, chaptersCleared: 0 });
  useCharacterStore.setState({ character: makeHero('fighter', 3), saveSeed: 'reload' });
  useDelveStore.setState({ delve: null, lastLoot: null, pendingSpoilsRoom: null, purchasedShopKeys: {} });
  useScreenStore.setState({ screen: 'hub' });
});

describe('closing the page in the middle of a run', () => {
  it('on the spoils of a boss still counts the chapter', () => {
    winRoom('boss');
    reload();
    expect(screen()).toBe('spoils');
    game().acceptSpoils();
    expect(run().delve?.roomsCleared).toBe(1);
    expect(run().delve?.chapter1BossKilled).toBe(true);
    expect(useMetaStore.getState().chaptersCleared).toBe(1);
  });

  it('on the gear opened from a reward goes back to the reward, not to the same fight', () => {
    winRoom('combat');
    const paid = [hero().goldInPocket, hero().xp], loot = run().lastLoot;
    game().goToInventory();
    reload();
    expect(screen()).toBe('spoils');
    expect(run().lastLoot).toEqual(loot);
    game().acceptSpoils();
    expect(run().delve?.roomsCleared).toBe(1);
    expect([hero().goldInPocket, hero().xp]).toEqual(paid);
  });

  it('while the ending plays still opens the next ascension and turns the wheel', () => {
    const delve = { ...createGodwakeDelve(1), phase: 'completed' as const };
    useDelveStore.setState({ delve: { ...delve, currentRoomIdx: delve.rooms.length - 1 } });
    game().finishDelve();
    expect(screen()).toBe('ending');
    const paid = hero().renown;
    reload();
    expect(screen()).toBe('hub');
    expect(run().delve).toBeNull();
    expect(hero().level).toBe(1);
    expect(hero().renown).toBe(paid);
    expect(useMetaStore.getState().ascensionUnlocked).toBe(1);
  });

  it('while the ending plays settles the run as the page opens again', async () => {
    const delve = { ...createGodwakeDelve(1), phase: 'completed' as const };
    useDelveStore.setState({ delve: { ...delve, currentRoomIdx: delve.rooms.length - 1 } });
    game().finishDelve();
    vi.resetModules();
    const opened = await import('./gameStore');
    expect(opened.useGameStore.getState()).toMatchObject({ screen: 'hub', delve: null, ascensionUnlocked: 1 });
  });

  it('on the rebirth after a death leaves no dead run behind', () => {
    winRoom('boss');
    game().acceptSpoils();
    run().failDelve();
    game().goToReincarnation();
    const paid = hero().renown;
    reload();
    expect(screen()).toBe('hub');
    expect(run().delve).toBeNull();
    expect(hero().renown).toBe(paid);
    expect(useMetaStore.getState().classDeepestChapter.fighter).toBe(1);
  });

  it('in a fight keeps what the powers remember', () => {
    useDelveStore.setState({ delve: { ...createGodwakeDelve(1), phase: 'in-room' } });
    let fight = meet(sturdy(powerHero('fighter', 3, 'last-coin', 'slow-debt', 'hunters-eye')), ['goblin', 'goblin'], [900, 900]);
    fight = pass(firstActs(swing(fight), HIT));
    useMetaStore.setState({ ownedRelics: ['hunters-eye'], equippedRelics: { blade: 'hunters-eye' } });
    useCombatStore.setState({ combat: fight.state });
    useCharacterStore.setState({ character: fight.character });
    reload();
    const combat = useCombatStore.getState().combat!;
    expect(fight.state.powers?.debt).toBeDefined();
    expect(combat.powers).toEqual(JSON.parse(JSON.stringify(fight.state.powers)));
    expect(hero().powerRelics).toEqual(['hunters-eye']);
    expect(hero().equipped.mainHand?.itemId).toBe('last-coin');
    expect(swing({ state: combat, character: hero() }).state.lastAttack?.hit).toBe(true);
  });

  it('while a new card holds the descent goes on down', () => {
    useDelveStore.setState({ delve: createGodwakeDelve(1) });
    useScreenStore.setState({ hubUnlockQueue: ['elite-nodes'] });
    useScreenStore.getState().holdForHubUnlock();
    reload();
    expect(run().delve).not.toBeNull();
    expect(screen()).toBe('delve');
  });

  it('forgets what the Voice was about to say in the save left behind', () => {
    game().saveToSlot(SLOT);
    useScreenStore.getState().showTaunt('irenicus', 'death');
    useScreenStore.getState().showTaunt('imoen', 'first-blood');
    game().loadFromSlot(SLOT);
    expect(useScreenStore.getState().taunt).toBeNull();
    expect(useScreenStore.getState().tauntQueue).toEqual([]);
  });
});

describe('a save that names things the game no longer has', () => {
  it('loads without them, in the bag as on the body', () => {
    useCharacterStore.setState({
      character: {
        ...hero(),
        inventory: [...hero().inventory, { itemId: 'gone-item' }],
        equipped: { ...hero().equipped, mainHand: { itemId: 'headsman', level: 3 }, helm: { itemId: 'gone-item' } },
        blessings: ['gone-blessing'],
      },
    });
    reload();
    expect(hero().inventory.some((r) => r.itemId === 'gone-item')).toBe(false);
    expect(hero().equipped.mainHand).toEqual({ itemId: 'headsman', level: 3 });
    expect(hero().equipped.helm).toBeNull();
    expect(hero().blessings).toEqual([]);
  });
});

describe('a button pressed twice', () => {
  it('takes the spoils of one room, not two', () => {
    winRoom('combat');
    game().acceptSpoils();
    const after = run().delve;
    game().acceptSpoils();
    expect(run().delve).toBe(after);
  });

  it('pays a won fight once', () => {
    const delve = winRoom('combat');
    const { goldInPocket, xp } = hero();
    run().resolveRoomVictory(delve.rooms[delve.currentRoomIdx]);
    expect(hero().goldInPocket).toBe(goldInPocket);
    expect(hero().xp).toBe(xp);
  });

  it('pays the toll of an elite once, and only at an elite', () => {
    const delve = createGodwakeDelve(1);
    const at = (kind: string) => {
      const idx = delve.rooms.findIndex((r) => r.kind === kind);
      useDelveStore.setState({ delve: { ...delve, currentRoomIdx: idx, currentRoomId: delve.rooms[idx].id, phase: 'in-room' } });
      useCharacterStore.setState({ character: { ...hero(), xp: 0, goldInPocket: 0 } });
    };
    at('combat');
    run().pickEliteChoice('gold');
    expect(hero().goldInPocket).toBe(0);
    at('elite');
    run().pickEliteChoice('gold');
    const { goldInPocket, hp } = hero();
    expect(goldInPocket).toBeGreaterThan(0);
    run().pickEliteChoice('gold');
    expect(hero()).toMatchObject({ goldInPocket, hp });
  });

  it('pays a death once', () => {
    winRoom('boss');
    game().acceptSpoils();
    run().failDelve();
    const { renown } = hero();
    run().failDelve();
    expect(hero().renown).toBe(renown);
  });
});

describe('what a new run leaves behind', () => {
  it.each([
    ['a new game', () => game().startNewGame('again')],
    ['an abandoned run', () => run().abandonDelve()],
    ['a new descent', () => run().startDelve(createGodwakeDelve(1))],
    ['a deleted save', () => game().deleteSlot(0)],
  ])('%s forgets the spoils and shops of the last one', (_name, leave) => {
    winRoom('combat');
    useDelveStore.setState({ purchasedShopKeys: { shop: ['a'] } });
    leave();
    expect(run()).toMatchObject({ lastLoot: null, pendingSpoilsRoom: null, purchasedShopKeys: {} });
  });
});

describe('a pasted save', () => {
  it.each(['{"state":"x"}', '{"state":[1]}', '{"state":{"character":{"name":"No one"}}}', '{"state":{"character":7}}'])(
    'is refused when it is not one: %s',
    (json) => {
      expect(game().importToSlot(SLOT, json).ok).toBe(false);
      expect(localStorage.getItem(`godwake-save-slot-${SLOT}`)).toBeNull();
    },
  );

  it('is taken when it is one, with or without a hero', () => {
    game().saveToSlot(SLOT);
    const json = game().exportSlot(SLOT)!;
    expect(game().importToSlot(SLOT, json).ok).toBe(true);
    expect(game().importToSlot(SLOT, '{"state":{"screen":"title","character":null}}').ok).toBe(true);
  });
});

describe('a save file', () => {
  const asFile = (change: (save: { version: number; state: Record<string, never> }) => void) => {
    const save = JSON.parse(game().exportSlot(0)!);
    change(save);
    return JSON.stringify(save);
  };

  beforeEach(() => {
    useCharacterStore.setState({ character: makeHero('fighter', 3) });
    useScreenStore.setState({ screen: 'hub' });
    game().saveToSlot(0);
  });

  it('brings its game back over the current one', () => {
    const file = game().exportSlot(0)!;
    useCharacterStore.setState({ character: makeHero('wizard', 1) });
    game().saveToSlot(0);
    expect(game().loadFromFile(file)).toEqual({ ok: true });
    expect(hero().classId).toBe('fighter');
  });

  it.each([
    ['something else', () => 'a shopping list', 'broken'],
    ['nobody in it', () => '{"state":{}}', 'broken'],
    ['a hero without gear slots', () => asFile((s) => delete (s.state.character as Record<string, unknown>).equipped), 'broken'],
    ['a newer version', () => asFile((s) => (s.version = 999)), 'newer'],
    [
      'a fight with a creature this version has never seen',
      () => asFile((s) => Object.assign(s.state, { combat: { combatants: [{ kind: 'player', id: 'player' }, { kind: 'monster', id: 'm', instance: { defId: 'moon-eater' } }], turnOrder: ['player', 'm'] } })),
      'newer',
    ],
    ['a road with a creature this version has never seen', () => asFile((s) => Object.assign(s.state, { delve: { currentRoomIdx: 0, phase: 'in-room', rooms: [{ id: 'a', kind: 'combat', monsters: [{ defId: 'moon-eater', count: 1 }] }] } })), 'newer'],
  ])('with %s is refused, and the current game stays', (_name, file, reason) => {
    const text = file();
    const before = localStorage.getItem('godwake-save-slot-0');
    expect(game().loadFromFile(text)).toEqual({ ok: false, reason });
    expect(localStorage.getItem('godwake-save-slot-0')).toBe(before);
    expect(hero().classId).toBe('fighter');
  });
});
