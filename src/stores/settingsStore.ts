import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { LOCALES, DEFAULT_LOCALE, type Locale } from '../i18n/locale';

/**
 * First-run language guess from the browser. A new player with no stored
 * preference gets their browser's language if we ship it (currently es), else
 * English — so a Spanish browser lands on our native es instead of reaching for
 * the (now-disabled) Google Translate. Returning players keep their persisted
 * choice; this only seeds the default the persist layer may override.
 */
export function detectInitialLocale(): Locale {
  try {
    const tags = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const tag of tags) {
      const base = tag?.toLowerCase().split('-')[0];
      const hit = LOCALES.find((l) => l === base);
      if (hit) return hit;
    }
  } catch {
    // No navigator (SSR / tests) — fall through to the default.
  }
  return DEFAULT_LOCALE;
}

/**
 * Gameplay settings, split out of the god gameStore so they:
 *  - persist independently of save slots (a player should keep their turn-
 *    timing preferences when they switch slots or wipe a save)
 *  - don't re-render every consumer when unrelated gameStore fields change
 *
 * Audio + UI overlay settings are NOT here — audio has its own store in
 * `audioStore.ts`, and UI overlays (taunt, etc.) belong to the run/UI
 * domain in gameStore until that's split too.
 */
interface SettingsState {
  /** Animation/turn-pacing multiplier. 1 = normal, 2 = fast, 4 = very fast. */
  speedMultiplier: 1 | 2 | 4;
  /** Delay (ms, pre-speed-multiplier) before auto-ending a turn with no actions remaining. */
  autoEndTurnDelayMs: number;
  /** When true, the player's combat turns are played automatically by the shared action policy. */
  autoBattle: boolean;
  /** Old-television stripes over the picture. */
  stripes: boolean;
  /** The Windows version fills the screen. The website ignores it. */
  fullScreen: boolean;
  /** Display language for the whole game. */
  locale: Locale;
  /** The spells each class keeps at hand in a fight. A class that never chose has none here, and gets the first ones it knows. */
  quickSpells: Partial<Record<string, string[]>>;
  /** How tall the fight's log is, as a share of the window. Null: as tall as the game thinks best. */
  logHeight: number | null;
  /** True once the player has cleared the first-run welcome (language + alpha notice). */
  firstRunSeen: boolean;

  setSpeed: (s: 1 | 2 | 4) => void;
  setAutoEndTurnDelay: (ms: number) => void;
  setAutoBattle: (on: boolean) => void;
  setStripes: (on: boolean) => void;
  setFullScreen: (on: boolean) => void;
  setLocale: (l: Locale) => void;
  setQuickSpells: (classId: string, spells: string[]) => void;
  setLogHeight: (share: number | null) => void;
  markFirstRunSeen: () => void;
}

/** How long a spent turn waits before it ends by itself. */
const AUTO_END_MS = 500;
const OLD_AUTO_END_MS = 1100;

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      speedMultiplier: 1,
      autoEndTurnDelayMs: AUTO_END_MS,
      autoBattle: false,
      stripes: false,
      fullScreen: true,
      locale: detectInitialLocale(),
      quickSpells: {},
      logHeight: null,
      firstRunSeen: false,
      setSpeed: (s) => set({ speedMultiplier: s }),
      setAutoEndTurnDelay: (ms) =>
        set({ autoEndTurnDelayMs: Math.max(200, Math.min(3000, Math.round(ms))) }),
      setAutoBattle: (on) => set({ autoBattle: on }),
      setStripes: (on) => set({ stripes: on }),
      setFullScreen: (on) => set({ fullScreen: on }),
      setLocale: (l) => set({ locale: l }),
      setQuickSpells: (classId, spells) => set((s) => ({ quickSpells: { ...s.quickSpells, [classId]: spells } })),
      setLogHeight: (logHeight) => set({ logHeight }),
      markFirstRunSeen: () => set({ firstRunSeen: true }),
    }),
    {
      name: 'godwake-settings',
      storage: createJSONStorage(() => localStorage),
      version: 3,
      // v1→v2 only ADDS `locale`; keep every prior field, let locale fall to its
      // default so existing players don't lose their pacing prefs.
      // v2→v3: whoever never moved the turn-end pause gets the shorter one.
      migrate: (persisted, version) => {
        const saved = persisted as Partial<SettingsState>;
        return version < 3 && saved.autoEndTurnDelayMs === OLD_AUTO_END_MS ? { ...saved, autoEndTurnDelayMs: AUTO_END_MS } : saved;
      },
      // Migrate from the legacy slot-0 key — older saves still carry these
      // fields. Read once on first load; thereafter this store is canonical.
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) return;
        // If a player had settings in slot 0 (pre-split), pull them in.
        try {
          const legacy = localStorage.getItem('godwake-save-slot-0');
          if (!legacy) return;
          const wrapper = JSON.parse(legacy);
          const inner = wrapper?.state;
          if (!inner) return;
          // Only migrate values that are still at their pristine defaults
          // here; if the user has already touched the new store, respect it.
          if (state.speedMultiplier === 1 && typeof inner.speedMultiplier === 'number') {
            state.speedMultiplier =
              inner.speedMultiplier === 4 ? 4 : inner.speedMultiplier === 2 ? 2 : 1;
          }
          if (state.autoEndTurnDelayMs === AUTO_END_MS && typeof inner.autoEndTurnDelayMs === 'number' && inner.autoEndTurnDelayMs !== OLD_AUTO_END_MS) {
            state.autoEndTurnDelayMs = Math.max(200, Math.min(3000, inner.autoEndTurnDelayMs));
          }
        } catch {
          /* legacy parse failure is non-fatal */
        }
      },
    },
  ),
);
