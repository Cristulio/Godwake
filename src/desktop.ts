/** The Windows version has a window of its own. The website doesn't, and none of this ends up in it. */
export const IN_WINDOW = import.meta.env.MODE === 'lite';

type Native = typeof import('@neutralinojs/lib');
let native: Promise<Native | null> | undefined;

function reach(): Promise<Native | null> {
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
