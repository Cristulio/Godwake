import { useEffect } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useEscape } from '../ui/useEscape';
import { CastSprite } from '../combat/CastSprite';
import { getTutorial, CLASS_TUTORIALS } from '../../content/tutorials';
import { playSfx } from '../../engine/audio';
import { useT } from '../../i18n/useT';

const ICONS: Record<string, string> = {
  grove: 'grove',
  'boss-intel': 'intel',
  legendaries: 'relics',
  sets: 'medium',
  'grove-deep': 'grove',
  'first-gear': 'pack',
};

interface UnlockTutorialCardProps {
  /** What just opened; also its seenTutorials key. */
  featureId: string;
  onDismiss: () => void;
}

/** Shown once, the moment something new opens. */
export function UnlockTutorialCard({ featureId, onDismiss }: UnlockTutorialCardProps) {
  const { t, tc } = useT();
  const tutorial = getTutorial(featureId);
  const isHero = featureId in CLASS_TUTORIALS;
  useEscape(onDismiss);

  useEffect(() => {
    if (tutorial) playSfx('shrine_chime');
    else onDismiss();
  }, [featureId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!tutorial) return null;

  return (
    <Modal
      title={tc('tutorials', featureId, 'title', tutorial.title)}
      icon={isHero ? 'souls' : ICONS[featureId]}
      footer={
        <Button variant="primary" autoFocus onClick={onDismiss}>
          {t('screens.unlockTutorial.gotIt')}
        </Button>
      }
    >
      <div className="flex items-center gap-5">
        {isHero && <CastSprite id={`hero-${featureId}`} label="" className="w-40 h-40 shrink-0" />}
        <p className="flex-1">{tc('tutorials', featureId, 'body', tutorial.body)}</p>
      </div>
    </Modal>
  );
}
