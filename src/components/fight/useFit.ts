import { useLayoutEffect, useReducer, useRef, useState, type RefObject } from 'react';

/** 0: every button says everything. 1: two lines of it. 2: the same on a lower button. 3: one line. 4: only its name. */
const LOW = 2, TIGHTEST = 4;

/** How much the moves can say and still be all in the window. `what` is what they have to say: it's measured again when that changes. */
export function useFit(what: string): [side: RefObject<HTMLDivElement | null>, fit: number] {
  const side = useRef<HTMLDivElement>(null), [fit, setFit] = useState(0), [size, resized] = useReducer((n: number) => n + 1, 0);
  useLayoutEffect(() => {
    window.addEventListener('resize', resized);
    return () => window.removeEventListener('resize', resized);
  }, []);
  useLayoutEffect(() => {
    const all = side.current!, moves = all.querySelector('.fight-moves')!;
    let n = -1;
    do {
      all.dataset.fit = `${++n}`;
      all.classList.toggle('fight-tight', n >= LOW);
    } while (n < TIGHTEST && moves.scrollHeight > moves.clientHeight + 1);
    setFit(n);
  }, [what, size]);
  return [side, fit];
}
