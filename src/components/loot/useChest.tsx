import { useState, type ReactNode } from 'react';
import type { RoomSpec } from '../../types/delve';
import { useGameStore } from '../../stores/gameStore';
import { Button } from '../ui/Button';
import { useT } from '../../i18n/useT';
import { Chest } from './Chest';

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
  if (!room || !character || chest?.roomId !== room.id || chest.taken !== undefined) return { waits: false, button: null, opened: null };
  return {
    waits: true,
    button: (
      <Button variant="primary" size="lg" onClick={() => setOpen(true)}>
        {t('gear.openChest')}
      </Button>
    ),
    opened: open && <Chest character={character} items={chest.items} gold={chest.gold} onTake={take} onLeave={() => take(null)} />,
  };
}
