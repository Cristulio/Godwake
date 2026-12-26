import type { Character } from '../../types/character';
import { getItem } from '../../content/items';
import { Modal } from '../ui/Modal';
import { ItemIcon } from '../inventory/ItemIcon';
import { useT } from '../../i18n/useT';

interface ItemPickerProps {
  character: Character;
  onPick: (inventoryIndex: number) => void;
  onCancel: () => void;
}

export function ItemPicker({ character, onPick, onCancel }: ItemPickerProps) {
  const { t, tc } = useT();
  const stacks = new Map<string, { index: number; count: number }>();
  character.inventory.forEach((ref, index) => {
    if (getItem(ref.itemId).kind !== 'consumable') return;
    const stack = stacks.get(ref.itemId);
    if (stack) stack.count += 1;
    else stacks.set(ref.itemId, { index, count: 1 });
  });

  return (
    <Modal title={t('combat.itemPicker.title')} icon="use-item" onClose={onCancel}>
      {stacks.size === 0 && <p>{t('combat.itemPicker.empty')}</p>}
      {[...stacks].map(([id, { index, count }]) => {
        const item = getItem(id);
        if (item.kind !== 'consumable') return null;
        const bonus = item.actionCost === 'bonus';
        const spent = bonus ? character.actionEconomy.bonusActionUsed : character.actionEconomy.actionUsed;
        return (
          <button key={id} type="button" className={`card card-pick ${spent ? 'card-off' : ''}`} disabled={spent} onClick={() => onPick(index)}>
            <ItemIcon item={item} />
            <span className="flex flex-col gap-0.5 min-w-0">
              <span className="card-title">{tc('items', id, 'name', item.name)}</span>
              {item.healDice && <b className="card-text">{t('combat.itemPicker.heal', { dice: item.healDice })}</b>}
              {item.healPercent && <b className="card-text">{t('combat.itemPicker.healPct', { pct: item.healPercent })}</b>}
              <span className="card-note">{tc('items', id, 'description', item.description ?? '')}</span>
              <span className={`tip-cost tip-cost-${bonus ? 'bonus' : 'action'}`}>{t(`combat.costLong.${bonus ? 'bonus' : 'action'}`)}</span>
            </span>
            <span className="card-side card-title">×{count}</span>
          </button>
        );
      })}
    </Modal>
  );
}
