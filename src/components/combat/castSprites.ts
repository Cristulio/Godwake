import manifest from '../../assets/sprites/cast/manifest.json';

/** Pixel measurements of one frame of a creature's sheet (idle, breath, strike, hurt). */
export interface CastFrame {
  w: number;
  h: number;
  /** x of the body's centre line inside the frame. */
  ax: number;
  /** Width of the body itself, weapon and tail left out. */
  body: number;
  /** Centre x, centre y and half-size of the head, for portraits. */
  face: [number, number, number];
  /** Pixels the creature floats above the ground. */
  hover?: number;
}

const FRAMES = manifest as unknown as Record<string, CastFrame>;

const URLS = import.meta.glob<string>('../../assets/sprites/cast/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export type CastPose = 'idle' | 'strike' | 'hurt';
export const POSE_FRAME: Record<CastPose, number> = { idle: 0, strike: 2, hurt: 3 };

export function hasCastSprite(id: string): boolean {
  return id in FRAMES;
}

export function castIds(): string[] {
  return Object.keys(FRAMES);
}

export function castFrame(id: string): CastFrame {
  return FRAMES[id] ?? FRAMES.goblin;
}

export function castUrl(id: string): string {
  const key = hasCastSprite(id) ? id : 'goblin';
  return URLS[`../../assets/sprites/cast/${key}.png`];
}
