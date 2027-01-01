import { lazy, Suspense, useEffect } from 'react';
import { useGameStore } from './stores/gameStore';
import { useScreenStore } from './stores/screenStore';
import { TitleScreen } from './components/title/TitleScreen';
import { HubScreen } from './components/hub/HubScreen';
import { SettingsButton } from './components/ui/SettingsButton';
import { FeedbackModal } from './components/ui/FeedbackModal';
import { useSettingsStore } from './stores/settingsStore';
import { useCombatAudio } from './hooks/useCombatAudio';
import { useScreenMusic } from './hooks/useScreenMusic';
import { useArtAhead } from './hooks/useArtAhead';
import { Curtain } from './components/ui/Curtain';
import { useT } from './i18n/useT';

// Lazy-load screens that aren't on the critical path. Cuts the initial bundle
// and lets Cloudflare serve gameplay faster — the title/hub/delve loop covers
// 90%+ of session time anyway.
const IntroScreen = lazy(() =>
  import('./components/title/IntroScreen').then((m) => ({ default: m.IntroScreen })),
);
const CharacterCreationScreen = lazy(() =>
  import('./components/creation/CharacterCreationScreen').then((m) => ({
    default: m.CharacterCreationScreen,
  })),
);
const AscensionSelectScreen = lazy(() =>
  import('./components/title/AscensionSelectScreen').then((m) => ({
    default: m.AscensionSelectScreen,
  })),
);
const DruidGroveScreen = lazy(() =>
  import('./components/hub/DruidGroveScreen').then((m) => ({ default: m.DruidGroveScreen })),
);
const LibraryScreen = lazy(() =>
  import('./components/library/LibraryScreen').then((m) => ({ default: m.LibraryScreen })),
);
const InventoryScreen = lazy(() =>
  import('./components/inventory/InventoryScreen').then((m) => ({ default: m.InventoryScreen })),
);
const ReincarnationReveal = lazy(() =>
  import('./components/lore/ReincarnationReveal').then((m) => ({
    default: m.ReincarnationReveal,
  })),
);
const EndingScreen = lazy(() =>
  import('./components/lore/EndingScreen').then((m) => ({
    default: m.EndingScreen,
  })),
);
const LevelUpScreen = lazy(() =>
  import('./components/level/LevelUpScreen').then((m) => ({ default: m.LevelUpScreen })),
);
const QuirksTutorial = lazy(() =>
  import('./components/lore/QuirksTutorial').then((m) => ({ default: m.QuirksTutorial })),
);
const PaidBackCard = lazy(() => import('./components/system/PaidBackCard').then((m) => ({ default: m.PaidBackCard })));
const UnlockTutorialCard = lazy(() =>
  import('./components/system/UnlockTutorialCard').then((m) => ({
    default: m.UnlockTutorialCard,
  })),
);
const SoulVoice = lazy(() =>
  import('./components/lore/SoulVoice').then((m) => ({ default: m.SoulVoice })),
);
const AchievementToast = lazy(() =>
  import('./components/system/AchievementToast').then((m) => ({
    default: m.AchievementToast,
  })),
);
// DelveScreen pulls all combat code + the 1.5k-line MonsterPortrait library.
// Lazy so the title/hub loop loads fast; delve chunk warms when the player
// first descends.
const DelveScreen = lazy(() =>
  import('./components/delve/DelveScreen').then((m) => ({ default: m.DelveScreen })),
);
const SpoilsScreen = lazy(() =>
  import('./components/spoils/SpoilsScreen').then((m) => ({ default: m.SpoilsScreen })),
);

// Warm the lazy chunks the player is most likely to open next, during browser
// idle time, so the next navigation hits a warm module cache instead of the
// loading fallback. The specifiers MIRROR the lazy() imports above, so each
// thunk resolves the very same chunk Suspense will later request. Best-effort:
// re-fetches dedupe in the module cache and failures are swallowed. DelveScreen
// is the heavy one (combat + portraits), so warming it from the hub kills the
// worst flash — the descent into a run.
const PREFETCH: Partial<Record<string, (() => Promise<unknown>)[]>> = {
  title: [() => import('./components/title/AscensionSelectScreen')],
  hub: [
    () => import('./components/delve/DelveScreen'),
    () => import('./components/lore/SoulVoice'),
    () => import('./components/inventory/InventoryScreen'),
    () => import('./components/library/LibraryScreen'),
  ],
  'ascension-select': [() => import('./components/delve/DelveScreen')],
  intro: [() => import('./components/delve/DelveScreen'), () => import('./components/lore/SoulVoice')],
  delve: [
    () => import('./components/spoils/SpoilsScreen'),
    () => import('./components/level/LevelUpScreen'),
  ],
  spoils: [() => import('./components/delve/DelveScreen')],
};

function ScreenFallback() {
  const { t } = useT();
  return (
    <div className="screen-loading min-h-[calc(100*var(--vh))] flex items-center justify-center">
      <p className="section-title animate-pulse">{t('ui.loading')}</p>
    </div>
  );
}

function ScreenMusic() {
  useScreenMusic();
  return null;
}

