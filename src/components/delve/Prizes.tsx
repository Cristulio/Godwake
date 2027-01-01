import type { RoomSpec } from '../../types/delve';
import { prizeOf } from '../../engine/delve';
import { itemsToChooseFrom, offerItems } from '../../engine/items';
import { offerSeed } from '../../stores/delveStore';
import { ItemIcon } from '../inventory/ItemIcon';
import { useItemWords } from '../loot/useItemWords';
import { isFeatureUnlocked } from '../../engine/progression/unlocks';
import { useGameStore } from '../../stores/gameStore';
import { useMetaStore } from '../../stores/metaStore';
import { useT } from '../../i18n/useT';
import { Icon } from '../ui/Icon';

/** What winning the fight in a room pays, and how likely each find is. */
export function Prizes({ room }: { room: RoomSpec }) {
  const { t } = useT();
  const { nameOf } = useItemWords();
  const delve = useGameStore((s) => s.delve);
  const character = useGameStore((s) => s.character);
  const meta = useMetaStore();
  if (!delve || !character) return null;
  const { gold, xp, chance, items, known } = prizeOf(delve, character, room, isFeatureUnlocked('relics', meta));
  const inside = items > 0 && known ? offerItems(character, { seed: offerSeed(delve, room.id), chapter: room.chapter ?? 1, count: itemsToChooseFrom(character), boss: room.kind === 'boss' }) : [];
  const found = [
    { icon: 'potion', key: 'potion', n: chance.potion },
    { icon: 'relics', key: 'relic', n: chance.relic },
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
      {items > 0 && (
        <span>
          <Icon name="treasure" />
          {t('ui.map.prize.items', { n: items })}
        </span>
      )}
      {inside.map(({ itemId }) => (
        <span key={itemId}>
          <ItemIcon id={itemId} size={32} />
          {nameOf(itemId)}
        </span>
      ))}
      {found.map(({ icon, key, n }) => (
        <span key={key}>
          <Icon name={icon} />
          {t(`ui.map.prize.${key}`, { n })}
        </span>
      ))}
    </span>
  );
}
