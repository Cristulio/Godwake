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
  /** Somebody the hero is talking to: they stand face to face. */
  figure?: { id: string; facesLeft: boolean } | null;
  actions?: ReactNode;
  children?: ReactNode;
}

/** Scene pixels between two people talking. */
const FACE_TO_FACE = 62;

/** A quiet room of the run, with the hero standing in it. */
export function RoomStage({ room, scene = roomScene(room), cast, figure, ...rest }: RoomStageProps) {
  const { t, tc } = useT();
  const classId = useGameStore((s) => s.character?.classId);
  const spot = sceneSpot(scene);
  const side = spot.flip ? -1 : 1;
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
          {figure && <SceneActor id={figure.id} label={rest.title} x={spot.x + side * FACE_TO_FACE} y={spot.y} flip={figure.facesLeft === (side < 0)} />}
          {classId && <SceneActor id={`hero-${classId}`} label={tc('classes', classId, 'name', getClass(classId).name)} x={spot.x} y={spot.y} flip={spot.flip} />}
        </>
      }
    />
  );
}
