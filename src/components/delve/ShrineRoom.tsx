import { useEffect, useState } from 'react';
import type { DelveState, RoomSpec } from '../../types/delve';
import { BlessingCard } from '../ui/BlessingCard';
import { Button } from '../ui/Button';
import { useGameStore } from '../../stores/gameStore';
import { useDelveStore } from '../../stores/delveStore';
import { getActiveRoller } from '../../engine/dice';
import { rollBlessingOptions, altarSize } from '../../engine/character/blessings';
import { baneQuirkCount } from '../../engine/character/quirks';
import { blessingsAtShrine } from '../../engine/items';
import { playSfx } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { OpenRoom } from './OpenRoom';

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
  const [altar, setAltar] = useState<Altar>(() => {
    const seen = savedAltar(room);
    if (seen) return seen;
    const owned = character?.blessings ?? [];
    const count = character ? altarSize(character) : 0;
    return { roomId: room.id, options: count > 0 ? rollBlessingOptions(getActiveRoller(), count, character ?? undefined, owned) : [], chosen: null };
  });
  const { options, chosen, first } = altar;

  useEffect(() => {
    if (savedAltar(room)) return;
    saveAltar(altar);
    if (tithe > 0) grantTitheGold(tithe);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pick(id: string) {
    addBlessing(id);
    // The Last Oath: the first shrine of the run gives two.
    const delve = useDelveStore.getState().delve;
    const before = (delve?.visitedRoomIds ?? []).filter((r) => r !== room.id && delve!.rooms.some((q) => q.id === r && q.kind === 'shrine')).length;
    const more = !first && options.length > 1 && character && blessingsAtShrine(character, before) > 1;
    const taken: Altar = more ? { ...altar, options: options.filter((o) => o !== id), first: id } : { ...altar, chosen: id };
    saveAltar(taken);
    setAltar(taken);
    playSfx('shrine_chime');
  }

  const shown = chosen ? [first, chosen].filter((id) => id !== undefined) : options;
  return (
    <OpenRoom
      room={room}
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      actions={
        <Button variant={chosen || shown.length === 0 ? 'primary' : 'secondary'} onClick={onContinue}>
          {chosen || shown.length === 0 ? t('delve.common.continueDeeper') : t('delve.shrine.leave')}
        </Button>
      }
    >
      <h2 className="section-title">
        {chosen ? t('delve.shrine.accepts') : first ? t('delve.shrine.chooseAgain') : shown.length > 0 ? t('delve.shrine.chooseBlessing') : t('delve.shrine.empty')}
      </h2>
      {tithe > 0 && <p className="card-note">{t('delve.shrine.tithe', { n: tithe })}</p>}
      {shown.map((id) => (
        <BlessingCard key={id} blessingId={id} onPick={chosen ? undefined : () => pick(id)} baneCount={baneCount} delveLevel={delveLevel} />
      ))}
    </OpenRoom>
  );
}
