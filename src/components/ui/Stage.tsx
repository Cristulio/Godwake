import { useLayoutEffect, type ReactNode } from 'react';
import { Scene } from './Scene';

interface StageProps {
  /** Painting shown on the left. */
  scene: string;
  sceneLabel?: string;
  focus?: number;
  look?: number;
  title: ReactNode;
  kicker?: ReactNode;
  /** Words told over the painting. */
  caption?: ReactNode;
  wide?: boolean;
  /** Whoever stands in the painting. */
  cast?: ReactNode;
  /** Top of the panel: what you have, or which page you're on. */
  bar?: ReactNode;
  /** The way on, always in view at the foot of the panel. */
  actions?: ReactNode;
  children?: ReactNode;
}

/** The split every quiet screen shares: a painted place, and what can be done there beside it. */
export function Stage({ scene, sceneLabel, focus, look, title, kicker, caption, wide, cast, bar, actions, children }: StageProps) {
  // On a phone the page itself scrolls, and the next room must open at its top.
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
  }, []);

  return (
    <div className={`split ${wide ? 'split-wide' : ''}`}>
      <div className="split-view scene-enter">
        <Scene id={scene} label={sceneLabel} focus={focus} look={look}>
          {cast}
        </Scene>
        <div className="split-title">
          <h1>{title}</h1>
          {kicker && <p className="split-kicker">{kicker}</p>}
        </div>
      </div>
      {caption && <div className="split-caption">{caption}</div>}
      <div className="split-panel">
        <div className="split-bar">{bar}</div>
        <div className="split-body">{children}</div>
        {actions && <div className="split-actions">{actions}</div>}
      </div>
    </div>
  );
}
