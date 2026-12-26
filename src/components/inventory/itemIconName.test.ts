import { describe, expect, it } from 'vitest';
import { listItems } from '../../content/items';
import { hasIcon } from '../ui/Icon';
import { itemIconName } from './itemIconName';

describe('itemIconName', () => {
  it('gives every item in the game a picture that exists', () => {
    const missing = listItems().filter((i) => !hasIcon(itemIconName(i))).map((i) => i.id);
    expect(missing).toEqual([]);
  });

  it('never falls back to the generic weapon picture', () => {
    const generic = listItems().filter((i) => i.kind === 'weapon' && itemIconName(i) === 'attack').map((i) => i.id);
    expect(generic).toEqual([]);
  });
});
