import { useLayoutEffect } from 'react';
import { loadPicture, missingPictures } from '../../assets/pictures';
import { useGameStore } from '../../stores/gameStore';

/** On a very slow connection the screen opens anyway. */
const PATIENCE_MS = 1500;

/**
 * Holds a new screen back until its pictures can be drawn, so it opens whole.
 * They are loaded ahead, so there is almost never anything to wait for. It goes
 * after the screen, inside the same Suspense, to run once the screen is in the page.
 */
export function Curtain() {
  const place = useGameStore((s) => `${s.screen} ${s.delve?.currentRoomIdx} ${s.delve?.phase} ${s.combat !== null} ${s.taunt !== null}`);
  useLayoutEffect(() => {
    const missing = missingPictures(document);
    if (missing.length === 0) return;
    const root = document.documentElement;
    const open = () => delete root.dataset.curtain;
    root.dataset.curtain = 'down';
    const timer = setTimeout(open, PATIENCE_MS);
    let current = true;
    void Promise.all(missing.map((url) => loadPicture(url))).then(() => current && open());
    return () => {
      current = false;
      clearTimeout(timer);
      open();
    };
  }, [place]);
  return null;
}
