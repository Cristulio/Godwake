import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { useSettingsStore } from '../../stores/settingsStore';
import { FightLog } from './FightLog';
import { openTrialFight, trialHero } from './trialFights';

const kept = () => useSettingsStore.getState().logHeight;
beforeEach(() => useSettingsStore.setState({ logHeight: null, locale: 'en' }));
afterEach(cleanup);

function show(low = false) {
  render(<FightLog state={openTrialFight(trialHero('fighter'), 0, 'x').state} low={low} />);
  const edge = screen.getByRole('separator'), log = edge.parentElement!;
  edge.setPointerCapture = () => {};
  log.getBoundingClientRect = () => new DOMRect(0, 70, 344, log.style.height ? (parseFloat(log.style.height.slice(5)) / 100) * window.innerHeight : 200);
  return { edge, log };
}

it.each([[false, 100], [true, -100]])('is dragged longer, and stays that long (low window: %s)', (low, by) => {
  const { edge } = show(low);
  fireEvent.pointerDown(edge, { clientY: 270, pointerId: 1 });
  fireEvent.pointerMove(edge, { clientY: 270 + by, pointerId: 1 });
  fireEvent.pointerUp(edge, { clientY: 270 + by, pointerId: 1 });
  expect(kept()! * window.innerHeight).toBeCloseTo(300);
});

it('a click on the edge changes nothing, and a double click gives back the first size', () => {
  const { edge } = show();
  fireEvent.pointerDown(edge, { clientY: 270, pointerId: 1 });
  fireEvent.pointerUp(edge, { clientY: 270, pointerId: 1 });
  expect(kept()).toBeNull();
  fireEvent.keyDown(edge, { key: 'ArrowDown' });
  expect(kept()! * window.innerHeight).toBeGreaterThan(200);
  fireEvent.doubleClick(edge);
  expect(kept()).toBeNull();
});
