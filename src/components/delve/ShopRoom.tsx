import { useEffect } from 'react';
import type { RoomSpec } from '../../types/delve';
import { Button } from '../ui/Button';
import { playMusic, stopMusic } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { OpenRoom } from './OpenRoom';
import { WareShelves } from './WareShelves';

interface ShopRoomProps {
  room: RoomSpec;
  onContinue: () => void;
}

export function ShopRoom({ room, onContinue }: ShopRoomProps) {
  const { t, lr } = useT();
  useEffect(() => {
    playMusic('shop_theme');
    return () => stopMusic();
  }, []);

  return (
    <OpenRoom
      room={room}
      className="open-level open-shop"
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      actions={
        <Button variant="primary" onClick={onContinue}>
          {t('ui.shop.moveOn')}
        </Button>
      }
    >
      <WareShelves room={room} full />
    </OpenRoom>
  );
}
