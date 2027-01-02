import { expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useGameStore } from '../../stores/gameStore';
import { useScreenStore } from '../../stores/screenStore';
import { PaidBackCard } from './PaidBackCard';

it('says what an old run and old relics paid, once', () => {
  useGameStore.getState();
  useScreenStore.setState({ paidBack: { run: 163, relics: 3, relicRenown: 600, grove: 80 } });
  const { container } = render(<PaidBackCard />);
  expect(screen.getByText(/It paid you 163 renown/)).toBeInTheDocument();
  expect(screen.getByText('3 of your relics are gone. You got 600 renown for them.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button'));
  expect(useScreenStore.getState().paidBack).toBeNull();
  expect(container.textContent).toBe('');
});
