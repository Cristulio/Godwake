import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useId, useMemo, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { castFrame } from '../combat/castSprites';
import { CastSprite } from '../combat/CastSprite';
import { hasQuickCard, isWide } from '../fight/hasStage';
import type { SceneStageProps, Standing } from '../fight/SceneStage';
import { roomPlan } from '../fight/rooms';
import { stillOf } from '../fight/stills';
import { foeOutfit, heroOutfit } from '../fight/wardrobe';
import { FLOOR_Y, sceneAir, sceneBook, sceneSize, sceneUrl, type Air } from '../../assets/scenes';
import { useGameStore } from '../../stores/gameStore';

/** Without its code the picture and the stills are all there is, and that is enough to play. */
const SceneStage = lazy<ComponentType<SceneStageProps>>(() => import('../fight/SceneStage').then((m) => ({ default: m.SceneStage }), () => ({ default: () => null })));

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
}
const InScene = createContext<Place>({ size: [0, 0], stand: null });

/** One that was fetched ahead is there from the first frame. Any other comes up from the dark. */
const showWhenReady = (img: HTMLImageElement | null) => {
  if (img?.complete) img.dataset.ready = '';
};

interface SceneProps {
  id: string;
  /** Which part stays in frame when the box is narrower than the painting, 0 to 1. */
  focus?: number;
  /** Or: the x, in scene pixels, to keep in the middle of the box. */
  look?: number;
  air?: Air;
  /** A small picture of the place: shown whole, and nobody moves in it. */
  small?: boolean;
  /** Only the picture: it is gone in a moment. */
  bare?: boolean;
  className?: string;
  /** Drawn over the painting, positioned in its own coordinates (percent of the painting). */
  children?: ReactNode;
}

/** A painted place filling its box, with its fires flickering, something in the air and, when somebody stands in it, their shadow on its floor. */
export function Scene({ id, focus = 0.5, look, air = sceneAir(id), small, bare, className = '', children }: SceneProps) {
  const size = sceneSize(id), [width, height] = size, { whole, lights = [] } = sceneBook(id);
  const [people, setPeople] = useState<ReadonlyMap<string, Standing>>(new Map());
  const draws = !small && !bare && isWide() && hasQuickCard();
  const stand = useCallback((who: string, how: Standing | null) => setPeople((all) => {
    const now = new Map(all);
    if (how) now.set(who, how);
    else now.delete(who);
    return now;
  }), []);
  const place = useMemo(() => ({ size, stand: draws ? stand : null }), [size, draws, stand]);
  return (
    <div
      className={`scene ${whole || small ? 'scene-whole' : ''} ${className}`}
      aria-hidden={children ? undefined : true}
      data-scene={id}
    >
      <div className={`scene-plate ${look === undefined ? '' : 'scene-look'}`} style={{ '--aw': width, '--ah': height, '--fx': focus, '--look': look === undefined ? undefined : look / width } as CSSProperties}>
        <img key={id} ref={showWhenReady} onLoad={(e) => showWhenReady(e.currentTarget)} src={sceneUrl(id)} alt="" draggable={false} data-behind="" className={roomPlan(id) ? 'scene-sketch' : undefined} />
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
  /** Fallen. */
  down?: boolean;
  /** In a better light than the rest. */
  glow?: boolean;
  /** The screen is about them: whoever has no body yet is shown as the old fights draw them. Anybody else is left out. */
  needed?: boolean;
  className?: string;
}

/** Scene pixels to each pixel of the old sprites. */
const GRID = 3;

/** Somebody standing in a painting: the same body as in the fights, in the same clothes. A still of them where the computer can't draw it or the picture is small. */
export function SceneActor({ id, label, x, y = FLOOR_Y, flip, down, glow, needed, className = '' }: SceneActorProps) {
  const who = useId();
  const { size: [width, height], stand } = useContext(InScene);
  const hero = useGameStore((s) => (id === `hero-${s.character?.classId}` ? s.character : null));
  const outfit = id.startsWith('hero-') ? hero && heroOutfit(hero) : foeOutfit(id);
  const standing = stand && outfit ? JSON.stringify({ outfit, x, y, flip, down, glow, hero: !!hero } satisfies Standing) : null;
  useEffect(() => {
    if (!standing) return;
    stand!(who, JSON.parse(standing) as Standing);
    return () => stand!(who, null);
  }, [stand, who, standing]);
  const box = (left: number, top: number, wide: number): CSSProperties => ({ left: `${(left / width) * 100}%`, top: `${(top / height) * 100}%`, width: `${(wide / width) * 100}%`, transform: flip ? 'scaleX(-1)' : undefined });
  const still = stillOf(id);
  // Under a stage it only stands in until the stage is ready, and then it says who is there.
  if (still) {
    const { width: wide, height: tall, feet } = still;
    return (
      <span className={`scene-actor ${standing ? 'scene-standin' : ''} ${className}`} style={box(x - (flip ? wide - feet[0] : feet[0]), y - feet[1], wide)}>
        <img src={still.url} alt={label} draggable={false} data-behind="" style={down ? { transform: `translate(${((-tall * 0.5) / wide) * 100}%, ${((-wide * 0.3) / tall) * 100}%) rotate(90deg)`, transformOrigin: `${(feet[0] / wide) * 100}% ${(feet[1] / tall) * 100}%` } : undefined} />
      </span>
    );
  }
  if (!needed) return null;
  const f = castFrame(id);
  return (
    <span className={`scene-actor ${className}`} style={box(x - (flip ? f.w - f.ax : f.ax) * GRID, y - (f.h + (f.hover ?? 0)) * GRID, f.w * GRID)}>
      <CastSprite id={id} label={label} style={{ width: '100%', height: 'auto', display: 'block' }} />
    </span>
  );
}
