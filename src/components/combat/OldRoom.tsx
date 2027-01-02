import type { CSSProperties } from 'react';
import { OLD_ROOM, oldRoomLights, oldRoomUrl } from '../../assets/scenes/old';
import { sceneAir } from '../../assets/scenes';
import { AirLayer } from '../ui/Scene';

/** The room of a fight whose cast has no body yet. It goes when the last of them does. */
export function OldRoom({ id }: { id: string }) {
  const { width, height } = OLD_ROOM;
  return (
    <div className="scene" aria-hidden="true" data-scene={id}>
      <div className="scene-plate" style={{ '--aw': width, '--ah': height } as CSSProperties}>
        <img src={oldRoomUrl(id)} alt="" draggable={false} />
        {oldRoomLights(id).map(([x, y, r, color, kind], i) => (
          <b
            key={i}
            className={kind === 'storm' ? 'scene-light scene-light-storm' : 'scene-light'}
            style={{ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%`, width: `${((r * 2) / width) * 100}%`, background: `radial-gradient(circle, ${color} 0%, transparent 68%)`, animationDelay: `${-(i * 0.7) % 3}s` }}
          />
        ))}
        <AirLayer air={sceneAir(id)} />
      </div>
    </div>
  );
}
