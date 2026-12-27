import { getBond } from '../../content/bonds';
import { readyFavours } from '../../engine/delve';
import { useGameStore } from '../../stores/gameStore';
import { bondName } from '../../i18n/bonds';
import { useT } from '../../i18n/useT';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';

/** Who owes you, who is looking for you, and what the merchants have heard. */
export function BondChips() {
  const { t } = useT();
  const delve = useGameStore((s) => s.delve);
  if (!delve) return null;
  const friends = readyFavours(delve);
  const foes = (delve.bonds ?? []).filter((b) => b.as === 'foe' && !b.settled).map((b) => b.who);
  const rumour = delve.rumour ?? delve.rumourHere;
  return (
    <>
      {friends.length > 0 && (
        <Tip
          className="chip"
          content={
            <>
              <b className="tip-title">{t('delve.bonds.favours')}</b>
              {friends.map((who, i) => (
                <span key={i}>
                  {bondName(who)}: {t(`delve.bonds.does.${getBond(who).friend!.does}`)}
                </span>
              ))}
            </>
          }
        >
          <Icon name="favour" label={t('delve.bonds.favours')} />
          {friends.length}
        </Tip>
      )}
      {foes.length > 0 && (
        <Tip
          className="chip chip-foe"
          content={
            <>
              <b className="tip-title">{t('delve.bonds.grudges')}</b>
              {foes.map((who, i) => (
                <span key={i}>{bondName(who)}</span>
              ))}
              <span>{t('delve.bonds.grudgeTip')}</span>
            </>
          }
        >
          <Icon name="grudge" label={t('delve.bonds.grudges')} />
          {foes.length}
        </Tip>
      )}
      {rumour && (
        <Tip className={`chip ${rumour.percent > 0 ? 'chip-foe' : ''}`} content={t(rumour.percent > 0 ? 'delve.bonds.dearer' : 'delve.bonds.cheaper', { n: Math.abs(rumour.percent) })}>
          <Icon name="shop" />
          {rumour.percent > 0 ? '+' : ''}
          {rumour.percent}%
        </Tip>
      )}
    </>
  );
}
