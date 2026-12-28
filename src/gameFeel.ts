import { IN_WINDOW, keepKey, setFullScreen } from './desktop';
import { useSettingsStore } from './stores/settingsStore';

/** Where typing and copying still make sense. */
const TEXT = 'input, textarea, .crash-details';
const inText = (e: Event) => e.target instanceof Element && e.target.closest(TEXT) !== null;

/** What a browser does with these keys has no place in a game window. */
function isBrowserKey(e: KeyboardEvent): boolean {
  if (/^F(3|5|7|12)$/.test(e.key)) return true;
  if (e.altKey && /^Arrow(Left|Right)$/.test(e.key)) return true;
  return (e.ctrlKey || e.metaKey) && /^([rfgpsuojhdltnw+\-=0])$/i.test(e.key);
}

/** Turns off what gives away that the game is drawn by a browser. */
export function behaveLikeAGame(): void {
  document.addEventListener('contextmenu', (e) => {
    if (!inText(e)) e.preventDefault();
  });
  document.addEventListener('dragstart', (e) => e.preventDefault());
  // The middle button would start the browser's own scrolling.
  document.addEventListener('mousedown', (e) => {
    if (e.button === 1) e.preventDefault();
  });
  if (!IN_WINDOW) return;
  keepKey();

  window.addEventListener('wheel', (e) => e.ctrlKey && e.preventDefault(), { passive: false });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'F11' || (e.altKey && e.key === 'Enter')) {
      e.preventDefault();
      const { fullScreen, setFullScreen: choose } = useSettingsStore.getState();
      choose(!fullScreen);
    } else if (isBrowserKey(e)) e.preventDefault();
  });
  // The tests ask for a plain window, to keep out of the way.
  if (new URLSearchParams(location.search).has('windowed')) return;
  void setFullScreen(useSettingsStore.getState().fullScreen);
  useSettingsStore.subscribe((now, before) => {
    if (now.fullScreen !== before.fullScreen) void setFullScreen(now.fullScreen);
  });
}
