import { useState } from 'react';
import type { RoomSpec } from '../../types/delve';
import { Button } from '../ui/Button';
import { useGameStore } from '../../stores/gameStore';
import { raisable } from '../../engine/items';
import type { EquipSlot } from '../../engine/character/equip';
import { restHeal } from '../../engine/delve';
import { playSfx } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { ForkCard } from './ForkCard';
import { OpenRoom } from './OpenRoom';
import { Smith } from './Smith';

interface RestRoomProps {
  room: RoomSpec;
  onContinue: () => void;
}

export function RestRoom({ room, onContinue }: RestRoomProps) {
  const { t, lr } = useT();
  const character = useGameStore((s) => s.character);
  const restChoice = useGameStore((s) => s.delve?.restChoice ?? null);
  const pickRestChoice = useGameStore((s) => s.pickRestChoice);
  const [showStone, setShowStone] = useState(false);

  if (!character) return null;

  const committed = restChoice !== null;
  const anyRaisable = raisable(character, room.chapter ?? 1).length > 0;
  const heal = restHeal(character);

  function handleRest() {
    if (committed) return;
    pickRestChoice('rest');
    setShowStone(false);
    playSfx('heal_chime');
  }

  function handleHone(slot: EquipSlot) {
    if (committed) return;
    pickRestChoice('hone', slot);
    setShowStone(false);
  }

  return (
    <OpenRoom
      room={room}
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      actions={
        <Button variant={committed ? 'primary' : 'secondary'} onClick={onContinue}>
          {t('delve.common.continueDeeper')}
        </Button>
      }
    >
      <h2 className="section-title">{t('delve.rest.forkIntro')}</h2>
      <ForkCard
        icon="rest"
        title={t('delve.rest.option.rest.title')}
        text={heal > 0 ? t('delve.rest.option.rest.text', { n: heal }) : t('delve.rest.option.rest.textUnhurt')}
        state={restChoice === 'rest' ? 'taken' : committed ? 'closed' : 'open'}
        onPick={handleRest}
        result={t('delve.rest.rested')}
      />
      <ForkCard
        icon="hone"
        title={t('delve.rest.option.hone.title')}
        text={t('delve.rest.option.hone.text')}
        state={restChoice === 'hone' ? 'taken' : committed ? 'closed' : showStone ? 'active' : 'open'}
        blocked={anyRaisable ? undefined : t('delve.rest.honeAllCapped')}
        onPick={() => {
          setShowStone((cur) => !cur);
          playSfx('ui_click');
        }}
        result={t('delve.rest.honeTaken')}
      >
        <Smith room={room} onOnly={handleHone} />
      </ForkCard>
    </OpenRoom>
  );
}
