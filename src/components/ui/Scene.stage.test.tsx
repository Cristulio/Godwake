import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Director } from '../fight/director';
import { Scene, SceneActor } from './Scene';

const card = vi.hoisted(() => ({ broken: false, figures: true, wait: null as Promise<void> | null, moves: ['idle'] }));
vi.mock('../fight/hasStage', async (real) => ({ ...(await real<object>()), hasQuickCard: () => true }));
vi.mock('../fight/painter', () => ({
  Painter: class {
    constructor() {
      if (card.broken) throw new Error('no WebGL2');
    }
    resize() {}
    setRoom() {}
    sheet = () => ({});
    forget() {}
    draw() {}
    dispose() {}
  },
}));
vi.mock('../fight/rooms', async (real) => ({ ...(await real<object>()), loadRoom: () => Promise.resolve({}) }));
vi.mock('../fight/figures', () => ({
  loadFigure: async () => (await card.wait, card.figures ? Promise.resolve({ book: { side: 200, moves: Object.fromEntries(card.moves.map((m) => [m, { at: 0, frames: [{ go: 0, head: [100, 80] }] }])), pieces: {} }, spots: [0], feet: [[100, 12]] }) : Promise.reject(new Error('404'))),
}));

const wide = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches, addEventListener() {}, removeEventListener() {} }));
const settle = () => act(() => new Promise((r) => setTimeout(r, 120)));
const stage = () => document.querySelector<HTMLElement>('.scene-stage');
const canvas = () => document.querySelector('.scene-stage canvas');
const room = (
  <Scene id="ch1-combat">
    <SceneActor id="goblin" label="Goblin" x={400} />
  </Scene>
);

/** Its code comes on its own, and the first time it takes a while. */
const open = async () => {
  render(room);
  await waitFor(() => expect(stage()).not.toBeNull(), { timeout: 5000 });
  await settle();
};

describe('the stage behind a screen', () => {
  beforeEach(() => {
    Object.assign(card, { broken: false, figures: true, wait: null, moves: ['idle'] });
    wide(true);
  });

  it('opens once the place and everybody in it are there', async () => {
    await open();
    expect(stage()!.dataset.ready).toBe('');
  });

  it.each([[['idle', 'stand'], 'stand'], [['idle'], 'idle']])('whoever knows %j waits in %s', async (moves, waits) => {
    card.moves = moves;
    const tick = vi.spyOn(Director.prototype, 'tick');
    await open();
    const { actors } = tick.mock.contexts.at(-1) as Director;
    expect([...actors.values()].map((a) => a.idle)).toEqual([waits]);
  });

  it('leaves the picture and the still when the card fails', async () => {
    card.broken = true;
    await open();
    expect(screen.getByAltText('Goblin')).toBeInTheDocument();
    expect(canvas()).toBeNull();
    expect(stage()!.dataset.ready).toBeUndefined();
  });

  it('keeps the still of whoever could not be loaded', async () => {
    card.figures = false;
    await open();
    expect(stage()!.dataset.ready).toBeUndefined();
  });

  it('waits for whoever comes in after it opened', async () => {
    const { rerender } = render(<Scene id="ch1-combat">{null}</Scene>);
    await waitFor(() => expect(stage()?.dataset.ready).toBe(''), { timeout: 5000 });
    let come = () => {};
    card.wait = new Promise((r) => (come = r));
    rerender(room);
    await settle();
    expect(stage()!.dataset.ready).toBeUndefined();
    come();
    await settle();
    expect(stage()!.dataset.ready).toBe('');
  });

  it('gives up when the card goes away twice', async () => {
    await open();
    for (let i = 0; i < 2; i++) {
      fireEvent(canvas()!, new Event('webglcontextlost'));
      await settle();
    }
    expect(canvas()).toBeNull();
    expect(screen.getByAltText('Goblin')).toBeInTheDocument();
  });

  it('stays out of a phone, and of a place nobody has come to yet', async () => {
    const { unmount } = render(<Scene id="ch1-combat" bare />);
    await settle();
    expect(stage()).toBeNull();
    unmount();
    wide(false);
    render(room);
    await settle();
    expect(stage()).toBeNull();
    expect(screen.getByAltText('Goblin')).toBeInTheDocument();
  });
});
