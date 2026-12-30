import type { ReactNode } from 'react';
import type { RoomSpec } from '../../types/delve';
import { SceneActor } from '../ui/Scene';
import { Stage } from '../ui/Stage';
import { useGameStore } from '../../stores/gameStore';
import { getClass } from '../../content/classes';
import { useT } from '../../i18n/useT';
import { RunBar } from './RunBar';
import { roomScene, sceneSpot } from './roomScene';

interface RoomStageProps {
  room: RoomSpec;
  title: string;
  caption?: ReactNode;
  scene?: string;
  sceneLabel?: string;
  wide?: boolean;
  /** Anyone else standing in the room. */
  cast?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

/** The merchant and the camp, split in two: the place on one side, what can be done on the other. */
export function RoomStage({ room, scene = roomScene(room), cast, ...rest }: RoomStageProps) {
  const { t, tc } = useT();
  const classId = useGameStore((s) => s.character?.classId);
  const spot = sceneSpot(scene);
  return (
    <Stage
      {...rest}
      scene={scene}
      focus={spot.focus}
      look={rest.wide ? spot.x + (spot.flip ? -14 : 14) : undefined}
      kicker={room.chapter ? t(`scenes.place.${room.chapter}`) : undefined}
      bar={<RunBar />}
      cast={
        <>
          {cast}
          {classId && <SceneActor id={`hero-${classId}`} label={tc('classes', classId, 'name', getClass(classId).name)} x={spot.x} y={spot.y} flip={spot.flip} />}
        </>
      }
    />
  );
}
