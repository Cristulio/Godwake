import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { foes, makeHero, openFight } from '../../test/fight';
import { dice, HIT, type Moment } from '../../test/powers';
import { audioEngine } from '../../engine/audio';
import { useCharacterStore } from '../../stores/characterStore';
import { useCombatStore } from '../../stores/combatStore';
import { useMetaStore } from '../../stores/metaStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { FightScreen } from './FightScreen';
import type { Figure, Frame } from './figures';

/** Pictures arrive when the test says so, or never. */
const files = vi.hoisted(() => ({ waiting: [] as { name: string; give: () => void; lose: () => void }[] }));

const still = (n: number): Frame[] => Array.from({ length: n }, () => ({ go: 0, head: [104, 80], chest: [104, 100], hand: [120, 110], off: [90, 110] }));
const figure = (): Figure => {
  const moves = Object.fromEntries(['idle', 'attack', 'hurt', 'death', 'victory', 'cast'].map((m, i) => [m, { at: i * 10, frames: still(10) }]));
  return { book: { side: 208, moves, pieces: {} }, color: null as never, way: null as never, spots: Array.from({ length: 60 }, () => [0, 0, 40, 80, 84, 79] as [number, number, number, number, number, number]), feet: Array.from({ length: 60 }, () => [104, 12] as [number, number]) };
};
const late = <T,>(name: string, made: () => T) => new Promise<T>((give, lose) => files.waiting.push({ name, give: () => give(made()), lose: () => lose(new Error(name)) }));

vi.mock('./painter', () => ({ Painter: class { resize() {} draw() {} setRoom() {} sheet() { return {}; } forget() {} dispose() {} } }));
vi.mock('./figures', () => ({ loadFigure: ({ name }: { name: string }) => late(name, figure) }));
vi.mock('./rooms', async (real) => ({ ...(await real<object>()), loadRoom: () => late('room', () => ({})) }));

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  for (const [side, size] of [['clientWidth', 1584], ['clientHeight', 861]] as const) vi.spyOn(HTMLElement.prototype, side, 'get').mockReturnValue(size);
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

let heard: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  files.waiting = [];
  heard = [];
  vi.spyOn(audioEngine, 'playSfx').mockImplementation((id) => void heard.push(id));
  useMetaStore.setState({ hasReincarnated: true });
  useSettingsStore.setState({ autoBattle: false, locale: 'en', speedMultiplier: 1 });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function Fight() {
  const character = useCharacterStore((s) => s.character), combat = useCombatStore((s) => s.combat);
  return character && combat && <FightScreen character={character} state={combat} chapter={1} onCombatResolved={() => {}} />;
}
function open({ character, state }: Pick<Moment, 'character' | 'state'>) {
  useCharacterStore.setState({ character });
  useCombatStore.getState().setCombat(state);
  return render(<Fight />);
}
/** In small steps: what one timer changes has to be on the page before the next one. */
async function pass(ms: number) {
  for (let left = ms; left > 0; left -= 20) await act(() => vi.advanceTimersByTimeAsync(Math.min(20, left)));
}
const arrive = (name?: string) => act(async () => {
  for (const f of files.waiting.filter((f) => !name || f.name === name)) f.give();
  await vi.advanceTimersByTimeAsync(0);
});
const die = () => document.querySelector('.dice-overlay');
const health = () => [...document.querySelectorAll('.fight-bar > b')].map((b) => b.textContent);

const BLOW = /swing|dice|hit|hurt|block|miss|death/;
const blows = () => heard.filter((id) => BLOW.test(id));

describe('how a fight opens', () => {
  const enemiesFirst = () => {
    const { character, state } = openFight(makeHero('fighter'), ['goblin', 'skeleton']);
    return { character, state: { ...state, turnOrder: [...foes(state).map((f) => f.id), 'player'] } };
  };

  it('an enemy that goes first waits for the room and for everyone in it', async () => {
    open(enemiesFirst());
    const before = health();
    await pass(3000);
    for (const name of ['fighter', 'goblin', 'room']) {
      await arrive(name);
      await pass(1000);
      expect([die(), health(), blows()]).toEqual([null, before, []]);
    }
    await arrive('skeleton');
    await pass(420);
    expect(die()).toBeNull();
    await pass(1000);
    expect(die()).not.toBeNull();
  });

  it('the shot before the first turn is rolled, heard and felt once everyone is there', async () => {
    const shot = openFight(makeHero('ranger', 3), ['goblin', 'skeleton'], { roller: dice(HIT, 'low') });
    expect(shot.state.lastAttack!.hit).toBe(true);
    open(shot);
    const whole = health();
    expect(whole[0]).toMatch(/^(\d+) \/ \1$/);
    await pass(3000);
    expect([die(), health(), blows()]).toEqual([null, whole, []]);
    await arrive();
    await pass(1000);
    expect(die()).not.toBeNull();
    expect(health()).toEqual(whole);
    expect(blows()).toContain('swing_whoosh_bow');
    await pass(1000);
    expect(health()[0]).not.toBe(whole[0]);
  });

  it('nobody can strike before everyone is there', async () => {
    open(openFight(makeHero('fighter'), ['goblin']));
    const strike = () => act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' })));
    strike();
    expect(useCombatStore.getState().combat!.lastAttack).toBeUndefined();
    await arrive();
    await pass(600);
    strike();
    expect(useCombatStore.getState().combat!.lastAttack).toBeDefined();
  });

  it('goes on without a picture that never arrives, and without one that is broken', async () => {
    open(enemiesFirst());
    for (const name of ['fighter', 'goblin']) await arrive(name);
    await pass(7000);
    expect(die()).toBeNull();
    await pass(2500);
    expect(die()).not.toBeNull();

    cleanup();
    files.waiting = [];
    open(enemiesFirst());
    for (let again = 0; again < 2; again++) await act(async () => { files.waiting.filter((f) => f.name === 'skeleton').forEach((f) => f.lose()); await vi.advanceTimersByTimeAsync(0); });
    await arrive();
    await pass(1500);
    expect(die()).not.toBeNull();
  });
});