function App() {
  const screen = useGameStore((s) => s.screen);
  const taunt = useGameStore((s) => s.taunt);
  const dismissTaunt = useGameStore((s) => s.dismissTaunt);
  const markIntroSeen = useGameStore((s) => s.markIntroSeen);
  const hasReincarnated = useGameStore((s) => s.hasReincarnated);
  const quirksTutorialSeen = useGameStore((s) => s.quirksTutorialSeen);
  const markQuirksTutorialSeen = useGameStore((s) => s.markQuirksTutorialSeen);
  const tutorialQueue = useGameStore((s) => s.tutorialQueue);
  const dismissTutorial = useGameStore((s) => s.dismissTutorial);
  const hubUnlockQueue = useGameStore((s) => s.hubUnlockQueue);
  const dismissHubTutorial = useGameStore((s) => s.dismissHubTutorial);
  const achievementToasts = useGameStore((s) => s.achievementToasts);
  const dismissAchievementToast = useGameStore((s) => s.dismissAchievementToast);
  const locale = useSettingsStore((s) => s.locale);
  const stripes = useSettingsStore((s) => s.stripes);

  // Keep <html lang> in step with the active locale: correct for screen readers,
  // and it stops the browser offering to machine-translate a page it thinks is in
  // the "wrong" language (the notranslate opt-out in index.html is the hard guard).
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Combat SFX reaction — fires spell/ability/enemy sounds off the combat
  // event stream regardless of which screen is mounted.
  useCombatAudio();
  useArtAhead();

  // Prefetch the chunks for the screens likely to follow this one, on idle, so
  // navigation lands on a warm cache instead of the loading fallback.
  useEffect(() => {
    const thunks = PREFETCH[screen];
    if (!thunks) return;
    const warm = () => {
      for (const thunk of thunks) thunk().catch(() => {});
    };
    const ric: typeof window.requestIdleCallback | undefined = window.requestIdleCallback;
    if (ric) {
      const id = ric(warm);
      return () => window.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(warm, 300);
    return () => window.clearTimeout(id);
  }, [screen]);

  // A voice is heard in the place where it speaks, and the next screen opens after it.
  // What the town has to teach before a descent comes first.
  const leavingTown = useScreenStore((s) => s.pendingDescent && s.hubUnlockQueue.length > 0);
  const voice = leavingTown ? null : taunt;
  // Windows wait their turn, so there is never more than one up: whatever just
  // opened mid-run, then (in town) the quirks, then town unlocks.
  const pendingUnlock = voice ? undefined : tutorialQueue[0];
  const calmInTown = !voice && !pendingUnlock && screen === 'hub';
  const paidBack = useGameStore((s) => s.paidBack !== null) && calmInTown;
  const showQuirksTutorial = calmInTown && !paidBack && hasReincarnated && !quirksTutorialSeen;
  const pendingHubUnlock = calmInTown && !paidBack && !showQuirksTutorial ? hubUnlockQueue[0] : undefined;

  let content;
  switch (screen) {
    case 'title':
      content = <TitleScreen />;
      break;
    case 'ascension-select':
      content = <AscensionSelectScreen />;
      break;
    case 'character-creation':
      content = <CharacterCreationScreen />;
      break;
    case 'intro':
      content = <IntroScreen onComplete={markIntroSeen} />;
      break;
    case 'hub':
      content = <HubScreen />;
      break;
    case 'druid-grove':
      content = <DruidGroveScreen />;
      break;
    case 'delve':
      content = <DelveScreen />;
      break;
    case 'spoils':
      content = <SpoilsScreen />;
      break;
    case 'codex':
      content = <LibraryScreen />;
      break;
    case 'inventory':
      content = <InventoryScreen />;
      break;
    case 'reincarnation':
      content = <ReincarnationReveal />;
      break;
    case 'ending':
      content = <EndingScreen />;
      break;
    case 'level-up':
      content = <LevelUpScreen />;
      break;
    default:
      content = <TitleScreen />;
  }

  return (
    <div className={stripes ? 'app app-stripes' : 'app'} data-screen={screen}>
      <Suspense fallback={<ScreenFallback />}>
        {/* Keyed on `screen` so each route change remounts and replays the
            scene fade. */}
        <div key={voice ? 'voice' : screen} className="screen animate-scene-in">
          {voice ? <SoulVoice key={`${voice.speaker}${voice.seed}${voice.line ?? voice.context}`} {...voice} onDismiss={dismissTaunt} /> : content}
        </div>
        {/* In here with the screens: while the next one loads, the last one is still up and hasn't stopped its music yet. */}
        <ScreenMusic />
        <Curtain />
      </Suspense>
      {paidBack && (
        <Suspense fallback={null}>
          <PaidBackCard />
        </Suspense>
      )}
      {showQuirksTutorial && (
        <Suspense fallback={null}>
          <QuirksTutorial onDismiss={markQuirksTutorialSeen} />
        </Suspense>
      )}
      {pendingUnlock && (
        <Suspense fallback={null}>
          <UnlockTutorialCard featureId={pendingUnlock} onDismiss={dismissTutorial} />
        </Suspense>
      )}
      {pendingHubUnlock && (
        <Suspense fallback={null}>
          <UnlockTutorialCard featureId={pendingHubUnlock} onDismiss={dismissHubTutorial} />
        </Suspense>
      )}
      {achievementToasts.length > 0 && (
        <Suspense fallback={null}>
          <AchievementToast
            key={achievementToasts[0]}
            id={achievementToasts[0]}
            onDismiss={dismissAchievementToast}
          />
        </Suspense>
      )}
      <SettingsButton />
      <FeedbackModal />
    </div>
  );
}

export default App;
