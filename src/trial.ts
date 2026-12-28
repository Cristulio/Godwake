import { IN_WINDOW } from './desktop';

/** The new fights can be tried on their own, next to the real game, until the owner approves them. Nothing here is saved. */
export const TRIAL = (IN_WINDOW || import.meta.env.DEV) && new URLSearchParams(window.location.search).has('trial');

function go(change: (q: URLSearchParams) => void) {
  const q = new URLSearchParams(window.location.search);
  change(q);
  const rest = q.toString().replace(/=(?=&|$)/g, '');
  window.location.assign(window.location.pathname + (rest && `?${rest}`));
}

export const openTrial = () => go((q) => q.set('trial', ''));
export const leaveTrial = () => go((q) => q.delete('trial'));

/** Keeps the trial's hero away from the player's save. */
export function passingStorage(): Storage {
  const kept = new Map<string, string>();
  return {
    get length() { return kept.size; },
    clear: () => kept.clear(),
    getItem: (k) => kept.get(k) ?? null,
    key: (i) => [...kept.keys()][i] ?? null,
    removeItem: (k) => void kept.delete(k),
    setItem: (k, v) => void kept.set(k, v),
  };
}
