import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { SceneActor } from '../ui/Scene';
import { Stage } from '../ui/Stage';
import { Tabs } from '../ui/Tabs';
import { Tip } from '../ui/Tip';
import { useEscape } from '../ui/useEscape';
import { useGameStore } from '../../stores/gameStore';
import {
  listUpgradesByCategory,
  listClassUpgrades,
  groveUpgradeCost,
  UPGRADE_CATEGORIES,
  type Upgrade,
  type UpgradeCategory,
} from '../../content/upgrades';
import { playMusic, stopMusic, playSfx } from '../../engine/audio';
import { isFeatureUnlocked } from '../../engine/progression/unlocks';
import { getClass } from '../../content/classes';
import { sceneSpot } from '../delve/roomScene';
import { useT } from '../../i18n/useT';

type GroveTab = UpgradeCategory | 'class';

export function DruidGroveScreen() {
  const { t, tc } = useT();
  const character = useGameStore((s) => s.character);
  const ranks = useGameStore((s) => s.unlockedUpgrades);
  const ascensionUnlocked = useGameStore((s) => s.ascensionUnlocked);
  const purchase = useGameStore((s) => s.purchaseUpgrade);
  const goToHub = useGameStore((s) => s.goToHub);
  const delveCount = useGameStore((s) => s.delveCount);
  const chaptersCleared = useGameStore((s) => s.chaptersCleared);
  const renownSpent = useGameStore((s) => s.renownSpent);
  const druidGroveUnlocked = useGameStore((s) => s.druidGroveUnlocked);
  const deepOpen = isFeatureUnlocked('grove-deep', { delveCount, chaptersCleared, renownSpent, druidGroveUnlocked });
  const [picked, setPicked] = useState<GroveTab>();

  useEffect(() => {
    playMusic('grove_theme');
    return () => {
      stopMusic();
    };
  }, []);
  useEscape(goToHub);

  if (!character) {
    return (
      <div className="p-8">
        <Button onClick={goToHub}>{t('hub.backWakeford')}</Button>
      </div>
    );
  }

  const { classId, renown } = character;
  const forTab = (id: GroveTab): Upgrade[] => (id === 'class' ? listClassUpgrades(classId) : listUpgradesByCategory(id));
  const rankOf = (u: Upgrade) => ranks[u.id] ?? 0;
  const nextCost = (u: Upgrade) => (rankOf(u) >= u.maxRank ? Infinity : groveUpgradeCost(u, rankOf(u) + 1, ascensionUnlocked));
  const isLocked = (u: Upgrade) => u.unlock != null && (!deepOpen || (u.unlock.ascension ?? 0) > ascensionUnlocked);
  const tabIds = [...UPGRADE_CATEGORIES, 'class' as const].filter((id) => forTab(id).length > 0);
  const tab = picked ?? tabIds.find((id) => forTab(id).some((u) => !isLocked(u) && nextCost(u) <= renown)) ?? 'survival';
  const tabs = tabIds.map((id) => {
    const ups = forTab(id);
    return {
      id,
      icon: id === 'class' ? 'signature' : id,
      label: id === 'class' ? tc('classes', classId, 'name', getClass(classId).name) : t(`hub.grove.tabs.${id}`),
      note: `${ups.reduce((n, u) => n + rankOf(u), 0)}/${ups.reduce((n, u) => n + u.maxRank, 0)}`,
    };
  });

  return (
    <Stage
      wide
      scene="grove"
      look={sceneSpot('grove').x + 90}
      cast={<SceneActor id={`hero-${classId}`} label={tc('classes', classId, 'name', getClass(classId).name)} x={sceneSpot('grove').x} />}
      title={t('hub.grove.title')}
      caption={t('hub.grove.intro')}
      bar={
        <span className="chip" data-testid="renown-balance">
          <Icon name="renown" />
          {t('hub.grove.renown', { n: renown })}
        </span>
      }
      actions={<Button onClick={goToHub}>{t('hub.backWakeford')}</Button>}
    >
      <Tabs value={tab} onChange={setPicked} tabs={tabs} />
      <div className="shelf">
        {/* Cheapest next rank first, finished ones last. */}
        {[...forTab(tab)]
          .sort((a, b) => nextCost(a) - nextCost(b))
          .map((u) => {
            const rank = rankOf(u);
            const maxed = rank >= u.maxRank;
            const locked = isLocked(u);
            const cost = nextCost(u);
            return (
              <Tip key={u.id} mode="wrap" className="contents" content={tc('upgrades', u.id, 'flavor', u.flavor)}>
                <div className={`card ${maxed ? 'card-gold' : ''} ${locked ? 'card-off' : ''}`}>
                  <span className="flex flex-col gap-1 min-w-0">
                    <span className="card-title">{tc('upgrades', u.id, 'name', u.name)}</span>
                    <span className="pips" aria-label={t('hub.grove.rank', { rank, max: u.maxRank })}>
                      {Array.from({ length: u.maxRank }, (_, i) => (
                        <i key={i} className={i < rank ? 'pip-on' : undefined} />
                      ))}
                    </span>
                    {rank > 0 && <span className={maxed ? 'card-text' : 'card-note'}>{maxed ? u.effectAtRank(rank) : t('hub.grove.now', { effect: u.effectAtRank(rank) })}</span>}
                    {!maxed && <span className="card-text">{rank > 0 ? t('hub.grove.next', { effect: u.effectAtRank(rank + 1) }) : u.effectAtRank(rank + 1)}</span>}
                    {locked && u.unlock && <span className="card-note">{tc('upgrades', u.id, 'unlockLabel', u.unlock.label)}</span>}
                  </span>
                  {!maxed && !locked && (
                    <span className="card-side">
                      <span className="ware-price">
                        <Icon name="renown" />
                        {cost}
                      </span>
                      <Button
                        size="sm"
                        variant={renown < cost ? 'secondary' : 'primary'}
                        clickSound={false}
                        disabled={renown < cost}
                        aria-label={t('hub.grove.buyAria', { name: tc('upgrades', u.id, 'name', u.name), cost })}
                        onClick={() => {
                          setPicked(tab);
                          if (purchase(u.id).ok) playSfx('shrine_chime');
                        }}
                      >
                        {renown < cost ? t('hub.grove.short', { n: cost - renown }) : t('hub.grove.buy')}
                      </Button>
                    </span>
                  )}
                </div>
              </Tip>
            );
          })}
      </div>
    </Stage>
  );
}
