import { useEffect, useLayoutEffect, type ReactNode } from 'react';
import { Scene } from './Scene';

interface OpenStageProps {
  /** Painting that fills the window. */
  scene?: string;
  /** Where the hero's feet are in it, in scene pixels: the painting moves until they stand beside the column. */
  look?: number;
  /** Something else than the painting behind everything. */
  picture?: ReactNode;
  /** The hero looks left, so the column goes on the right, behind their back. */
  flip?: boolean;
  /** Whoever stands in the painting. */
  cast?: ReactNode;
  title: ReactNode;
  kicker?: ReactNode;
  /** What is told about the place, before the choices. */
  caption?: ReactNode;
  /** What the hero carries, in the top corner. */
  bar?: ReactNode;
  /** A second column, on the other side of the hero. */
  aside?: ReactNode;
  /** The way on, in the bottom corner. */
  actions?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/** 1 to 9 take the card with that number, and Enter takes the way on. */
function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (/^[1-9]$/.test(e.key)) document.querySelectorAll<HTMLButtonElement>('.open button.card')[Number(e.key) - 1]?.click();
  else if (e.key === 'Enter' && !(e.target as Element).closest?.('button, a')) document.querySelector<HTMLButtonElement>('.open-on > .btn-main')?.click();
}

/** The place fills the window, as in a fight. What can be done stands in a column beside the hero. */
export function OpenStage({ scene, look, picture, flip, cast, title, kicker, caption, bar, aside, actions, className = '', children }: OpenStageProps) {
  // On a phone the page itself scrolls, and the next room must open at its top.
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
  }, []);
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={`open ${flip ? 'open-flip' : ''} ${className}`}>
      <div className="open-view scene-enter">
        {picture ?? (
          <Scene id={scene!} look={look}>
            {cast}
          </Scene>
        )}
      </div>
      <section className="open-side">
        <header>
          <h1>{title}</h1>
          {kicker && <p className="open-kicker">{kicker}</p>}
          {caption && <div className="open-told">{caption}</div>}
        </header>
        <div className="open-body">{children}</div>
      </section>
      {aside && <section className="open-aside">{aside}</section>}
      {bar && <div className="open-bar">{bar}</div>}
      {actions && <div className="open-on">{actions}</div>}
    </div>
  );
}
