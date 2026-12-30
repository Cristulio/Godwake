import { useT } from '../../i18n/useT';
import { Modal } from '../ui/Modal';

/** Whose work the game stands on. The rules (CC BY 4.0) and the figures (CC BY-SA 3.0) may only be used if this can be read in every copy. */
const OWED = ['rules', 'figures', 'letters'] as const;

export function Credits({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  return (
    <Modal title={t('ui.credits.title')} icon="codex" onClose={onClose}>
      <dl className="credits">
        {OWED.map((it) => (
          <div key={it}>
            <dt>{t(`ui.credits.${it}`)}</dt>
            <dd>{t(`ui.credits.${it}Text`)}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
