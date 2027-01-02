import { expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RELICS } from '../../content/relics';
import { useCharacterStore } from '../../stores/characterStore';
import { useMetaStore } from '../../stores/metaStore';
import { makeHero } from '../../test/fight';
import { RelicsScreen } from './RelicsScreen';

it('shows the 18 relics in three kinds, and one of each kind is worn', () => {
  useCharacterStore.setState({ character: makeHero('fighter', 1) });
  useMetaStore.setState({ ownedRelics: ['heartwood-talisman', 'bulwark-sigil', 'sages-diadem'], equippedRelics: {} });
  render(<RelicsScreen onBack={() => {}} />);
  const card = (name: RegExp) => screen.getByRole('button', { name });
  expect(screen.getByText('3 of 18 relics found')).toBeInTheDocument();
  expect(screen.getAllByText('Not found yet')).toHaveLength(RELICS.length - 3);
  expect(card(/Hunter's Eye/)).toBeDisabled();

  fireEvent.click(card(/Heartwood Talisman/));
  fireEvent.click(card(/Sage's Diadem/));
  expect(useMetaStore.getState().equippedRelics).toEqual({ blood: 'heartwood-talisman', blade: 'sages-diadem' });
  fireEvent.click(card(/Bulwark Sigil/));
  expect(useMetaStore.getState().equippedRelics).toEqual({ blood: 'bulwark-sigil', blade: 'sages-diadem' });
  fireEvent.click(card(/Bulwark Sigil/));
  expect(useMetaStore.getState().equippedRelics.blood).toBeUndefined();
});
