import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useId, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { castFrame, type CastPose } from '../combat/castSprites';
import { CastSprite } from '../combat/CastSprite';
import { hasCard } from '../fight/hasStage';
import type { Standing } from '../fight/SceneStage';
import { roomPlan } from '../fight/rooms';
import { stillOf } from '../fight/stills';
import { foeOutfit, heroOutfit } from '../fight/wardrobe';
import { FLOOR_Y, sceneAir, sceneBook, sceneSize, sceneUrl, type Air } from '../../assets/scenes';
import { useGameStore } from '../../stores/gameStore';

const SceneStage = lazy(() => import('../fight/SceneStage').then((m) => ({ default: m.SceneStage })));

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

interface Place {
  size: [width: number, height: number];
  /** Puts somebody in the picture, or takes them out. Missing where nothing can draw them. */
  stand: ((who: string, how: Standing | null) => void) | null;
  small?: boolean;
}
const InScene = createContext<Place>({ size: [0, 0], stand: null });

interface SceneProps {
  id: string;
  /** Spoken description; leave out when the place is only backdrop. */
  label?: string;
  /** Which part stays in frame when the box is narrower than the painting, 0 to 1. */
  focus?: number;
  /** Or: the x, in scene pixels, to keep in the middle of the box. */
  look?: number;
  air?: Air;
  /** A small picture of the place: shown whole, and nobody moves in it. */
  small?: boolean;
  className?: string;
  /** Drawn over the painting, positioned in its own coordinates (percent of the painting). */
  children?: ReactNode;
}

/** A painted place filling its box, with its fires flickering, something in the air and, when somebody stands in it, their shadow on its floor. */
export function Scene({ id, label, focus = 0.5, look, air = sceneAir(id), small, className = '', children }: SceneProps) {
  const size = sceneSize(id), [width, height] = size, { whole, lights = [] } = sceneBook(id);
  const [people, setPeople] = useState<ReadonlyMap<string, Standing>>(new Map());
  const draws = !small && hasCard();
  const stand = useCallback((who: string, how: Standing | null) => setPeople((all) => {
    const now = new Map(all);
    if (how) now.set(who, how);
    else now.delete(who);
    return now;
  }), []);
  const place = useMemo(() => ({ size, stand: draws ? stand : null, small }), [size, draws, stand, small]);
  return (
    <div
      className={`scene ${whole || small ? 'scene-whole' : ''} ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label || children ? undefined : true}
      data-scene={id}
    >
      <div className={`scene-plate ${look === undefined ? '' : 'scene-look'}`} style={{ '--aw': width, '--ah': height, '--fx': focus, '--look': look === undefined ? undefined : look / width } as CSSProperties}>
        <img src={sceneUrl(id)} alt="" draggable={false} className={roomPlan(id) ? 'scene-sketch' : undefined} />
        {!small && lights.map(([x, y, r, color, power, kind], i) => (
          <b
            key={i}
            className={`scene-fire scene-fire-${kind}`}
            style={{
              left: `${(x / width) * 100}%`,
              top: `${(y / height) * 100}%`,
              width: `${((r * 2) / width) * 100}%`,
              background: `radial-gradient(circle, ${color} 0%, transparent 68%)`,
              animationDelay: `${-(i * 0.7) % 3}s`,
              '--power': power,
            } as CSSProperties}
          />
        ))}
        {draws && (people.size > 0 || roomPlan(id)) && (
          <Suspense>
            <SceneStage id={id} people={[...people.entries()]} />
          </Suspense>
        )}
        <InScene value={place}>{children}</InScene>
        {!small && <AirLayer air={air} />}
      </div>
    </div>
  );
}

interface SceneActorProps {
  /** `hero-` and the class, or the creature's id. */
  id: string;
  label: string;
  /** Where the feet are, in scene pixels. */
  x: number;
  y?: number;
  flip?: boolean;
  pose?: CastPose;
  /** Flat on their back. A quarter turn keeps every pixel square. */
  down?: boolean;
  /** In a better light than the rest. */
  glow?: boolean;
  /** The screen is about them: whoever has no body yet is shown as the old fights draw them. Anybody else is left out. */
  needed?: boolean;
  className?: string;
}

/** Scene pixels to each pixel of the old sprites. */
const grid = 2.4;

const ax = (f: ReturnType<typeof castFrame>, flip?: boolean) => (flip ? f.w - f.ax : f.ax);

/** Somebody standing in a painting: the same body as in the fights, in the same clothes. */
export function SceneActor({ id, label, x, y = FLOOR_Y, flip, pose, down, glow, needed, className = '' }: SceneActorProps) {
  const who = useId();
  const { size: [width, height], stand, small } = useContext(InScene);
  const hero = useGameStore((s) => (id === `hero-${s.character?.classId}` ? s.character : null));
  const outfit = id.startsWith('hero-') ? hero && heroOutfit(hero) : foeOutfit(id);
  const standing = stand && outfit ? JSON.stringify({ outfit, x, y, flip, down, glow, hero: !!hero } satisfies Standing) : null;
  useEffect(() => {
    if (!standing) return;
    stand!(who, JSON.parse(standing) as Standing);
    return () => stand!(who, null);
  }, [stand, who, standing]);

  if (standing) return <span className="scene-who" role="img" aria-label={label} style={{ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%` }} />;
  const still = stand || down ? null : stillOf(id);
  if (still)
    return (
      <img
        src={still.url}
        alt={label}
        draggable={false}
        className={`scene-actor ${className}`}
        style={{ left: `${((x - still.width / 2) / width) * 100}%`, top: `${((y - still.height) / height) * 100}%`, width: `${(still.width / width) * 100}%`, transform: flip ? 'scaleX(-1)' : undefined }}
      />
    );
  if ((stand || small) && !needed) return null;

  const f = castFrame(id);
  const turned = down ? `translateY(${((f.h / 2 - (f.ax + f.body / 2 - f.w / 2)) / f.h) * 100}%) rotate(${flip ? -90 : 90}deg) ` : '';
  const shade = down ? { from: (f.w - f.h) / 2, wide: f.h } : { from: ax(f, flip) - f.body * 0.6, wide: f.body * 1.2 };
  return (
    <div
      className={`scene-actor ${className}`}
      style={{
        left: `${((x - ax(f, flip) * grid) / width) * 100}%`,
        top: `${((y - (f.h + (f.hover ?? 0)) * grid) / height) * 100}%`,
        width: `${((f.w * grid) / width) * 100}%`,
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
      <CastSprite id={id} label={label} pose={pose} style={{ width: '100%', height: 'auto', display: 'block', transform: turned + (flip ? 'scaleX(-1)' : '') || undefined }} />
    </div>
  );
}
