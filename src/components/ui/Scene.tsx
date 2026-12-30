import type { CSSProperties, ReactNode } from 'react';
import { castFrame, type CastPose } from '../combat/castSprites';
import { CastSprite } from '../combat/CastSprite';
import { SCENE_H, SCENE_W, sceneAir, sceneLights, sceneUrl, type Air } from '../../assets/scenes';

const AIR_COUNT: Record<Air, number> = { embers: 26, dust: 18, motes: 20, ash: 28, rain: 44, bubbles: 18, none: 0 };

const spread = (i: number, k: number) => ((i * k * 0.6180339887) % 1 + 1) % 1;

export function AirLayer({ air }: { air: Air }) {
  return (
    <div className={`scene-air scene-air-${air}`}>
      {Array.from({ length: AIR_COUNT[air] }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: `${spread(i + 1, 1) * 100}%`,
              top: `${spread(i + 3, 7) * 100}%`,
              animationDelay: `${-spread(i + 1, 3) * 14}s`,
              '--k': (0.7 + spread(i + 2, 5) * 0.8).toFixed(2),
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

interface SceneProps {
  id: string;
  /** Spoken description; leave out when the place is only backdrop. */
  label?: string;
  /** Which part stays in frame when the box is narrower than the painting, 0 to 1. */
  focus?: number;
  /** Or: the x, in scene pixels, to keep in the middle of the box. */
  look?: number;
  air?: Air;
  className?: string;
  /** Drawn over the painting, positioned in its own coordinates (percent of the painting). */
  children?: ReactNode;
}

/** A painted place filling its box, with its fires flickering and something in the air. */
export function Scene({ id, label, focus = 0.5, look, air = sceneAir(id), className = '', children }: SceneProps) {
  return (
    <div
      className={`scene ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label || children ? undefined : true}
      data-scene={id}
    >
      <div className={`scene-plate ${look === undefined ? '' : 'scene-look'}`} style={{ '--fx': focus, '--look': look === undefined ? undefined : look / SCENE_W } as CSSProperties}>
        <img src={sceneUrl(id)} alt="" draggable={false} />
        {sceneLights(id).map(([x, y, r, color, kind], i) => (
          <b
            key={i}
            className={kind === 'storm' ? 'scene-light scene-light-storm' : 'scene-light'}
            style={{
              left: `${(x / SCENE_W) * 100}%`,
              top: `${(y / SCENE_H) * 100}%`,
              width: `${((r * 2) / SCENE_W) * 100}%`,
              background: `radial-gradient(circle, ${color} 0%, transparent 68%)`,
              animationDelay: `${-(i * 0.7) % 3}s`,
            }}
          />
        ))}
        {children}
        <AirLayer air={air} />
      </div>
    </div>
  );
}

interface SceneActorProps {
  /** Sheet in the cast atlas. */
  id: string;
  label: string;
  /** Where the feet are, in scene pixels. */
  x: number;
  y?: number;
  flip?: boolean;
  pose?: CastPose;
  still?: boolean;
  /** Flat on their back. A quarter turn keeps every pixel square. */
  down?: boolean;
  className?: string;
}

const ax = (f: ReturnType<typeof castFrame>, flip?: boolean) => (flip ? f.w - f.ax : f.ax);

/** Somebody standing in a painting, drawn on the painting's own pixel grid. */
export function SceneActor({ id, label, x, y = 184, flip, pose, still, down, className = '' }: SceneActorProps) {
  const f = castFrame(id);
  const turned = down ? `translateY(${((f.h / 2 - (f.ax + f.body / 2 - f.w / 2)) / f.h) * 100}%) rotate(${flip ? -90 : 90}deg) ` : '';
  const shade = down ? { from: (f.w - f.h) / 2, wide: f.h } : { from: ax(f, flip) - f.body * 0.6, wide: f.body * 1.2 };
  return (
    <div
      className={`scene-actor ${className}`}
      style={{
        left: `${((x - ax(f, flip)) / SCENE_W) * 100}%`,
        top: `${((y - f.h - (f.hover ?? 0)) / SCENE_H) * 100}%`,
        width: `${(f.w / SCENE_W) * 100}%`,
      }}
    >
      <i
        className="scene-actor-shadow"
        style={{
          left: `${(shade.from / f.w) * 100}%`,
          width: `${(shade.wide / f.w) * 100}%`,
          bottom: `${(-(f.hover ?? 0) / f.h) * 100}%`,
        }}
      />
      <CastSprite id={id} label={label} pose={pose} still={still} style={{ width: '100%', height: 'auto', display: 'block', transform: turned + (flip ? 'scaleX(-1)' : '') || undefined }} />
    </div>
  );
}
