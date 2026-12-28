/** The Windows version has a window of its own. The website doesn't, and none of this ends up in it. */
export const IN_WINDOW = import.meta.env.MODE === 'lite';

const TOKEN = 'NL_TOKEN';

/**
 * The shell gives its key to the first page only, and the library throws the whole page away when it has none.
 * Kept from the start, the key survives a reload.
 */
export function keepKey(): void {
  const key = (window as { NL_TOKEN?: string }).NL_TOKEN;
  if (key) sessionStorage.setItem(TOKEN, key);
}

type Native = typeof import('@neutralinojs/lib');
let native: Promise<Native | null> | undefined;

function reach(): Promise<Native | null> {
  if (!sessionStorage.getItem(TOKEN)) return Promise.resolve(null);
  native ??= import('@neutralinojs/lib')
    .then((lib) => {
      lib.init();
      return lib;
    })
    .catch(() => null);
  return native;
}

export async function setFullScreen(on: boolean): Promise<void> {
  const lib = await reach();
  if (!lib || (await lib.window.isFullScreen()) === on) return;
  await (on ? lib.window.setFullScreen() : lib.window.exitFullScreen());
}

export async function quitGame(): Promise<void> {
  await (await reach())?.app.exit();
}
