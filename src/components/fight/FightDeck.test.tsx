import { expect, it } from 'vitest';
import { makeHero } from '../../test/fight';
import { t } from '../../i18n';
import { endNote } from './endNote';

it('End turn says who goes next, also when an extra turn is waiting', () => {
  const hero = makeHero('fighter', 3);
  expect(t(endNote(hero))).toMatch(/enemies go next/);
  expect(t(endNote({ ...hero, resources: { ...hero.resources, extraTurnsRemaining: 1 } }))).toMatch(/another turn/);
});
