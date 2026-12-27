import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useEscape } from '../ui/useEscape';
import { useT } from '../../i18n/useT';

/** Shown once, back in town after the first death: what the marks on the soul are. */
export function QuirksTutorial({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useT();
  useEscape(onDismiss);
  return (
    <Modal
      title={t('scenes.quirks.title')}
      icon="quirk"
      footer={
        <Button variant="primary" autoFocus onClick={onDismiss}>
          {t('scenes.quirks.understand')}
        </Button>
      }
    >
      <p>{t('scenes.quirks.body')}</p>
      <ul className="stat-lines">
        {(['boon', 'bane', 'odd'] as const).map((kind) => (
          <li key={kind}>
            <b className={`quirk-${kind}`}>{t(`scenes.quirks.${kind}`)}</b>
            <span>{t(`scenes.quirks.${kind}Desc`)}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
