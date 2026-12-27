import { useEffect, useState } from 'react';
import type { DelveState, RoomSpec } from '../../types/delve';
import { BlessingCard } from '../ui/BlessingCard';
import { Button } from '../ui/Button';
import { useGameStore } from '../../stores/gameStore';
import { useDelveStore } from '../../stores/delveStore';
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

type Altar = NonNullable<DelveState['altar']>;

/** Kept in the save: neither a trip to the pack nor a reload may deal new cards, pay the tithe again or give a second blessing. */
function savedAltar(room: RoomSpec): Altar | null {
  const altar = useDelveStore.getState().delve?.altar;
  return altar?.roomId === room.id ? altar : null;
}

function saveAltar(altar: Altar): void {
  useDelveStore.setState((s) => (s.delve ? { delve: { ...s.delve, altar } } : s));
}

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
  const [altar, setAltar] = useState<Altar>(() => {
    const seen = savedAltar(room);
    if (seen) return seen;
    const owned = character?.blessings ?? [];
    const left = Math.max(0, blessingsForCharacter(character ?? undefined).length - owned.length);
    const count = Math.min(3 + (character?.shrineOptionBonus ?? 0), left);
    return { roomId: room.id, options: count > 0 ? rollBlessingOptions(getActiveRoller(), count, character ?? undefined, owned) : [], chosen: null };
  });
  const { options, chosen } = altar;

  useEffect(() => {
    if (savedAltar(room)) return;
    saveAltar(altar);
    if (tithe > 0) grantTitheGold(tithe);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pick(id: string) {
    addBlessing(id);
    const taken = { ...altar, chosen: id };
    saveAltar(taken);
    setAltar(taken);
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
