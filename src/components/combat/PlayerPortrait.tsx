import type { ClassId } from '../../schemas/ids';
import { getClass } from '../../content/classes';
import { useT } from '../../i18n/useT';
import { CastSprite } from './CastSprite';
import type { CastPose } from './castSprites';

interface PlayerPortraitProps {
  classId: ClassId;
  pose?: CastPose;
  still?: boolean;
  face?: boolean;
  className?: string;
}

export function PlayerPortrait({ classId, ...rest }: PlayerPortraitProps) {
  const { tc } = useT();
  return <CastSprite id={`hero-${classId}`} label={tc('classes', classId, 'name', getClass(classId).name)} {...rest} />;
}
