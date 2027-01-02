import { Painter } from './painter';

/** Nothing when the graphics card can't. Whatever it had already given is let go: a page only gets a few. */
export function openPainter(canvas: HTMLCanvasElement): Painter | null {
  try {
    return new Painter(canvas);
  } catch {
    canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
}
