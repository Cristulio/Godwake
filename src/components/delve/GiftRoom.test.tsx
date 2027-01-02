import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createGodwakeDelve } from '../../engine/delve';
import { setActiveRoller } from '../../engine/dice';
import { useCharacterStore } from '../../stores/characterStore';
import { useCombatStore } from '../../stores/combatStore';
import { useDelveStore } from '../../stores/delveStore';
import { makeHero } from '../../test/fight';
import { DelveScreen } from './DelveScreen';

vi.mock('../combat/CombatScreen', () => ({ CombatScreen: () => null }));

const hero = () => useCharacterStore.getState().character!;

describe('the first screen of a life', () => {
  beforeEach(() => {
    setActiveRoller('gift-room');
    useCombatStore.setState({ combat: null });
    useCharacterStore.setState({ character: { ...makeHero('fighter', 1), giftOffer: ['glassbone', 'empty-purse', 'stonehide'] } });
    useDelveStore.getState().startDelve(createGodwakeDelve(1));
    render(<DelveScreen />);
  });

  it('says what each gift gives and takes with the numbers of this hero, and no fight starts behind it', () => {
    const { max } = hero().hp;
    expect(screen.getByText('You do 40% more damage.')).toBeInTheDocument();
    expect(screen.getByText(`You have 30% less max HP: ${Math.round(max * 0.7)} instead of ${max}.`)).toBeInTheDocument();
    expect(useCombatStore.getState().combat).toBeNull();
  });

  it('goes on to the choice some gifts bring, and then to the first room', () => {
    fireEvent.click(screen.getByText('Empty Purse'));
    expect(screen.getByRole('heading', { name: 'Choose a blessing' })).toBeInTheDocument();
    expect(useCombatStore.getState().combat).toBeNull();
    fireEvent.click(document.querySelector('.open button.card')!);
    expect(hero().blessings).toHaveLength(1);
    expect(useCombatStore.getState().combat).not.toBeNull();
  });
});
