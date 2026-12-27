import { getMonster } from '../../content/monsters';
import { useT } from '../../i18n/useT';
import { CastSprite } from './CastSprite';
import { hasCastSprite, type CastPose } from './castSprites';

interface MonsterPortraitProps {
  defId: string;
  pose?: CastPose;
  still?: boolean;
  face?: boolean;
  className?: string;
}

export const hasMonsterSprite = hasCastSprite;

function baseName(defId: string): string {
  try {
    return getMonster(defId).name;
  } catch {
    return defId;
  }
}

export function MonsterPortrait({ defId, ...rest }: MonsterPortraitProps) {
  const { tc } = useT();
  return <CastSprite id={defId} label={tc('monsters', defId, 'name', baseName(defId))} {...rest} />;
}
