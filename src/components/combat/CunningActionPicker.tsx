import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import type { CunningActionChoice } from '../../engine/combat';
import { useT } from '../../i18n/useT';

interface CunningActionPickerProps {
  onPick: (choice: CunningActionChoice) => void;
  onCancel: () => void;
}

const OPTIONS: { choice: CunningActionChoice; icon: string; key: string }[] = [
  { choice: 'hide', icon: 'hood', key: 'hide' },
  { choice: 'quick-strike', icon: 'flurry', key: 'quickStrike' },
  { choice: 'feint', icon: 'dagger', key: 'feint' },
  { choice: 'steel', icon: 'ward', key: 'steel' },
];

export function CunningActionPicker({ onPick, onCancel }: CunningActionPickerProps) {
  const { t } = useT();
  return (
    <Modal title={t('combat.cunning.title')} icon="cunning" onClose={onCancel}>
      {OPTIONS.map(({ choice, icon, key }) => (
        <button key={choice} type="button" className="card card-pick" onClick={() => onPick(choice)}>
          <Icon name={icon} size={48} />
          <span className="flex flex-col gap-0.5">
            <span className="card-title">{t(`combat.cunning.${key}`)}</span>
            <span className="card-text">{t(`combat.cunning.${key}Blurb`)}</span>
          </span>
        </button>
      ))}
      <p className="card-note">{t('combat.cunning.footer')}</p>
    </Modal>
  );
}
