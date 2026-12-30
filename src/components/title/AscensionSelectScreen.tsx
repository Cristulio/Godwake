import { useState } from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { OpenStage } from '../ui/OpenStage';
import { useEscape } from '../ui/useEscape';
import { useGameStore } from '../../stores/gameStore';
import { ascensionDungeonTwists, ascensionEliteVariants, ascensionExclusiveLoot, getAscensionLevel } from '../../engine/delve';
import { useT } from '../../i18n/useT';

/** New Game+, step one: how much harder the next run hits. */
export function AscensionSelectScreen() {
  const { t } = useT();
  const ascensionUnlocked = useGameStore((s) => s.ascensionUnlocked);
  const storedAscension = useGameStore((s) => s.selectedAscension);
  const confirmAscensionSelection = useGameStore((s) => s.confirmAscensionSelection);
  const goToTitle = useGameStore((s) => s.goToTitle);
  const [selected, setSelected] = useState(() => Math.max(0, Math.min(storedAscension || ascensionUnlocked, ascensionUnlocked)));
  const level = getAscensionLevel(selected);
  const over = (mult: number) => Math.round((mult - 1) * 100);
  const numbers = [
    { icon: 'hp', key: 'enemyHp', pct: over(level.enemyHpMult) },
    { icon: 'attack', key: 'enemyDamage', pct: over(level.enemyDamageMult) },
    { icon: 'boss', key: 'bossHp', pct: over(level.bossHpMult) },
    { icon: 'gold', key: 'lessGold', pct: -over(level.goldFindMult) },
    { icon: 'renown', key: 'renownReward', pct: over(level.renownMult) },
    { icon: 'grove', key: 'grovePrices', pct: over(level.upgradeCostMult) },
  ].filter((l) => l.pct > 0);
  const news = [
    { icon: 'elite', key: 'elites', pct: 0, on: ascensionEliteVariants(selected) },
    { icon: 'event', key: 'twists', pct: 0, on: ascensionDungeonTwists(selected) },
    { icon: 'treasure', key: 'loot', pct: 0, on: ascensionExclusiveLoot(selected) },
  ].filter((l) => l.on);
  const lines = [...numbers, ...news];

  useEscape(goToTitle);

  return (
    <OpenStage
      scene="end-throne"
      look={206}
      title={t('screens.ascension.heading')}
      caption={t('screens.ascension.intro')}
      actions={
        <>
          <Button onClick={goToTitle}>{t('ui.common.back')}</Button>
          <Button variant="primary" size="lg" onClick={() => confirmAscensionSelection(selected)}>
            {t('screens.ascension.chooseSoul')}
          </Button>
        </>
      }
    >
      <h2 className="section-title">{t('screens.ascension.label', { n: selected })}</h2>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: ascensionUnlocked + 1 }, (_, lvl) => (
          <button
            key={lvl}
            type="button"
            className="pick-number"
            aria-label={t('screens.ascension.label', { n: lvl })}
            aria-pressed={lvl === selected}
            onClick={() => setSelected(lvl)}
          >
            {lvl}
          </button>
        ))}
      </div>
      {lines.length === 0 && <p className="card-text">{t('screens.ascension.noModifiers')}</p>}
      <ul className="stat-lines">
        {lines.map((l) => (
          <li key={l.key}>
            <Icon name={l.icon} />
            {t(`screens.ascension.${l.key}`, { pct: l.pct })}
          </li>
        ))}
      </ul>
    </OpenStage>
  );
}
