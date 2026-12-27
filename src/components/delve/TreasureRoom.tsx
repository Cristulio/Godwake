import { useEffect, useState } from 'react';
import type { RoomSpec } from '../../types/delve';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { useGameStore } from '../../stores/gameStore';
import { playSfx } from '../../engine/audio';
import { characterQuirkMods, soulMarkMultiplier } from '../../engine/character/quirks';
import { useT } from '../../i18n/useT';
import { RoomStage } from './RoomStage';

interface TreasureRoomProps {
  room: RoomSpec;
  onContinue: () => void;
}

export function TreasureRoom({ room, onContinue }: TreasureRoomProps) {
  const { t, lr } = useT();
  const addDelveReward = useGameStore((s) => s.addDelveReward);
  const character = useGameStore((s) => s.character);
  const [gold] = useState(() => {
    // addDelveReward applies the gold and soul-mark multipliers; mirror them so
    // the number shown is the number that lands in the purse.
    const mods = character ? characterQuirkMods(character) : {};
    return Math.floor((room.goldReward ?? 0) * (mods.goldMultiplier ?? 1) * (character ? soulMarkMultiplier(character) : 1));
  });

  useEffect(() => {
    if (room.goldReward) {
      addDelveReward(room.goldReward, 0);
      playSfx('coin');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <RoomStage
      room={room}
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      actions={
        <Button variant="primary" onClick={onContinue}>
          {t('delve.common.continueDeeper')}
        </Button>
      }
    >
      {gold > 0 && (
        <div className="card items-center animate-pop-in">
          <Icon name="gold" size={72} />
          <span className="card-title text-4xl">{t('delve.treasure.gold', { n: gold })}</span>
        </div>
      )}
    </RoomStage>
  );
}
