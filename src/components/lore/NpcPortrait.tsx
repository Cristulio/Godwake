import { CastSprite } from '../combat/CastSprite';

/** Faces of the soul-bond voices, taken from the same sheets they fight on. */
type PortraitProps = {
  className?: string;
  ariaLabel?: string;
};

export function Inara({ ariaLabel = 'Inara', className }: PortraitProps) {
  return <CastSprite id="npc-inara" label={ariaLabel} face className={className} />;
}

export function Velnaris({ ariaLabel = 'Velnaris', className }: PortraitProps) {
  return <CastSprite id="irenicus" label={ariaLabel} face className={className} />;
}

export function Maevra({ ariaLabel = 'Maevra', className }: PortraitProps) {
  return <CastSprite id="melissan" label={ariaLabel} face className={className} />;
}
