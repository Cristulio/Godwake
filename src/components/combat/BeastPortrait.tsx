import { useT } from '../../i18n/useT';
import { CastSprite } from './CastSprite';
import type { CastPose } from './castSprites';

type BeastVariant = 'young' | 'dire' | 'great-bear';

const SPRITE: Record<BeastVariant, string> = {
  young: 'beast-young',
  dire: 'beast-dire',
  'great-bear': 'beast-great',
};

export function beastSpriteId(variant: BeastVariant): string {
  return SPRITE[variant];
}

export function BeastPortrait({ variant = 'dire', pose, className }: { variant?: BeastVariant; pose?: CastPose; className?: string }) {
  const { t } = useT();
  return <CastSprite id={SPRITE[variant]} label={t(`combat.beast.${variant}`)} pose={pose} className={className} />;
}
