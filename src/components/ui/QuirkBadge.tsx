import { getQuirk } from '../../content/quirks';
import type { Quirk } from '../../schemas/quirk';
import { useT } from '../../i18n/useT';
import { Tip } from './Tip';

/** What one ordinary bane adds to gold, XP and renown, as a percent. */
export const SOUL_MARK_PCT_PER_BANE = 20;

function known(id: string): Quirk | null {
  try {
    return getQuirk(id);
  } catch {
    return null;
  }
}

/** The soul's quirks as small tags; pointing at one says what it does. */
export function QuirkRow({ quirkIds }: { quirkIds: string[] }) {
  const { t, tc } = useT();
  const quirks = quirkIds.map(known).filter((q) => q !== null);
  if (quirks.length === 0) return <span className="card-note">{t('screens.quirk.noQuirks')}</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {quirks.map((q) => (
        <Tip
          key={q.id}
          className={`quirk-tag quirk-${q.sentiment}`}
          content={
            <>
              <b className="tip-title">{tc('quirks', q.id, 'name', q.name)}</b>
              <span>{tc('quirks', q.id, 'effect', q.effect)}</span>
              {q.sentiment === 'bane' && (
                <span className="tip-now">
                  {t('screens.quirk.soulMarkRate', { pct: Math.round((q.soulMarkWeight ?? 1) * SOUL_MARK_PCT_PER_BANE) })}
                </span>
              )}
            </>
          }
        >
          {tc('quirks', q.id, 'name', q.name)}
        </Tip>
      ))}
    </span>
  );
}
