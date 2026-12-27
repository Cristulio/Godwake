import { useEffect } from 'react';
import type { RoomSpec } from '../../types/delve';
import { Button } from '../ui/Button';
import { playMusic, stopMusic } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { RoomStage } from './RoomStage';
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
    <RoomStage
      room={room}
      wide
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      actions={
        <Button variant="primary" onClick={onContinue}>
          {t('ui.shop.moveOn')}
        </Button>
      }
    >
      <WareShelves room={room} full />
    </RoomStage>
  );
}
