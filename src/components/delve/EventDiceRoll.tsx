import { useT } from '../../i18n/useT';
import { formatModifier } from '../../types/abilities';
import { RollScene } from '../ui/RollScene';
import type { SkillCheckResult } from '../../engine/character/skillCheck';

interface EventDiceRollProps {
  check: SkillCheckResult;
  /** Already-localized skill name (e.g. "Persuasion" / "Persuasión"). */
  skillName: string;
  onDone: () => void;
}

export function EventDiceRoll({ check, skillName, onDone }: EventDiceRollProps) {
  const { t } = useT();
  const bonus = check.abilityMod + check.proficiencyMod;
  return (
    <RollScene
      title={skillName}
      natural={check.d20}
      good={check.passed}
      glow={check.d20 === 20}
      sum={
        <>
          {check.d20}
          {bonus !== 0 && ` ${formatModifier(bonus)}`} = <b>{check.total}</b> {t('delve.event.vsDc', { dc: check.dc })}
        </>
      }
      verdict={check.passed ? t('delve.event.success') : t('delve.event.failure')}
      onDone={onDone}
    />
  );
}
