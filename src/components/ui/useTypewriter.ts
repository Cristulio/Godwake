import { useEffect, useState } from 'react';

const TICK_MS = 24;

/** Lets a line appear letter by letter. `finish` shows the rest at once. */
export function useTypewriter(text: string) {
  const [state, setState] = useState({ text, n: 0 });
  const n = state.text === text ? state.n : 0;
  const done = n >= text.length;

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setState((s) => ({ text, n: (s.text === text ? s.n : 0) + 1 })), TICK_MS);
    return () => clearInterval(id);
  }, [done, text]);

  return { shown: text.slice(0, n), rest: text.slice(n), done, finish: () => setState({ text, n: text.length }) };
}
