import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useEscape } from '../ui/useEscape';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';

/** Shown once to somebody who comes from a version with the old items: what happened to their run and their relics. */
export function PaidBackCard() {
  const { t } = useT();
  const paid = useGameStore((s) => s.paidBack);
  const dismiss = useGameStore((s) => s.dismissPaidBack);
  useEscape(dismiss);
  if (!paid) return null;
  return (
    <Modal
      title={t('gear.paidBack.title')}
      icon="renown"
      footer={
        <Button variant="primary" autoFocus onClick={dismiss}>
          {t('screens.unlockTutorial.gotIt')}
        </Button>
      }
    >
      {paid.run + paid.relics > 0 && <p>{t('gear.paidBack.body')}</p>}
      {paid.run > 0 && <p>{t('gear.paidBack.run', { n: paid.run })}</p>}
      {paid.relics > 0 && <p>{t('gear.paidBack.relics', { count: paid.relics, n: paid.relicRenown })}</p>}
      {paid.grove > 0 && <p>{t('gear.paidBack.grove', { n: paid.grove })}</p>}
    </Modal>
  );
}
