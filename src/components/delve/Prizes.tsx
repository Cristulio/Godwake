import type { RoomSpec } from '../../types/delve';
import { prizeOf } from '../../engine/delve';
import { isFeatureUnlocked } from '../../engine/progression/unlocks';
import { useGameStore } from '../../stores/gameStore';
import { useMetaStore } from '../../stores/metaStore';
import { useT } from '../../i18n/useT';
import { Icon } from '../ui/Icon';

/** What winning the fight in a room pays, and how likely each find is. */
export function Prizes({ room }: { room: RoomSpec }) {
  const { t } = useT();
  const delve = useGameStore((s) => s.delve);
  const character = useGameStore((s) => s.character);
  const meta = useMetaStore();
  if (!delve || !character) return null;
  const { gold, xp, chance, grudge } = prizeOf(delve, character, room, { relics: isFeatureUnlocked('legendaries', meta), sets: isFeatureUnlocked('sets', meta) });
  const found = [
    { icon: 'pack', key: 'item', n: chance.item },
    { icon: 'potion', key: 'potion', n: chance.potion },
    { icon: 'relics', key: 'relic', n: chance.relic },
    { icon: 'medium', key: 'set', n: chance.set },
  ].filter(({ n }) => n > 0);
  return (
    <span className="prizes">
      <span>{t('ui.map.win')}</span>
      <span>
        <Icon name="gold" />
        {t('ui.map.prize.gold', { a: gold[0], b: gold[1] })}
      </span>
      <span>
        <Icon name="xp" />
        {t('ui.map.prize.xp', { n: xp })}
      </span>
      {grudge && (
        <span>
          <Icon name="pack" />
          {t('ui.map.prize.grudge')}
        </span>
      )}
      {found.map(({ icon, key, n }) => (
        <span key={key}>
          <Icon name={icon} />
          {t(`ui.map.prize.${key}`, { n })}
        </span>
      ))}
    </span>
  );
}
