/**
 * Everything drawn in pixels sits on whole screen pixels, whatever the zoom or the Windows scaling,
 * and the whole page grows with the window, so a big screen shows the same game larger instead of smaller words.
 */

/** The smallest page the game is laid out for, at three CSS pixels per art pixel. */
const PAGE = { width: 1280, height: 800 };
const ART = 3;
/** Pages no taller than this need tighter controls; the lowest ones, smaller portraits too. */
const SHORT = 860;
const LOWEST = 800;

let zoom = 1;

/** How much the page grows: the most whole screen pixels per art pixel that still leave room for a full page. */
export function pageZoom(width: number, height: number, ratio: number): number {
  const cell = Math.floor(ART * Math.min((width * ratio) / PAGE.width, (height * ratio) / PAGE.height) + 1e-6);
  return Math.max(1, cell / ART / ratio);
}

/** Screen pixels in one length unit of the page. */
export const screenRatio = () => (window.devicePixelRatio || 1) * zoom;

/** The window, in the page's own units. */
export const pageSize = () => ({ width: window.innerWidth / zoom, height: window.innerHeight / zoom });

/** Where an element is, in the page's own units. The browser answers in the window's. */
export function pageBox(e: Element): DOMRect {
  const r = e.getBoundingClientRect();
  return zoom === 1 ? r : new DOMRect(r.x / zoom, r.y / zoom, r.width / zoom, r.height / zoom);
}

/** The CSS size of one art pixel: the whole number of screen pixels closest to `nominal`. */
export function wholePixel(nominal: number, ratio = screenRatio()): number {
  return Math.max(1, Math.round(nominal * ratio)) / ratio;
}

/** The shortest whole CSS length that is also a whole number of screen pixels. Edges placed on it never blur. */
export function cleanStep(ratio = screenRatio()): number {
  for (let n = 1; n <= 20; n++) if (Math.abs(n * ratio - Math.round(n * ratio)) < 1e-4) return n;
  return 1 / ratio;
}

/**
 * Keeps on the page: `--ui` (how much it grows), `--dp` (one screen pixel), `--snap` (where edges may fall)
 * and `--px1` to `--px4` (one art pixel at each size). `data-short` marks a low page.
 */
export function watchPixelRatio(): () => void {
  const root = document.documentElement;
  const write = () => {
    zoom = pageZoom(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    root.style.setProperty('--ui', `${zoom}`);
    root.style.setProperty('--dp', `${1 / screenRatio()}px`);
    root.style.setProperty('--snap', `${cleanStep()}px`);
    for (const n of [1, 2, 3, 4]) root.style.setProperty(`--px${n}`, `${wholePixel(n)}px`);
    const { height } = pageSize();
    if (height > SHORT) delete root.dataset.short;
    else root.dataset.short = height > LOWEST ? '' : 'lowest';
  };
  write();
  window.addEventListener('resize', write);
  return () => window.removeEventListener('resize', write);
}
