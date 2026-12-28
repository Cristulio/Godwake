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
