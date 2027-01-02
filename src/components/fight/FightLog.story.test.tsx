import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { listSpells } from '../../content/spells';
import { setActiveRoller } from '../../engine/dice';
import { useSettingsStore } from '../../stores/settingsStore';
import { logLine } from '../../test/logLine';
import { makeHero } from '../../test/fight';
import { cast, dress, enemiesAct, HIT, hero, hpLeft, knowing, meet, MISS, swing, type Moment } from '../../test/powers';
import { FightLog } from './FightLog';

beforeEach(() => useSettingsStore.setState({ logHeight: null, locale: 'en' }));
afterEach(cleanup);

/** What the log says between one moment and the next. */
function told(before: Moment, ...then: Moment[]): string[] {
  const { container, rerender } = render(<FightLog state={before.state} low={false} />);
  for (const { state } of then) rerender(<FightLog state={state} low={false} />);
  return [...container.querySelectorAll('.fight-log-lines p')].map((p) => p.textContent ?? '');
}
const lost = (before: Moment, after: Moment, i: number) => hpLeft(before)[i] - hpLeft(after)[i];

// Power Word: Kill leaves no number, because nobody is left.
it.each(listSpells().filter((spell) => spell.damageType && spell.id !== 'power-word-kill'))('$id: says the damage of every enemy it hits', ({ id, book }) => {
  const before = meet(knowing(makeHero(book, 20), id), ['goblin', 'skeleton'], [900, 900]);
  const after = cast(before, id, 0, id === 'scorching-ray' ? HIT : 1);
  const taken = [0, 1].map((i) => lost(before, after, i)).filter((n) => n > 0);
  expect(taken.length).toBeGreaterThan(0);
  const lines = told(before, after).join('\n');
  for (const n of taken) expect(lines).toMatch(new RegExp(`\\b${n}\\b`));
});

it("Horde Breaker: says what the second enemy takes, and the attack itself only once", () => {
  const before = meet(makeHero('ranger', 3, { subclassId: 'horde-breaker' }), ['goblin', 'skeleton'], [200, 200]);
  const after = swing(before, 0, HIT);
  expect(lost(before, after, 1)).toBeGreaterThan(0);
  const lines = told(before, after);
  expect(lines.filter((l) => l.includes('Skeleton') && l.includes(` ${lost(before, after, 1)} `))).toHaveLength(1);
  expect(lines.filter((l) => l.includes(String(lost(before, after, 0))))).toHaveLength(1);
});

it('poison: says what it takes at the start of the turn', () => {
  const before = swing(meet(dress(makeHero('fighter', 3), 'silvanus-venom'), ['goblin'], [200]), 0, HIT);
  const after = enemiesAct(before, MISS);
  expect(lost(before, after, 0)).toBeGreaterThan(0);
  expect(told(before, after).some((l) => l.includes(`${lost(before, after, 0)}`))).toBe(true);
});

it('Open Door: says what the answer to a miss takes', () => {
  const before = meet(dress(makeHero('monk', 3), 'open-door'), ['goblin'], [200]);
  const after = enemiesAct(before, [MISS, 10, HIT]);
  expect(lost(before, after, 0)).toBeGreaterThan(0);
  expect(told(before, after).some((l) => l.includes(`${lost(before, after, 0)} `))).toBe(true);
});

it("Tyche's Coin with two weapons: the miss, the second try and the other hand are all told", () => {
  const before = meet(dress(makeHero('rogue', 3, { subclassId: 'thief' }), 'tyche-coin'), ['goblin'], [200]);
  // Half of the times the coin doesn't fall.
  const tries = Array.from({ length: 30 }, (_, seed) => { setActiveRoller(seed); return swing(before, 0, [MISS, MISS, HIT]); });
  const after = tries.find((m) => m.state.log.some((l) => logLine('attacksAgain').test(l.text)))!;
  expect(after.state.attackEvents).toHaveLength(3);
  expect(told(before, after).filter((l) => /^(Critical! )?You (hit|miss) Goblin/.test(l))).toHaveLength(3);
});

it('goes on telling a fight so long that the oldest lines are thrown away', () => {
  let now = meet(knowing(hero('wizard', 3), 'fire-bolt'), ['goblin'], [200]);
  now = { ...now, state: { ...now.state, logSeq: 201, log: Array.from({ length: 200 }, (_, i) => ({ id: i + 1, text: `old ${i}`, kind: 'system' as const })) } };
  const after = cast(now, 'fire-bolt');
  expect(after.state.log).toHaveLength(200);
  expect(told(now, after).length).toBeGreaterThan(0);
});
