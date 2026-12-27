import { create } from 'zustand';
import type { CombatState } from '../types/combat';

/** The fight in progress. gameStore saves it with the run, so a reload resumes it. */
interface CombatStoreState {
  combat: CombatState | null;
  setCombat: (combat: CombatState | null) => void;
}

export const useCombatStore = create<CombatStoreState>()((set) => ({
  combat: null,
  setCombat: (combat) => set({ combat }),
}));
