import type { CSSProperties } from 'react';
import { castFrame, castUrl, POSE_FRAME, type CastPose } from './castSprites';

interface CastSpriteProps {
  id: string;
  label: string;
  pose?: CastPose;
  /** Stand still instead of breathing (portraits, disabled cards). */
  still?: boolean;
  /** Show only the head, in a square this wide. */
  face?: number;
  /** Fill a box this wide and tall as well as whole pixels allow. Whoever doesn't fit keeps the upper half. */
  fit?: [number, number];
  /** Pixel size inside the box, in place of the one that fits. */
  zoom?: number;
  className?: string;
  style?: CSSProperties;
}

/** Spread the idle cycle so a room of creatures doesn't breathe in step. */
function phase(id: string): number {
  let n = 0;
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) % 1000;
  return n / 1000;
}

/** A creature cropped to a box, at the whole pixel size that suits it best. */
function CastCrop({ id, label, face, fit, zoom, className }: { id: string; label: string; face?: number; fit?: [number, number]; zoom?: number; className: string }) {
  const f = castFrame(id);
  const [x, y, r] = f.face;
  const [width, height] = fit ?? [face!, face!];
  const best = zoom ?? (fit ? Math.floor(Math.min(width / f.w, height / f.h)) : Math.round(width / (r * 2)));
  const size = Math.min(4, Math.max(1, best));
  const px = (n: number) => `calc(${n} * var(--px${size}))`;
  const top = !fit ? `50% - ${px(y)}` : f.h * size <= height ? `100% - ${px(f.h)}` : px(Math.min(0, r + 3 - y));
  return (
    <span role="img" aria-label={label} className={`cast-crop ${className}`} style={{ width, height }}>
      <i
        data-w={f.w}
        style={{
          ['--x' as string]: `calc(50% - ${px(fit && f.w * size <= width ? f.w / 2 : x)})`,
          ['--y' as string]: `calc(${top})`,
          width: px(f.w),
          height: px(f.h),
          backgroundImage: `url(${castUrl(id)})`,
          backgroundSize: `${px(f.w * 4)} ${px(f.h)}`,
        }}
      />
    </span>
  );
}

export function CastSprite({ id, label, pose = 'idle', still, face, fit, zoom, className = '', style }: CastSpriteProps) {
  const f = castFrame(id);
  if (face || fit) return <CastCrop id={id} label={label} face={face} fit={fit} zoom={zoom} className={className} />;
  const breathing = pose === 'idle' && !still;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${f.w} ${f.h}`}
      width={f.w}
      height={f.h}
      preserveAspectRatio="xMidYMax meet"
      className={`cast-sprite ${className}`}
      style={style}
    >
      <svg x="0" y="0" width={f.w} height={f.h} overflow="hidden">
        <g
          className={breathing ? 'cast-breathe' : undefined}
          style={breathing ? ({ '--frame': `${-f.w}px`, animationDelay: `${-phase(id) * 1.6}s` } as CSSProperties) : undefined}
        >
          <image href={castUrl(id)} x={-POSE_FRAME[pose] * f.w} y="0" width={f.w * 4} height={f.h} preserveAspectRatio="none" />
        </g>
      </svg>
    </svg>
  );
}
