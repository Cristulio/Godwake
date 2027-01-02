import type { MonsterIntent } from '../../types/combat';
import type { ConditionName } from '../../types/conditions';
import { nameOf } from '../../engine/combat/powers/memory';
import { getLocalizedMonsterActionName } from '../../i18n';

type TFn = (key: string, params?: Record<string, string | number>) => string;

/** "3" when min===max, else "3–6". Null when the intent carries no damage. */
export function rangeText(intent: MonsterIntent): string | null {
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
export function describeIntent(i: MonsterIntent, t: TFn, monsterId?: string): string {
  const unknown = () => t('combat.intent.unknown');
  const actionName = monsterId ? getLocalizedMonsterActionName(monsterId, i.actionName) : i.actionName;
  if (i.misses) return t('combat.intent.misses', { power: nameOf(i.misses) });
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
