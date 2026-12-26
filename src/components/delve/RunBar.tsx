import { Icon } from '../ui/Icon';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';
import { SoulLedger } from './SoulLedger';

/** What you carry through every room: health, gold, the pack and the ledger. */
export function RunBar({ children }: { children?: React.ReactNode }) {
  const { t } = useT();
  const character = useGameStore((s) => s.character);
  const goToInventory = useGameStore((s) => s.goToInventory);
  if (!character) return null;
  return (
    <>
      <span className="chip" title={t('ui.map.hpTitle')} data-testid="hp-chip">
        <Icon name="hp" />
        {character.hp.current}/{character.hp.max}
      </span>
      <span className="chip" title={t('ui.map.goldTitle')} data-testid="gold-balance">
        <Icon name="gold" />
        {character.goldInPocket}
      </span>
      <button type="button" className="chip" onClick={goToInventory}>
        <Icon name="pack" />
        {t('ui.map.pack')}
      </button>
      <SoulLedger />
      {children}
    </>
  );
}
