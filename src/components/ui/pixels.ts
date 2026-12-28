/** Everything drawn in pixels sits on whole screen pixels, whatever the zoom or the Windows scaling. */

const deviceRatio = () => window.devicePixelRatio || 1;

/** The CSS size of one art pixel: the whole number of screen pixels closest to `nominal`. */
export function wholePixel(nominal: number, ratio = deviceRatio()): number {
  return Math.max(1, Math.round(nominal * ratio)) / ratio;
}

/** The shortest whole CSS length that is also a whole number of screen pixels. Edges placed on it never blur. */
export function cleanStep(ratio = deviceRatio()): number {
  for (let n = 1; n <= 20; n++) if (Math.abs(n * ratio - Math.round(n * ratio)) < 1e-4) return n;
  return 1 / ratio;
}

/** Keeps `--dp` (one screen pixel), `--snap` (where edges may fall) and `--px1` to `--px4` (one art pixel at each size) right on the page. */
export function watchPixelRatio(): () => void {
  const root = document.documentElement.style;
  const write = () => {
    root.setProperty('--dp', `${1 / deviceRatio()}px`);
    root.setProperty('--snap', `${cleanStep()}px`);
    for (const n of [1, 2, 3, 4]) root.setProperty(`--px${n}`, `${wholePixel(n)}px`);
  };
  write();
  window.addEventListener('resize', write);
  return () => window.removeEventListener('resize', write);
}
