import { describe, expect, it } from 'vitest';
import { listItems } from '../../content/items';
import { RELICS } from '../../content/relics';
import { hasIcon } from '../ui/Icon';
import { itemIconName } from './itemIconName';

describe('itemIconName', () => {
  it('gives every item in the game a picture that exists', () => {
    const missing = [...listItems().map((i) => i.id), ...RELICS].filter((id) => !hasIcon(itemIconName(id)));
    expect(missing).toEqual([]);
  });

  it('never falls back to the generic weapon picture', () => {
    const generic = listItems().filter((i) => i.kind === 'weapon' && itemIconName(i.id) === 'attack').map((i) => i.id);
    expect(generic).toEqual([]);
  });
});
