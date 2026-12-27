import { getBlessing } from '../../content/blessings';
import { useT } from '../../i18n/useT';
import { Icon } from './Icon';

interface BlessingCardProps {
  blessingId: string;
  /** Makes the whole card a button. */
  onPick?: () => void;
  /**
   * This life's bane count and delve level. When given, a blessing whose effect
   * scales with run state shows the resolved total for THIS soul ("+4 temp HP"
   * with two banes) instead of the bare per-bane / per-level rate.
   */
  baneCount?: number;
  delveLevel?: number;
}

/**
 * For a blessing whose payoff scales with run state, the resolved total for the
 * soul standing at the altar, null when nothing on this blessing scales (or no
 * run context was supplied).
 */
function resolvedEffect(
  mods: ReturnType<typeof getBlessing>['modifiers'],
  t: (key: string, params?: Record<string, string | number>) => string,
  baneCount?: number,
  delveLevel?: number,
): string | null {
  const parts: string[] = [];
  if (baneCount !== undefined && mods.acBonusPerBaneQuirk) {
    parts.push(t('screens.blessing.acBonus', { n: mods.acBonusPerBaneQuirk * baneCount }));
  }
  if (baneCount !== undefined && mods.tempHpPerBaneQuirk) {
    parts.push(t('screens.blessing.tempHpEach', { n: mods.tempHpPerBaneQuirk * baneCount }));
  }
  if (delveLevel !== undefined && mods.tempHpPerDelveLevel) {
    parts.push(t('screens.blessing.tempHpEach', { n: mods.tempHpPerDelveLevel * delveLevel }));
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function BlessingCard({
  blessingId,
  onPick,
  baneCount,
  delveLevel,
}: BlessingCardProps) {
  const { t, tc } = useT();
  let b;
  try {
    b = getBlessing(blessingId);
  } catch {
    return null;
  }

  const resolved = resolvedEffect(b.modifiers, t, baneCount, delveLevel);

  const inner = (
    <>
      <Icon name="blessing" size={48} />
      <span className="flex flex-col gap-1 min-w-0">
        <span className="card-title">{tc('blessings', b.id, 'name', b.name)}</span>
        <span className="card-text">{tc('blessings', b.id, 'effect', b.effect)}</span>
        {resolved && <b className="card-text text-[var(--color-accent-amber)]">{t('screens.blessing.forThisSoul', { effect: resolved })}</b>}
        <span className="card-note font-narrative italic">{tc('blessings', b.id, 'flavor', b.flavor)}</span>
      </span>
    </>
  );
  return onPick ? (
    <button type="button" onClick={onPick} className="card">
      {inner}
    </button>
  ) : (
    <div className="card">{inner}</div>
  );
}
