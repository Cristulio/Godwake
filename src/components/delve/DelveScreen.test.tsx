import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { DelveScreen } from './DelveScreen';
import { useCharacterStore } from '../../stores/characterStore';
import { useCombatStore } from '../../stores/combatStore';
import { useDelveStore } from '../../stores/delveStore';
import { useMetaStore } from '../../stores/metaStore';
import { useScreenStore } from '../../stores/screenStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { SpoilsScreen } from '../spoils/SpoilsScreen';
import { createCharacter } from '../../engine/character/initialize';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import { createGodwakeDelve } from '../../engine/delve';
import { chapterRamp } from '../../engine/delve/chapterRamp';
import { getMonster } from '../../content/monsters';
import type { RoomSpec } from '../../types/delve';

vi.mock('../combat/CombatScreen', () => ({
  CombatScreen: ({ roomTitle, onCombatResolved }: { roomTitle: string; onCombatResolved: (outcome: 'victory') => void }) => (
    <>
      <h1>{roomTitle}</h1>
      <button onClick={() => onCombatResolved('victory')}>win</button>
    </>
  ),
}));

const CHAPTER = 7;
const ROOM: RoomSpec = {
  id: 'page',
  kind: 'event',
  title: 'The Dry Page',
  flavorText: '',
  eventTemplateId: 'page-that-will-not-drown',
  chapter: CHAPTER,
};

describe('DelveScreen: an event turns into a fight', () => {
  beforeEach(() => {
    useCharacterStore.setState({ character: createCharacter({ id: 'hero', ...presetCreationInput('fighter') }) });
    useCombatStore.setState({ combat: null });
    useDelveStore.setState({
      delve: { ...createGodwakeDelve(1), rooms: [ROOM], currentRoomIdx: 0, currentRoomId: ROOM.id, phase: 'in-room' },
    });
    render(<DelveScreen />);
    fireEvent.click(screen.getByRole('button', { name: /grab it and run.*a fight: drowned acolyte, drowned mnemonic/i }));
    fireEvent.click(screen.getByRole('button', { name: /^fight$/i }));
  });

  afterEach(() => act(() => useSettingsStore.setState({ locale: 'en' })));

  it('the fight and its spoils carry the title of the event in Spanish', () => {
    act(() => useSettingsStore.setState({ locale: 'es' }));
    expect(screen.getByRole('heading', { name: 'La página seca' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'win' }));
    const spoils = render(<SpoilsScreen />);
    expect(within(spoils.container).getByText('La página seca')).toBeTruthy();
  });

  it('its monsters carry the health and damage of the chapter', () => {
    const { hpMult, damageMult } = chapterRamp(CHAPTER, 'fighter');
    expect(hpMult).toBeGreaterThan(1);
    const foes = useCombatStore.getState().combat!.combatants.flatMap((c) => (c.kind === 'monster' ? [c.instance] : []));
    expect(foes.map((f) => f.defId)).toEqual(['drowned-acolyte', 'drowned-mnemonic']);
    for (const foe of foes) {
      expect(foe.hp.max).toBe(Math.round(getMonster(foe.defId).maxHp * hpMult));
      expect(foe.damageMult).toBeCloseTo(damageMult, 6);
    }
  });

  it('winning it pays gold and XP', () => {
    fireEvent.click(screen.getByRole('button', { name: 'win' }));
    const loot = useDelveStore.getState().lastLoot!;
    expect(loot.xp).toBeGreaterThan(0);
    expect(loot.gold).toBeGreaterThan(0);
  });
});

describe('DelveScreen: Inara whispers before the first alcove opens', () => {
  it('once per soul, in that very place', () => {
    const delve = createGodwakeDelve(1);
    const rest = delve.rooms.find((r) => r.kind === 'rest')!;
    useMetaStore.setState({ seenDialogueBeats: [] });
    useScreenStore.setState({ taunt: null, tauntQueue: [] });
    useCharacterStore.setState({ character: createCharacter({ id: 'hero', ...presetCreationInput('fighter') }) });
    useDelveStore.setState({ delve: { ...delve, currentRoomIdx: delve.rooms.indexOf(rest), currentRoomId: rest.id, phase: 'in-room' } });
    render(<DelveScreen />).unmount();
    expect(useScreenStore.getState().taunt).toMatchObject({ speaker: 'imoen', context: 'rest', at: { kind: 'rest', chapter: rest.chapter } });
    useScreenStore.setState({ taunt: null });
    render(<DelveScreen />);
    expect(useScreenStore.getState().taunt).toBeNull();
  });
});
