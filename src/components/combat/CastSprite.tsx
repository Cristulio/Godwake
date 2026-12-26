import type { CSSProperties } from 'react';
import { castFrame, castUrl, POSE_FRAME, type CastPose } from './castSprites';

interface CastSpriteProps {
  id: string;
  label: string;
  pose?: CastPose;
  /** Stand still instead of breathing (portraits, disabled cards). */
  still?: boolean;
  /** Show only the head and shoulders. */
  face?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Spread the idle cycle so a room of creatures doesn't breathe in step. */
function phase(id: string): number {
  let n = 0;
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) % 1000;
  return n / 1000;
}

export function CastSprite({ id, label, pose = 'idle', still, face, className = '', style }: CastSpriteProps) {
  const f = castFrame(id);
  const [fx, fy, r] = f.face;
  const viewBox = face ? `${fx - r} ${fy - r} ${r * 2} ${r * 2}` : `0 0 ${f.w} ${f.h}`;
  const breathing = pose === 'idle' && !still && !face;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={viewBox}
      width={face ? r * 2 : f.w}
      height={face ? r * 2 : f.h}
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
