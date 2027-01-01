import { afterEach, describe, expect, it } from 'vitest';
import { POWER_GEAR, POWER_SETS } from '../../content/items/powers';
import { RELIC_KINDS } from '../../content/relics';
import { worked } from '../../engine/combat/powers/memory';
import type { Power } from '../../engine/items/worn';
import { useSettingsStore } from '../../stores/settingsStore';
import { makeHero, openFight } from '../../test/fight';
import { lootPicture } from './lootPicture';
import { powerSign } from './powersWorn';

const items = [...POWER_GEAR].filter(([, gear]) => gear.power).map(([id]) => id);
const sets = Object.keys(POWER_SETS);
const ALL = [...items, ...Object.values(RELIC_KINDS).flat(), ...sets.flatMap((set) => [`${set}-2`, `${set}-3`])] as Power[];

describe('the sign over the hero when a power works', () => {
  afterEach(() => useSettingsStore.setState({ locale: 'en' }));

  it('there are 45 items, 18 relics and 9 sets', () => {
    expect([items.length, Object.values(RELIC_KINDS).flat().length, sets.length]).toEqual([45, 18, 9]);
  });

  it.each(['en', 'es'] as const)('is its name and its painting, never a key (%s)', (locale) => {
    useSettingsStore.setState({ locale });
    const { state } = openFight(makeHero('fighter', 3), ['goblin']);
    for (const power of ALL) {
      const { name, picture } = powerSign(worked(state, power).powerEvent!.itemId);
      expect(name, power).not.toMatch(/^$|\w\.\w|powers|gear/);
      expect(lootPicture(picture), power).toBeTruthy();
    }
  });
});
