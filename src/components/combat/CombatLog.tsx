import { useEffect, useRef } from 'react';
import type { CombatLogEntry } from '../../types/combat';
import { useT } from '../../i18n/useT';

interface CombatLogProps {
  entries: CombatLogEntry[];
  caption?: string;
  /** Cap on rendered entries; older are clipped. Default 80. */
  maxEntries?: number;
}

// Rolls and wounds are what the player looks for, so they stand out; turn
// markers and colour recede. The hero's own beats read one step stronger.
const KIND_STYLE: Record<string, string> = {
  roll: 'text-[16px] text-[var(--color-text-primary)]',
  damage: 'text-[16px] font-bold text-[#f08070]',
  system: 'text-[15px] text-[var(--color-accent-gold)]',
  narration: 'text-[15px] text-[var(--color-text-secondary)]',
};

const PLAYER_KIND_STYLE: Record<string, string> = {
  roll: 'text-[17px] font-bold text-[var(--color-accent-amber)]',
  damage: 'text-[19px] font-bold text-[var(--color-dmg-normal)]',
};

export function CombatLog({ entries, caption, maxEntries = 80 }: CombatLogProps) {
  const { t } = useT();
  const ref = useRef<HTMLDivElement>(null);
  // Not the length: the store caps the log, and from then on it stays the same.
  const newest = entries.at(-1)?.id;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [newest]);

  // Show only the last N entries — combat log doesn't need to be unbounded
  // and DOM-rendering 500+ log lines per delve is wasteful.
  const tail = entries.length > maxEntries
    ? entries.slice(-maxEntries)
    : entries;
  const clipped = entries.length - tail.length;

  return (
    <div ref={ref} className="combat-log">
      {clipped > 0 && (
        <div className="text-[var(--color-text-dim)] text-sm text-center pb-1">
          {clipped === 1 ? t('combat.order.clippedOne', { n: clipped }) : t('combat.order.clippedMany', { n: clipped })}
        </div>
      )}
      {caption && clipped === 0 && <p className="log-caption">{caption}</p>}
      {tail.map((entry) => {
        const kind = entry.kind ?? 'narration';
        const own = entry.source === 'player' ? PLAYER_KIND_STYLE[kind] : undefined;
        return (
          <div key={entry.id} className={`${own ?? KIND_STYLE[kind] ?? ''} leading-snug mb-1`}>
            {entry.text}
          </div>
        );
      })}
    </div>
  );
}
