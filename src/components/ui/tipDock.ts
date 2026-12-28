import { createContext } from 'react';

export interface Dock {
  panel: HTMLElement;
  /** Whose note is up: a note's own id, or an enemy's. */
  shown: string | null;
  point: (id: string | null, now?: boolean) => void;
  leave: (id: string) => void;
}

/** Where notes open while a fight is on screen: one fixed panel, so they never cover anything. */
export const TipDock = createContext<Dock | null>(null);
