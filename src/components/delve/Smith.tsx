import type { RoomSpec } from '../../types/delve';
import { EQUIP_SLOTS, raise, type EquipSlot } from '../../engine/character/equip';
import { canRaise, smithPrice } from '../../engine/items';
import { playSfx } from '../../engine/audio';
import { freeRaises } from '../../stores/delveStore';
import { useGameStore } from '../../stores/gameStore';
import { ItemIcon } from '../inventory/ItemIcon';
import { Changes } from '../loot/ItemWords';
import { changesBetween, factsOf } from '../loot/outlook';
import { useItemWords } from '../loot/useItemWords';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { useT } from '../../i18n/useT';

interface SmithProps {
  room: RoomSpec;
  /** The rest room: one piece for nothing, in place of sleeping. */
  onOnly?: (slot: EquipSlot) => void;
}

/** Everything the hero wears, and what the smith would make of it. An old favourite can be as good as what is found here. */
export function Smith({ room, onOnly }: SmithProps) {
  const { t } = useT();
  const { nameOf } = useItemWords();
  const character = useGameStore((s) => s.character);
  const delve = useGameStore((s) => s.delve);
  const raiseItem = useGameStore((s) => s.raiseItem);
  if (!character || !delve) return null;
  const chapter = room.chapter ?? 1;
  const worn = EQUIP_SLOTS.filter((slot) => character.equipped[slot]);
  const now = factsOf(character);
  const free = onOnly !== undefined || freeRaises(delve, character, room) > 0;

  return (
    <div className="wares wares-small">
      {worn.map((slot) => {
        const ref = character.equipped[slot]!;
        const better = canRaise(character, slot, chapter);
        const cost = smithPrice(ref, chapter), short = free ? 0 : cost - character.goldInPocket;
        return (
          <article key={slot} className={`card ${better ? '' : 'card-off'}`}>
            <ItemIcon id={ref.itemId} size={80} />
            <div className="ware-words">
              <h3 className="card-title">{nameOf(ref.itemId)}</h3>
              {better ? <Changes changes={changesBetween(now, factsOf(raise(character, slot, chapter)))} /> : <span className="card-note">{t('gear.asGood')}</span>}
              {better && (
                <Button
                  size="sm"
                  className="self-start"
                  variant={short > 0 ? 'secondary' : 'primary'}
                  disabled={short > 0}
                  onClick={() => {
                    playSfx('armor_clang');
                    if (onOnly) onOnly(slot);
                    else raiseItem(slot);
                  }}
                >
                  {free ? t('gear.improveFree') : <><Icon name="gold" />{t(short > 0 ? 'gear.short' : 'gear.improveFor', { n: cost, short })}</>}
                </Button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
