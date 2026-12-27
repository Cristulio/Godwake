import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';
import { BondChips } from './BondChips';
import { SoulLedger } from './SoulLedger';

/** What you carry through every room: health, gold, the pack and the ledger. */
export function RunBar({ children }: { children?: React.ReactNode }) {
  const { t } = useT();
  const character = useGameStore((s) => s.character);
  const goToInventory = useGameStore((s) => s.goToInventory);
  if (!character) return null;
  return (
    <>
      <Tip className="chip" content={t('ui.map.hpTitle')}>
        <Icon name="hp" />
        <span data-testid="hp-chip">
          {character.hp.current}/{character.hp.max}
        </span>
      </Tip>
      <Tip className="chip" content={t('ui.map.goldTitle')}>
        <Icon name="gold" />
        <span data-testid="gold-balance">{character.goldInPocket}</span>
      </Tip>
      <button type="button" className="chip" onClick={goToInventory}>
        <Icon name="pack" />
        {t('ui.map.pack')}
      </button>
      <SoulLedger />
      <BondChips />
      {children}
    </>
  );
}
