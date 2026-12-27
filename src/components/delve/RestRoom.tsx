import { useEffect, useState } from 'react';
import type { RoomSpec } from '../../types/delve';
import { Button } from '../ui/Button';
import { useGameStore } from '../../stores/gameStore';
import { useMetaStore } from '../../stores/metaStore';
import { getItem } from '../../content/items';
import { enhancementOf } from '../../engine/items';
import { honeableSlots, canHoneSlot } from '../../engine/delve/hone';
import { ItemIcon } from '../inventory/ItemIcon';
import { localizedItemName } from '../inventory/itemDisplay';
import { playSfx } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { ForkCard } from './ForkCard';
import { RoomStage } from './RoomStage';

interface RestRoomProps {
  room: RoomSpec;
  onContinue: () => void;
}

export function RestRoom({ room, onContinue }: RestRoomProps) {
  const { t, lr } = useT();
  const character = useGameStore((s) => s.character);
  const restChoice = useGameStore((s) => s.delve?.restChoice ?? null);
  const pickRestChoice = useGameStore((s) => s.pickRestChoice);
  const showTaunt = useGameStore((s) => s.showTaunt);
  const [showStone, setShowStone] = useState(false);

  // Inara whispers when the player first reaches an alcove, once per soul.
  useEffect(() => {
    if (useMetaStore.getState().seenDialogueBeats.includes('imoen-rest-whisper')) return;
    const id = setTimeout(() => {
      showTaunt('imoen', 'rest');
      useMetaStore.getState().markDialogueBeatSeen('imoen-rest-whisper');
    }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!character) return null;

  const committed = restChoice !== null;
  const honeSlots = honeableSlots(character);
  const anyHoneable = honeSlots.some((slot) => canHoneSlot(character, slot));
  const heal = Math.min(Math.floor(character.hp.max * 0.7), character.hp.max - character.hp.current);

  function handleRest() {
    if (committed) return;
    pickRestChoice('rest');
    setShowStone(false);
    playSfx('heal_chime');
  }

  function handleHone(slot: (typeof honeSlots)[number]) {
    if (committed || !canHoneSlot(character!, slot)) return;
    pickRestChoice('hone', slot);
    setShowStone(false);
    playSfx('ui_click');
  }

  return (
    <RoomStage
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
        blocked={anyHoneable ? undefined : honeSlots.length === 0 ? t('delve.rest.honeNone') : t('delve.rest.honeAllCapped')}
        onPick={() => {
          setShowStone((cur) => !cur);
          playSfx('ui_click');
        }}
        result={t('delve.rest.honeTaken')}
      >
        <div className="grid sm:grid-cols-2 gap-2">
          {honeSlots.map((slot) => {
            const ref = character.equipped[slot]!;
            const cur = enhancementOf(ref);
            const atCap = !canHoneSlot(character, slot);
            return (
              <button type="button" key={slot} className="card" disabled={atCap} onClick={() => handleHone(slot)}>
                <ItemIcon item={getItem(ref.itemId)} gearRarity={ref.rolled?.rarity} size={40} />
                <span className="min-w-0">
                  <span className="card-text block">{localizedItemName(ref) || getItem(ref.itemId).name}</span>
                  <span className="card-note text-[var(--color-accent-gold)]">
                    {atCap ? t('delve.rest.honeAtCap') : t('delve.rest.honeUpgrade', { from: cur, to: cur + 1 })}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </ForkCard>
    </RoomStage>
  );
}
