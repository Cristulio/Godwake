import { memo } from 'react';
import type { MonsterIntent } from '../../types/combat';
import type { ConditionName } from '../../types/conditions';
import { useT } from '../../i18n/useT';
import { getLocalizedMonsterActionName } from '../../i18n';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { describeIntent, rangeText } from './intentText';

/** What this enemy will do on its next turn. */

interface IntentBadgeProps {
  intent: MonsterIntent;
  /** Owning monster's def id — localizes the wind-up action name in its label. */
  monsterId?: string;
}

const COLOR: Record<MonsterIntent['kind'], string> = {
  attack: 'var(--color-accent-blood)',
  multiattack: 'var(--color-accent-blood)',
  drain: 'var(--color-status-necrotic)',
  paralyze: 'var(--color-status-holy)',
  debuff: 'var(--color-status-poison)',
  summon: 'var(--color-accent-arcane)',
  'sustain-heal': 'var(--color-status-poison)',
  ward: 'var(--color-accent-amber)',
  windup: 'var(--color-accent-torch)',
};

// Per-condition tint for debuff intents, so a poison read differs from a fear read.
const DEBUFF_COLORS: Partial<Record<ConditionName, string>> = {
  poisoned: 'var(--color-status-poison)',
  frightened: 'var(--color-accent-arcane)',
  blinded: 'var(--color-text-secondary)',
  restrained: 'var(--color-accent-teal-shadow)',
  weakened: 'var(--color-text-secondary)',
};

function valueText(intent: MonsterIntent, t: ReturnType<typeof useT>['t']): string | null {
  if (intent.misses) return t('fight.willMiss');
  if (intent.kind === 'windup') return intent.imminent ? rangeText(intent) : null;
  const range = rangeText(intent);
  if (intent.kind === 'multiattack') return `${intent.hits ?? 2}× ${range ?? '?'}`;
  return range;
}

function IntentBadgeImpl({ intent, monsterId }: IntentBadgeProps) {
  const { t } = useT();
  const describe = describeIntent(intent, t, monsterId);
  const color =
    intent.kind === 'debuff'
      ? DEBUFF_COLORS[intent.condition ?? 'poisoned'] ?? COLOR.debuff
      : intent.kind === 'windup' && intent.imminent
        ? 'var(--color-accent-blood)'
        : COLOR[intent.kind];
  const value = valueText(intent, t);
  const urgent =
    intent.kind === 'attack' ||
    intent.kind === 'multiattack' ||
    intent.kind === 'drain' ||
    intent.kind === 'paralyze' ||
    (intent.kind === 'windup' && intent.imminent === true);

  // A wind-up says its name, so there's time to get ready for it.
  const windupName =
    intent.kind === 'windup'
      ? monsterId
        ? getLocalizedMonsterActionName(monsterId, intent.actionName)
        : intent.actionName
      : null;
  const charging = intent.kind === 'windup' && !intent.imminent;

  return (
    <Tip mode="wrap" content={describe}>
      <span
        className={`enemy-intent-badge ${urgent ? 'enemy-intent-urgent' : ''} ${charging ? 'enemy-intent-windup' : ''}`}
        style={{ color, borderColor: color }}
        role="note"
        aria-label={describe}
      >
        <Icon name={intent.kind} />
        <span className="flex flex-col items-start">
          {windupName && <span className="enemy-intent-value enemy-intent-label">{windupName}</span>}
          {value && <span className="enemy-intent-value">{value}</span>}
        </span>
      </span>
    </Tip>
  );
}

export const IntentBadge = memo(IntentBadgeImpl);
