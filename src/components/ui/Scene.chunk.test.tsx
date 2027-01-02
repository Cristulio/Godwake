import { act, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Scene, SceneActor } from './Scene';

vi.mock('../fight/hasStage', async (real) => ({ ...(await real<object>()), hasQuickCard: () => true }));
vi.mock('../fight/SceneStage', () => {
  throw new Error('Failed to fetch dynamically imported module');
});

it('goes on without the stage when its code does not arrive', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  render(
    <Scene id="shop">
      <SceneActor id="goblin" label="Goblin" x={400} />
    </Scene>,
  );
  await act(() => new Promise((r) => setTimeout(r, 120)));
  expect(screen.getByAltText('Goblin')).toBeInTheDocument();
});
