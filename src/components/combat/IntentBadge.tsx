import { memo } from 'react';
import type { MonsterIntent } from '../../types/combat';
import type { ConditionName } from '../../types/conditions';
import { useT } from '../../i18n/useT';
import { getLocalizedMonsterActionName } from '../../i18n';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';

type TFn = (key: string, params?: Record<string, string | number>) => string;

/** What this enemy will do on its next turn. */

interface IntentBadgeProps {
  intent: MonsterIntent;
  /** Owning monster's def id — localizes the wind-up action name in its label. */
  monsterId?: string;
}

/** "3" when min===max, else "3–6". Null when the intent carries no damage. */
function rangeText(intent: MonsterIntent): string | null {
  const { damageMin, damageMax } = intent;
  if (damageMin === undefined || damageMax === undefined) return null;
  return damageMin === damageMax ? `${damageMin}` : `${damageMin}–${damageMax}`;
}

/** Total damage across all swings of a multiattack, as a range string. */
function multiTotalText(intent: MonsterIntent): string | null {
  const { damageMin, damageMax, hits } = intent;
  if (damageMin === undefined || damageMax === undefined || !hits) return null;
  const lo = damageMin * hits;
  const hi = damageMax * hits;
  return lo === hi ? `${lo}` : `${lo}–${hi}`;
}

/** What a condition does to the player — so the read is actionable, not just a name. */
function debuffEffect(c: ConditionName | undefined, t: TFn): string {
  switch (c) {
    case 'poisoned':
    case 'frightened':
    case 'blinded':
    case 'restrained':
    case 'weakened':
      return t(`combat.intent.effect.${c}`);
    default:
      return t('combat.intent.effect.default');
  }
}

/** The localized tooltip / screen-reader description for an intent. */
function describeIntent(i: MonsterIntent, t: TFn, monsterId?: string): string {
  const unknown = () => t('combat.intent.unknown');
  const actionName = monsterId ? getLocalizedMonsterActionName(monsterId, i.actionName) : i.actionName;
  switch (i.kind) {
    case 'attack':
      return t('combat.intent.attack', { dmg: rangeText(i) ?? unknown() });
    case 'multiattack': {
      const total = multiTotalText(i);
      return t('combat.intent.multiattack', {
        hits: i.hits ?? 2,
        per: rangeText(i) ?? unknown(),
        total: total ? t('combat.intent.multiTotal', { total }) : '',
      });
    }
    case 'drain':
      return t('combat.intent.drain', { dmg: rangeText(i) ?? unknown() });
    case 'paralyze':
      return t('combat.intent.paralyze');
    case 'debuff':
      return t('combat.intent.debuff', { effect: debuffEffect(i.condition, t) });
    case 'summon':
      return t('combat.intent.summon');
    case 'sustain-heal':
      return t('combat.intent.sustainHeal');
    case 'ward':
      return t('combat.intent.ward');
    case 'windup': {
      const line = i.imminent
        ? t('combat.intent.windupImminent', { action: actionName })
        : t('combat.intent.windupCharging', { action: actionName });
      const dmg = rangeText(i);
      return dmg ? `${line} ${t('combat.intent.windupDamage', { dmg })}` : line;
    }
  }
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

function valueText(intent: MonsterIntent): string | null {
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
  const value = valueText(intent);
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
