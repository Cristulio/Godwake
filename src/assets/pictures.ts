/** Pictures fetched and decoded before anything needs them, and kept so they never have to be again. */
const loads = new Map<string, Promise<void>>();
const drawn = new Set<string>();
const kept: HTMLImageElement[] = [];

const absolute = (url: string) => new URL(url, document.baseURI).href;

/** `ahead`: nobody is waiting for it, so whatever somebody waits for goes first. */
export function loadPicture(url: string, ahead = false): Promise<void> {
  const key = absolute(url);
  let load = loads.get(key);
  if (!load) {
    const img = new Image();
    img.fetchPriority = ahead ? 'low' : 'high';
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
/** A browser opens six roads to the same place at most, and somebody may need one. */
const AT_ONCE = 4;

/** Fetch these next, in this order. What was waiting from an earlier call goes behind them. */
export function loadAhead(urls: string[]): void {
  const wanted = new Set(urls);
  queue = [...wanted, ...queue.filter((u) => !wanted.has(u))].filter((u) => !loads.has(absolute(u)));
  pump();
}

let waiting: (() => void)[] = [];

/** Once nothing is being fetched ahead. What is heavy, and has something to show meanwhile, goes then. */
export const quiet = (): Promise<void> => (busy || queue.length ? new Promise((done) => waiting.push(done)) : Promise.resolve());

function pump() {
  while (busy < AT_ONCE && queue.length > 0) {
    busy++;
    void loadPicture(queue.shift()!, true).then(() => {
      busy--;
      pump();
    });
  }
  if (busy) return;
  for (const go of waiting) go();
  waiting = [];
}

function pictureOf(e: Element): string | null | undefined {
  if (e instanceof HTMLElement && e.tagName !== 'IMG') return /url\("?([^")]+)/.exec(e.style.backgroundImage)?.[1];
  return e.getAttribute(e.tagName === 'IMG' ? 'src' : 'href');
}

/** Every picture inside `root`, and inside the window, that isn't ready to draw yet. The ones marked `data-behind` don't count: they come in behind what there is to read, which never waits for them. */
export function missingPictures(root: ParentNode): string[] {
  const missing = new Set<string>();
  for (const e of root.querySelectorAll('img, image, .icon, .cast-crop > i')) {
    const url = e.hasAttribute('data-behind') ? null : pictureOf(e);
    if (!url || drawn.has(absolute(url))) continue;
    const box = e.getBoundingClientRect();
    if (box.top <= window.innerHeight && box.bottom >= 0) missing.add(absolute(url));
  }
  return [...missing];
}
