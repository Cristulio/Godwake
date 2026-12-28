import { useCallback, useEffect, useState } from 'react';

interface Pace {
  /** How long the pointer has to stay before anything changes. */
  rest: number;
  /** How long the last thing stays up once the pointer has left it for nothing. */
  linger: number;
}

/**
 * What the pointer has settled on, which is not everything it crosses. `point`
 * says where it is now; `settled` follows once it stays. With `now` there is no wait:
 * the keyboard never passes over things.
 */
export function useRest<T extends string>({ rest, linger }: Pace) {
  const [at, setAt] = useState<T | null>(null);
  const [settled, setSettled] = useState<T | null>(null);
  useEffect(() => {
    if (at === settled) return;
    const timer = setTimeout(() => setSettled(at), at === null ? linger : rest);
    return () => clearTimeout(timer);
  }, [at, settled, rest, linger]);
  const point = useCallback((to: T | null, now = false) => {
    setAt(to);
    if (now) setSettled(to);
  }, []);
  /** Leave, unless the pointer is already somewhere else. */
  const leave = useCallback((from: T) => setAt((was) => (was === from ? null : was)), []);
  return { at, settled, point, leave };
}
