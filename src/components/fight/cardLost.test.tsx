import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { buildPlayerCharacter, presetCreationInput } from '../../engine/character/defaultCharacter';
import { FigureView } from './FigureView';
import { hasStage, loseCard } from './hasStage';
import { heroOutfit } from './wardrobe';

vi.mock('./painter', () => ({
  Painter: class {
    constructor() {
      throw new Error('no WebGL2');
    }
  },
}));

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  HTMLCanvasElement.prototype.getContext = (() => ({})) as never;
});
afterEach(() => vi.unstubAllGlobals());

it('shows something else where a figure cannot be drawn', async () => {
  render(<FigureView outfit={heroOutfit(buildPlayerCharacter(presetCreationInput('rogue')))} width={100} height={100} instead={<p>a still</p>} />);
  await act(async () => {});
  expect(screen.getByText('a still')).toBeInTheDocument();
  expect(document.querySelector('canvas')).toBeNull();
});

it('goes back to the old fights once the card is gone', () => {
  expect(hasStage(1, { combatants: [] })).toBe(true);
  loseCard();
  expect(hasStage(1, { combatants: [] })).toBe(false);
});
