import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createGodwakeDelve } from '../../engine/delve';
import { useCharacterStore } from '../../stores/characterStore';
import { useDelveStore } from '../../stores/delveStore';
import { useMetaStore } from '../../stores/metaStore';
import { useScreenStore } from '../../stores/screenStore';
import { makeHero } from '../../test/fight';
import { HubScreen } from './HubScreen';

vi.mock('../../engine/audio', async (real) => ({ ...(await real<object>()), playMusic: () => {}, stopMusic: () => {} }));
beforeEach(() => {
  useMetaStore.setState({ hasReincarnated: false, druidGroveUnlocked: false, seenTutorials: [] });
  useScreenStore.setState({ hubUnlockQueue: [] });
  useCharacterStore.setState({ character: makeHero('fighter', 3) });
});
afterEach(cleanup);

it.each([[4, true], [0, false]])('a first hero who turns back after %i kills finds the town and the Grove open: %s', (mobsKilled, open) => {
  useDelveStore.setState({ delve: { ...createGodwakeDelve(1), mobsKilled } });
  useDelveStore.getState().abandonDelve();
  render(<HubScreen />);
  expect(screen.queryAllByText(/The Grove/).length > 0).toBe(open);
  if (open) expect(document.body.textContent).toContain('11 renown');
  expect(useScreenStore.getState().hubUnlockQueue).toEqual(open ? ['grove'] : []);
  // Nobody has died yet.
  expect(useMetaStore.getState().hasReincarnated).toBe(false);
});
