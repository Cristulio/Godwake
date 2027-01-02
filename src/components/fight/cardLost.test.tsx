import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ClassId } from '../../schemas/ids';
import { buildPlayerCharacter, presetCreationInput } from '../../engine/character/defaultCharacter';
import { FigureView } from './FigureView';
import { hasStage, loseCard } from './hasStage';
import { heroOutfit } from './wardrobe';

const card = vi.hoisted(() => ({ broken: true }));
vi.mock('./painter', () => ({
  Painter: class {
    constructor() {
      if (card.broken) throw new Error('no WebGL2');
    }
    resize() {}
    dispose() {}
  },
}));
vi.mock('./figures', () => ({ loadFigure: () => new Promise(() => {}) }));
vi.mock('./rooms', async (real) => ({ ...(await real<object>()), loadRoom: () => new Promise(() => {}) }));

const of = (cls: ClassId) => <FigureView outfit={heroOutfit(buildPlayerCharacter(presetCreationInput(cls)))} width={100} height={100} instead={<p>a still</p>} />;

beforeEach(() => {
  card.broken = true;
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  HTMLCanvasElement.prototype.getContext = (() => ({ getExtension: () => null })) as never;
});
afterEach(() => vi.unstubAllGlobals());

it('shows something else where a figure cannot be drawn', async () => {
  const { rerender } = render(of('rogue'));
  expect(screen.getByText('a still')).toBeInTheDocument();
  expect(document.querySelector('canvas')).toBeNull();
  // The card is back, and so is somebody else.
  card.broken = false;
  rerender(of('monk'));
  expect(screen.getByText('a still')).toBeInTheDocument();
});

it('shows it too when the card goes away later', () => {
  card.broken = false;
  render(of('rogue'));
  expect(screen.queryByText('a still')).toBeNull();
  fireEvent(document.querySelector('canvas')!, new Event('webglcontextlost'));
  expect(screen.getByText('a still')).toBeInTheDocument();
});

it('goes back to the old fights once the card is gone', () => {
  expect(hasStage(1, { combatants: [] })).toBe(true);
  loseCard();
  expect(hasStage(1, { combatants: [] })).toBe(false);
});
