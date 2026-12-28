import { afterEach, expect, it, vi } from 'vitest';

const lib = { init: vi.fn(), window: { isFullScreen: vi.fn(async () => false), setFullScreen: vi.fn(async () => {}), exitFullScreen: vi.fn(async () => {}) }, app: { exit: vi.fn(async () => {}) } };
vi.mock('@neutralinojs/lib', () => lib);
afterEach(() => { sessionStorage.clear(); vi.clearAllMocks(); vi.resetModules(); delete (window as { NL_TOKEN?: string }).NL_TOKEN; });

it('never wakes the library without a key: it would throw the page away', async () => {
  const { setFullScreen, quitGame, keepKey } = await import('./desktop');
  keepKey();
  await setFullScreen(true);
  await quitGame();
  expect(lib.init).not.toHaveBeenCalled();
});

it('the key of the first page still opens the window after a reload', async () => {
  (window as { NL_TOKEN?: string }).NL_TOKEN = 'a.key';
  (await import('./desktop')).keepKey();
  delete (window as { NL_TOKEN?: string }).NL_TOKEN;
  vi.resetModules();
  await (await import('./desktop')).setFullScreen(true);
  expect(lib.window.setFullScreen).toHaveBeenCalledOnce();
});
