import { renownForLeaving } from '../../engine/delve/renown';
import { useT } from '../../i18n/useT';
import { useGameStore } from '../../stores/gameStore';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

/** Asks before a run is left half done, and says what comes home and what doesn't. */
export function LeaveRun({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  const { t } = useT();
  const renown = useGameStore((s) => (s.delve ? renownForLeaving(s.delve) : 0));
  return (
    <Modal
      title={t('ui.map.abandonTitle')}
      icon="abandon"
      size="sm"
      tone="blood"
      onClose={onStay}
      footer={
        <>
          <Button onClick={onStay}>{t('ui.map.abandonStay')}</Button>
          <Button variant="danger" onClick={onLeave}>
            {t('ui.map.abandonConfirm')}
          </Button>
        </>
      }
    >
      <p>{renown > 0 ? t('ui.map.abandonBodyPaid', { n: renown }) : t('ui.map.abandonBody')}</p>
    </Modal>
  );
}
