import { useEffect, useState } from 'react';
import type { RoomSpec } from '../../types/delve';
import { BlessingCard } from '../ui/BlessingCard';
import { Button } from '../ui/Button';
import { useGameStore } from '../../stores/gameStore';
import { getActiveRoller } from '../../engine/dice';
import { rollBlessingOptions, blessingsForCharacter } from '../../engine/character/blessings';
import { baneQuirkCount } from '../../engine/character/quirks';
import { playSfx } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { RoomStage } from './RoomStage';

interface ShrineRoomProps {
  room: RoomSpec;
  onContinue: () => void;
}

/** What each altar offered and what was taken: opening the pack unmounts the room, and coming back must not deal new cards. */
const altars = new WeakMap<RoomSpec, { options: string[]; chosen: string | null }>();

export function ShrineRoom({ room, onContinue }: ShrineRoomProps) {
  const { t, lr } = useT();
  const addBlessing = useGameStore((s) => s.addBlessing);
  const grantTitheGold = useGameStore((s) => s.grantTitheGold);
  const character = useGameStore((s) => s.character);
  const tithe = character?.shrineTitheGold ?? 0;
  const baneCount = character ? baneQuirkCount(character) : 0;
  const delveLevel = character?.level ?? 1;
  // Blessings are used up over a run: three cards (plus Wider Pantheon), fewer
  // once this life has taken most of what its class can be offered.
  const [{ options, chosen }, setAltar] = useState(() => {
    const seen = altars.get(room);
    if (seen) return seen;
    const owned = character?.blessings ?? [];
    const left = Math.max(0, blessingsForCharacter(character ?? undefined).length - owned.length);
    const count = Math.min(3 + (character?.shrineOptionBonus ?? 0), left);
    return { options: count > 0 ? rollBlessingOptions(getActiveRoller(), count, character ?? undefined, owned) : [], chosen: null as string | null };
  });

  useEffect(() => {
    if (altars.has(room)) return;
    altars.set(room, { options, chosen });
    if (tithe > 0) grantTitheGold(tithe);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pick(id: string) {
    addBlessing(id);
    altars.set(room, { options, chosen: id });
    setAltar({ options, chosen: id });
    playSfx('shrine_chime');
  }

  const shown = chosen ? [chosen] : options;
  return (
    <RoomStage
      room={room}
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      actions={
        <Button variant={chosen || shown.length === 0 ? 'primary' : 'ghost'} onClick={onContinue}>
          {chosen || shown.length === 0 ? t('delve.common.continueDeeper') : t('delve.shrine.leave')}
        </Button>
      }
    >
      <h2 className="section-title">
        {chosen ? t('delve.shrine.accepts') : shown.length > 0 ? t('delve.shrine.chooseBlessing') : t('delve.shrine.empty')}
      </h2>
      {tithe > 0 && <p className="card-note">{t('delve.shrine.tithe', { n: tithe })}</p>}
      {shown.map((id) => (
        <BlessingCard key={id} blessingId={id} onPick={chosen ? undefined : () => pick(id)} baneCount={baneCount} delveLevel={delveLevel} />
      ))}
    </RoomStage>
  );
}
