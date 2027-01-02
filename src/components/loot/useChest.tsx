import { useEffect, useState, type ReactNode } from 'react';
import { loadAhead } from '../../assets/pictures';
import type { RoomSpec } from '../../types/delve';
import { useGameStore } from '../../stores/gameStore';
import { Button } from '../ui/Button';
import { useT } from '../../i18n/useT';
import { Chest } from './Chest';
import { lootPicture } from './lootPicture';
import { openerOf } from './openers';

const CHEST = ['chest', 'chest-open', 'lock', 'gold'];

/**
 * The chest of this room, if it has one. While it waits, `button` takes the place of the way on,
 * and once it is clicked `opened` covers the whole window until one thing is kept.
 */
export function useChest(room: RoomSpec | null): { waits: boolean; button: ReactNode; opened: ReactNode } {
  const { t } = useT();
  const chest = useGameStore((s) => s.delve?.chest);
  const character = useGameStore((s) => s.character);
  const take = useGameStore((s) => s.takeFromChest);
  const [open, setOpen] = useState(false);
  const waiting = character && room && chest?.roomId === room.id && chest.taken === undefined ? chest : null;
  const classId = character?.classId;
  useEffect(() => {
    if (!waiting || !classId) return;
    loadAhead([...CHEST, `opener-${openerOf(classId).how}`, ...waiting.items.map((i) => i.itemId)].flatMap((id) => lootPicture(id) ?? []));
  }, [waiting, classId]);
  if (!waiting || !character) return { waits: false, button: null, opened: null };
  return {
    waits: true,
    button: (
      <Button variant="primary" size="lg" onClick={() => setOpen(true)}>
        {t('gear.openChest')}
      </Button>
    ),
    opened: open && <Chest character={character} items={waiting.items} gold={waiting.gold} onTake={take} onLeave={() => take(null)} />,
  };
}
