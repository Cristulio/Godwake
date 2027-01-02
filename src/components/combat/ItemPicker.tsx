import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { firstPotionIsDouble } from '../../engine/combat/useItem';
import { getItem } from '../../content/items';
import { Modal } from '../ui/Modal';
import { ItemIcon } from '../inventory/ItemIcon';
import { useT } from '../../i18n/useT';

interface ItemPickerProps {
  character: Character;
  state: CombatState;
  onPick: (inventoryIndex: number) => void;
  onCancel: () => void;
}

export function ItemPicker({ character, state, onPick, onCancel }: ItemPickerProps) {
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
        const spent = firstPotionIsDouble(state, character) ? false : bonus ? character.actionEconomy.bonusActionUsed : character.actionEconomy.actionUsed;
        return (
          <button key={id} type="button" className={`card card-pick ${spent ? 'card-off' : ''}`} disabled={spent} onClick={() => onPick(index)}>
            <ItemIcon id={id} />
            <span className="flex flex-col gap-0.5 min-w-0">
              <span className="card-title">{tc('items', id, 'name', item.name)}</span>
              <span className="card-text">{tc('items', id, 'description', item.description ?? '')}</span>
              <span className={`tip-cost tip-cost-${bonus ? 'bonus' : 'action'}`}>{t(`combat.costLong.${bonus ? 'bonus' : 'action'}`)}</span>
            </span>
            <span className="card-side card-title">×{count}</span>
          </button>
        );
      })}
    </Modal>
  );
}
