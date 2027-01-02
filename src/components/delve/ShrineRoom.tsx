import { useEffect } from 'react';
import { getBlessing } from '../../content/blessings';
import { blessingsAtShrine } from '../../engine/items/roadRelics';
import { playSfx } from '../../engine/audio';
import { useGameStore } from '../../stores/gameStore';
import type { RoomSpec } from '../../types/delve';
import { useT } from '../../i18n/useT';
import { BlessingCard } from '../ui/BlessingCard';
import { Button } from '../ui/Button';
import { OpenRoom } from './OpenRoom';

interface ShrineRoomProps {
  room: RoomSpec;
  onContinue: () => void;
}

/** Three blessings, never two of the same god, and the hero takes one. */
export function ShrineRoom({ room, onContinue }: ShrineRoomProps) {
  const { t, lr } = useT();
  const character = useGameStore((s) => s.character);
  const altar = useGameStore((s) => (s.delve?.altar?.roomId === room.id ? s.delve.altar : undefined));
  const before = useGameStore((s) => s.delve?.rooms.filter((r) => r.kind === 'shrine' && r.id !== room.id && s.delve?.visitedRoomIds?.includes(r.id)).length ?? 0);
  const openAltar = useGameStore((s) => s.openAltar);
  const takeBlessing = useGameStore((s) => s.takeBlessing);

  // It stays in the save: neither a trip to the pack nor a reload may make another offer.
  useEffect(() => openAltar(), [openAltar]);

  if (!character || !altar) return null;
  const { options, taken } = altar;
  const left = Math.min(blessingsAtShrine(character, before) - taken.length, options.filter((id) => !taken.includes(id)).length);
  const shown = left > 0 ? options.filter((id) => !taken.includes(id)) : taken;
  const done = left <= 0;

  return (
    <OpenRoom
      room={room}
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      actions={
        <Button variant={done ? 'primary' : 'secondary'} onClick={onContinue}>
          {done || taken.length > 0 ? t('delve.common.continueDeeper') : t('delve.shrine.leave')}
        </Button>
      }
    >
      <h2 className="section-title">
        {!done ? t(taken.length > 0 ? 'delve.shrine.chooseMore' : 'delve.shrine.chooseBlessing', { n: left }) : taken.length > 0 ? t('delve.shrine.accepts') : t('delve.shrine.empty')}
      </h2>
      {(character.shrineTitheGold ?? 0) > 0 && <p className="card-note">{t('delve.shrine.tithe', { n: character.shrineTitheGold! })}</p>}
      {!done && shown.some((id) => getBlessing(id).gods.length > 1) && <p className="card-note">{t('delve.shrine.bothGods')}</p>}
      {shown.map((id) => (
        <BlessingCard
          key={id}
          blessingId={id}
          onPick={done ? undefined : () => {
            takeBlessing(id);
            playSfx('shrine_chime');
          }}
        />
      ))}
    </OpenRoom>
  );
}
