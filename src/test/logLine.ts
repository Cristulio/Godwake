import { t } from '../i18n';

/**
 * A pattern for one combat-log line. Name the parameters that matter; the rest
 * match anything. Tests go by key, so rewording a line never breaks them.
 */
export function logLine(key: string, params: Record<string, string | number> = {}): RegExp {
  const escaped = t(`combat.log.${key}`, params).trim().replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  return new RegExp(escaped.replace(/\{\w+\}/g, '.*?'));
}
