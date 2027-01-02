import { withoutSfx } from '../audio';

let rehearsing = false;

/** Resolves something only to see what it would do: no sound, and nothing goes into the soul's record. */
export function rehearse<T>(act: () => T): T {
  const before = rehearsing;
  rehearsing = true;
  try {
    return withoutSfx(act);
  } finally {
    rehearsing = before;
  }
}

export const isRehearsal = () => rehearsing;

let best = false;

/** In a rehearsal, what comes out at random comes out at its best or at its worst, so both can be told. */
export const rehearseWith = (luck: 'best' | 'worst'): void => { best = luck === 'best'; };

/** A share between `low` and `high`, at random. `throwIt` gives a number from 0 to 1. */
export const atRandom = (low: number, high: number, throwIt: () => number): number =>
  rehearsing ? (best ? high : low) : low + (high - low) * throwIt();
