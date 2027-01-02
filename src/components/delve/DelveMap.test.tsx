import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DelveMap } from './DelveMap';
import { useGameStore } from '../../stores/gameStore';
import { useDelveStore } from '../../stores/delveStore';
import { createCharacter, STANDARD_ARRAY } from '../../engine/character/initialize';
import { createGodwakeDelve } from '../../engine/delve';
import { useSettingsStore } from '../../stores/settingsStore';

function makeFighter() {
  return createCharacter({
    id: 'map-fighter',
    name: 'Brick',
    raceId: 'human',
    classId: 'fighter',
    baseAbilityScores: {
      str: STANDARD_ARRAY[0],
      dex: STANDARD_ARRAY[2],
      con: STANDARD_ARRAY[1],
      int: STANDARD_ARRAY[5],
      wis: STANDARD_ARRAY[4],
      cha: STANDARD_ARRAY[3],
    },
    skillProficiencies: ['athletics', 'intimidation'],
  });
}

describe('DelveMap — route choice UI', () => {
  beforeEach(() => {
    const delve = { ...createGodwakeDelve(1), phase: 'between-rooms' as const };
    useGameStore.setState({ character: makeFighter(), combat: null });
    useDelveStore.setState({ delve });
  });
  afterEach(() => useSettingsStore.setState({ locale: 'en' }));

  it('names event and boss-preparation nodes in Spanish', () => {
    useSettingsStore.setState({ locale: 'es' });
    const delve = useDelveStore.getState().delve!;
    const events = delve.rooms.filter((r) => r.chapter === 1 && r.kind === 'event');
    expect(events.length).toBeGreaterThan(1);
    render(<DelveMap delve={delve} character={useGameStore.getState().character!} />);
    const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? '');
    for (const { title } of events) expect(names.filter((n) => n.endsWith(title))).toEqual([]);
  });

  it('renders a clickable node for each reachable next room', () => {
    const delve = useDelveStore.getState().delve!;
    const reachable = delve.rooms[delve.currentRoomIdx].next ?? [];
    expect(reachable.length).toBeGreaterThan(1);

    const { container } = render(
      <DelveMap delve={delve} character={useGameStore.getState().character!} />,
    );
    const enabled = container.querySelectorAll('button.bm-node:not([aria-disabled])');
    expect(enabled.length).toBe(reachable.length);
  });

  it('clicking a reachable node steps the run into it', () => {
    const delve = useDelveStore.getState().delve!;
    const targetId = delve.rooms[delve.currentRoomIdx].next![0];

    const { container } = render(
      <DelveMap delve={delve} character={useGameStore.getState().character!} />,
    );
    const first = container.querySelector('button.bm-node:not([aria-disabled])') as HTMLButtonElement;
    fireEvent.click(first);

    const after = useDelveStore.getState().delve!;
    expect(after.phase).toBe('in-room');
    expect(after.currentRoomId).toBe(targetId);
  });

  it('names the event that waits in a room because of something the hero did', () => {
    const made = useDelveStore.getState().delve!;
    const { id, title } = made.rooms.find((r) => r.chapter === 1 && r.kind === 'event')!;
    const { container } = render(<DelveMap delve={{ ...made, sequels: [{ eventId: 'wanted-poster', roomId: id }] }} character={useGameStore.getState().character!} />);
    const name = container.querySelector(`[data-room="${id}"]`)!.getAttribute('aria-label');
    expect(name).toContain('Wanted: You');
    expect(name).not.toContain(title);
  });

  it('before turning back it says how much renown comes home', () => {
    const delve = { ...useDelveStore.getState().delve!, mobsKilled: 20 };
    useGameStore.setState({ delve });
    render(<DelveMap delve={delve} character={useGameStore.getState().character!} />);
    fireEvent.click(screen.getByRole('button', { name: /Turn back/ }));
    expect(screen.getByRole('dialog').textContent).toContain('keep the 43 renown');
  });

  it('you start at the foot, every road goes up, and the boss waits at the top', () => {
    const delve = useDelveStore.getState().delve!;
    const { container } = render(<DelveMap delve={delve} character={useGameStore.getState().character!} />);
    const height = (id: string) => parseFloat(container.querySelector(`[data-room="${id}"]`)!.parentElement!.style.top);
    const rooms = delve.rooms.filter((r) => r.chapter === 1 && r.kind !== 'camp');
    for (const room of rooms) for (const id of room.next ?? []) if (rooms.some((r) => r.id === id)) expect(height(id)).toBeLessThan(height(room.id));
    expect(height(delve.rooms[delve.currentRoomIdx].id)).toBe(100);
    expect(height(rooms.find((r) => r.kind === 'boss')!.id)).toBe(0);
  });

  it('the keyboard walks to any room, and only takes the roads that are open', () => {
    const delve = useDelveStore.getState().delve!;
    render(<DelveMap delve={delve} character={useGameStore.getState().character!} />);
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    const far = document.activeElement as HTMLElement;
    expect(far).toHaveClass('bm-node');
    expect(delve.rooms[delve.currentRoomIdx].next).not.toContain(far.dataset.room);
    fireEvent.click(far);
    expect(useDelveStore.getState().delve!.phase).toBe('between-rooms');
    fireEvent.keyDown(window, { key: '1' });
    expect(useDelveStore.getState().delve!.phase).toBe('in-room');
  });

  it('shows the chapter heading and the way to what you wear', () => {
    render(<DelveMap delve={useDelveStore.getState().delve!} character={useGameStore.getState().character!} />);
    expect(screen.getByText(/choose your road/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /what you wear/i })).toBeInTheDocument();
  });

  it('renders a locked elite greyed and unselectable, not hidden', () => {
    const delve = { ...createGodwakeDelve({ seed: 1, elitesEnabled: false }), phase: 'between-rooms' as const };
    // Chapter 1 carries at least one locked elite (rendered, not hidden).
    const ch1Elites = delve.rooms.filter((r) => r.chapter === 1 && r.kind === 'elite');
    expect(ch1Elites.length).toBeGreaterThan(0);
    expect(ch1Elites.every((r) => r.locked)).toBe(true);

    const { container } = render(
      <DelveMap delve={delve} character={useGameStore.getState().character!} />,
    );
    const blocked = container.querySelectorAll('button.bm-node-blocked');
    expect(blocked.length).toBe(ch1Elites.length);
    blocked.forEach((b) => expect(b).toHaveAttribute('aria-disabled', 'true'));
  });

  it('hovering a node with an unresolved twistId does not throw', () => {
    const delve = useDelveStore.getState().delve!;
    const targetId = delve.rooms[delve.currentRoomIdx].next![0];
    const withBogusTwist: typeof delve = {
      ...delve,
      rooms: delve.rooms.map((r) =>
        r.id === targetId ? { ...r, twistId: '__nonexistent_twist__' } : r,
      ),
    };

    const { container } = render(
      <DelveMap delve={withBogusTwist} character={useGameStore.getState().character!} />,
    );
    const target = container.querySelector(
      'button.bm-node:not([aria-disabled])',
    ) as HTMLButtonElement;
    expect(() => fireEvent.mouseEnter(target)).not.toThrow();
    // The unresolved twist simply renders no telegraph line.
    expect(container.textContent).not.toContain('✦ ');
  });
});
