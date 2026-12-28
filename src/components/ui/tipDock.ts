import { createContext } from 'react';

/** Where notes open while a fight is on screen: one fixed panel, so they never cover anything. */
export const TipDock = createContext<HTMLElement | null>(null);
