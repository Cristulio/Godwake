import { getBond } from '../../content/bonds';
import { bondName } from '../../i18n/bonds';
import { useT } from '../../i18n/useT';
import { Modal } from '../ui/Modal';
import { CastSprite } from './CastSprite';

interface FavourPickerProps {
  favours: string[];
  onPick: (who: string) => void;
  onCancel: () => void;
}

export function FavourPicker({ favours, onPick, onCancel }: FavourPickerProps) {
  const { t } = useT();
  return (
    <Modal title={t('combat.favour.title')} icon="favour" onClose={onCancel}>
      {favours.map((who, i) => {
        const bond = getBond(who);
        const name = bondName(who);
        return (
          <button key={i} type="button" className="card card-pick" onClick={() => onPick(who)}>
            <CastSprite id={bond.figure} label={name} face className="favour-face" />
            <span className="flex flex-col gap-0.5 min-w-0">
              <span className="card-title">{name}</span>
              <span className="card-text">{t(`delve.bonds.does.${bond.friend!.does}`)}</span>
              <span className="tip-cost tip-cost-free">{t('combat.favour.cost')}</span>
            </span>
          </button>
        );
      })}
    </Modal>
  );
}
