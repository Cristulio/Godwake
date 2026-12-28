/** Pictures fetched and decoded before anything needs them, and kept so they never have to be again. */
const loads = new Map<string, Promise<void>>();
const drawn = new Set<string>();
const kept: HTMLImageElement[] = [];

const absolute = (url: string) => new URL(url, document.baseURI).href;

export function loadPicture(url: string): Promise<void> {
  const key = absolute(url);
  let load = loads.get(key);
  if (!load) {
    const img = new Image();
    img.src = key;
    load = img.decode().then(
      () => {
        drawn.add(key);
        kept.push(img);
      },
      () => {
        // Let the next screen that wants it try again.
        loads.delete(key);
      },
    );
    loads.set(key, load);
  }
  return load;
}

let queue: string[] = [];
let busy = 0;
const AT_ONCE = 6;

/** Fetch these next, in this order. What was waiting from an earlier call goes behind them. */
export function loadAhead(urls: string[]): void {
  const wanted = new Set(urls);
  queue = [...wanted, ...queue.filter((u) => !wanted.has(u))].filter((u) => !loads.has(absolute(u)));
  pump();
}

function pump() {
  while (busy < AT_ONCE && queue.length > 0) {
    busy++;
    void loadPicture(queue.shift()!).then(() => {
      busy--;
      pump();
    });
  }
}

function pictureOf(e: Element): string | null | undefined {
  if (e instanceof HTMLElement && e.tagName !== 'IMG') return /url\("?([^")]+)/.exec(e.style.backgroundImage)?.[1];
  return e.getAttribute(e.tagName === 'IMG' ? 'src' : 'href');
}

/** Every picture inside `root`, and inside the window, that isn't ready to draw yet. */
export function missingPictures(root: ParentNode): string[] {
  const missing = new Set<string>();
  for (const e of root.querySelectorAll('img, image, .icon, .cast-crop > i')) {
    const url = pictureOf(e);
    if (!url || drawn.has(absolute(url))) continue;
    const box = e.getBoundingClientRect();
    if (box.top <= window.innerHeight && box.bottom >= 0) missing.add(absolute(url));
  }
  return [...missing];
}
