import { expect, it } from 'vitest';
import { listEvents } from '../../content/events';
import { hasCastSprite } from '../combat/castSprites';
import { eventFigure } from './eventCast';

it('every figure has a sheet to be drawn from', () => {
  const figures = listEvents().flatMap((e) => eventFigure(e.id, 'fighter') ?? []);
  expect(figures.length).toBe(20);
  for (const { id } of figures) expect(hasCastSprite(id), id).toBe(true);
});
