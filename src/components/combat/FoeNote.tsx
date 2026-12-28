import type { Forecast } from '../../engine/combat/forecast';
import type { MonsterInstance } from '../../types/combat';
import { useT } from '../../i18n/useT';
import { describeIntent } from './intentText';

interface FoeNoteProps {
  foe: MonsterInstance;
  /** What the hero would use on it: a weapon or a spell. */
  means?: string;
  forecast: Forecast | null;
}

/** The foe being pointed at: what the next blow would do to it, and what it means to do. */
export function FoeNote({ foe, means, forecast }: FoeNoteProps) {
  const { t } = useT();
  const range = ([low, high]: [number, number]) => (low === high ? `${low}` : t('combat.aim.range', { a: low, b: high }));
  const percent = (chance: number) => Math.round(chance * 100);
  const { left } = forecast ?? {};
  return (
    <div className="foe-note">
      <b className="tip-title">{foe.displayName}</b>
      <span className="tip-cost tip-cost-foe">
        {t('combat.hud.hp')} {foe.hp.current}/{foe.hp.max}
        {foe.acRevealed && ` · ${t('combat.hud.ac')} ${foe.ac}`}
      </span>
      {forecast && (
        <>
          {means && <span className="foe-note-means">{means}</span>}
          <span className="foe-note-odds">
            {forecast.kind === 'roll' && <b>{t('combat.aim.hit', { n: percent(forecast.chance) })}</b>}
            {forecast.kind === 'save' && <b>{t('combat.aim.land', { n: percent(forecast.chance) })}</b>}
            {forecast.kind === 'sure' && <b>{t('combat.aim.sure')}</b>}
            {forecast.damage[1] > 0 && <b data-damage={forecast.damage.join('-')}>{t('combat.aim.damage', { dmg: range(forecast.damage) })}</b>}
          </span>
          {forecast.crit && forecast.crit.chance < forecast.chance && (
            <span>{t('combat.aim.crit', { n: percent(forecast.crit.chance), dmg: range(forecast.crit.damage) })}</span>
          )}
          {forecast.otherwise[1] > 0 && <span>{t(forecast.kind === 'save' ? 'combat.aim.resisted' : 'combat.aim.missed', { dmg: range(forecast.otherwise) })}</span>}
          {left && forecast.damage[1] > 0 && (
            <span className="tip-now">
              {left[1] === 0 ? t('combat.aim.kills') : left[0] === 0 ? t('combat.aim.canKill', { n: left[1] }) : t('combat.aim.left', { hp: range(left) })}
            </span>
          )}
        </>
      )}
      {foe.intent && <span className="foe-note-next">{describeIntent(foe.intent, t, foe.defId)}</span>}
    </div>
  );
}
