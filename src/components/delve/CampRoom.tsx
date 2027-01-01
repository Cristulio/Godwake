import { useState } from 'react';
import type { ItemRef } from '../../schemas/item';
import type { RoomSpec } from '../../types/delve';
import { getItem } from '../../content/items';
import { playSfx } from '../../engine/audio';
import { restHeals, slotsToStake, type CampDeed } from '../../engine/delve/camp';
import { chapterNumber, numberOf, slotsToRaise } from '../../engine/delve/hone';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';
import { ItemIcon } from '../inventory/ItemIcon';
import { ItemLines } from '../inventory/ItemLines';
import { baseStatLine, itemTypeLabel, localizedItemName } from '../inventory/itemDisplay';
import { GEAR_RARITY_COLOR } from '../inventory/rarity';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { ForkCard, type ForkState } from './ForkCard';
import { OpenRoom } from './OpenRoom';
import { WareShelves } from './WareShelves';

interface CampRoomProps {
  room: RoomSpec;
  onContinue: () => void;
}

function PieceButton({ piece, note, whole, onPick }: { piece: ItemRef; note?: string; whole?: boolean; onPick: () => void }) {
  const item = getItem(piece.itemId), rarity = piece.rolled?.rarity ?? 'white';
  return (
    <button type="button" className="card" onClick={onPick}>
      <ItemIcon item={item} gearRarity={rarity} size={whole ? 48 : 40} />
      <span className="flex flex-col gap-0.5 min-w-0">
        <span className={whole ? 'card-title' : 'card-text'} style={{ color: rarity === 'white' ? undefined : GEAR_RARITY_COLOR[rarity] }}>{localizedItemName(piece)}</span>
        {note && <span className="card-note">{note}</span>}
        {whole && <span className="card-note">{item.kind === 'accessory' ? itemTypeLabel(item) : baseStatLine(item)}</span>}
        {whole && <ItemLines itemRef={piece} />}
      </span>
    </button>
  );
}

/** Any fire on the way. There is time for one thing: rest, the smith, or a game for something the hero has on. */
export function CampRoom({ room, onContinue }: CampRoomProps) {
  const { t, lr } = useT();
  const character = useGameStore((s) => s.character);
  const camp = useGameStore((s) => (s.delve?.camp?.roomId === room.id ? s.delve.camp : undefined));
  const restAtCamp = useGameStore((s) => s.restAtCamp);
  const visitSmith = useGameStore((s) => s.visitSmith);
  const stakeAtCamp = useGameStore((s) => s.stakeAtCamp);
  const takeStake = useGameStore((s) => s.takeStake);
  const [open, setOpen] = useState<CampDeed | null>(null);
  const [caravan, setCaravan] = useState(false);

  if (!character) return null;

  const chapter = room.chapter ?? 1, best = chapterNumber(chapter);
  const did = camp?.did, heals = restHeals(character);
  const toRaise = slotsToRaise(character, chapter), toStake = slotsToStake(character);
  const state = (deed: CampDeed): ForkState => (did === deed ? 'taken' : did ? 'closed' : open === deed ? 'active' : 'open');
  const toggle = (deed: CampDeed) => {
    setOpen((now) => (now === deed ? null : deed));
    playSfx('ui_click');
  };
  const act = (deed: () => void, sound: Parameters<typeof playSfx>[0]) => {
    deed();
    setOpen(null);
    playSfx(sound);
  };
  const choosing = camp?.offer !== undefined;

  return (
    <OpenRoom
      room={room}
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      actions={
        !choosing && (
          <>
            {room.kind === 'camp' && (
              <Button icon="shop" onClick={() => setCaravan(true)}>
                {t('delve.camp.caravan')}
              </Button>
            )}
            <Button variant={did ? 'primary' : 'secondary'} onClick={onContinue}>
              {t('delve.camp.go')}
            </Button>
          </>
        )
      }
    >
      {choosing ? (
        <>
          <h2 className="section-title">{t('delve.camp.gamble.pick', { item: localizedItemName(camp.piece!) })}</h2>
          {camp.offer!.map((piece, i) => (
            <PieceButton key={i} piece={piece} whole onPick={() => act(() => takeStake(i), 'coin')} />
          ))}
        </>
      ) : (
        <>
          <h2 className="section-title">{t(did ? 'delve.camp.done' : 'delve.camp.intro')}</h2>
          {camp?.freeSmith && <p className="card-note">{t('delve.camp.smith.free')}</p>}
          <ForkCard
            icon="rest"
            title={t('delve.camp.rest.title')}
            text={heals > 0 ? t('delve.camp.rest.text', { n: heals }) : t('delve.camp.rest.full')}
            state={state('rest')}
            onPick={() => act(restAtCamp, 'heal_chime')}
            result={camp?.healed ? t('delve.camp.rest.taken', { n: camp.healed }) : t('delve.camp.rest.takenFull')}
          />
          <ForkCard
            icon="hone"
            title={t('delve.camp.smith.title')}
            text={t('delve.camp.smith.text', { n: best })}
            state={state('smith')}
            blocked={toRaise.length > 0 || did ? undefined : t('delve.camp.smith.none', { n: best })}
            onPick={() => toggle('smith')}
            result={camp?.piece ? t('delve.camp.smith.taken', { item: localizedItemName(camp.piece) }) : t('delve.camp.smith.takenPlain')}
          >
            {toRaise.map((slot) => (
              <PieceButton
                key={slot}
                piece={character.equipped[slot]!}
                note={t('delve.camp.smith.from', { from: numberOf(character.equipped[slot]), to: best })}
                onPick={() => act(() => visitSmith(slot), 'ui_click')}
              />
            ))}
          </ForkCard>
          <ForkCard
            icon="dice"
            title={t('delve.camp.gamble.title')}
            text={t('delve.camp.gamble.text')}
            state={state('gamble')}
            blocked={toStake.length > 0 || did ? undefined : t('delve.camp.gamble.none')}
            onPick={() => toggle('gamble')}
            result={camp?.taken && camp.piece ? t('delve.camp.gamble.taken', { old: localizedItemName(camp.piece), item: localizedItemName(camp.taken) }) : t('delve.camp.gamble.takenPlain')}
          >
            <div className="fork-pairs">
              {toStake.map((slot) => (
                <PieceButton key={slot} piece={character.equipped[slot]!} onPick={() => act(() => stakeAtCamp(slot), 'ui_click')} />
              ))}
            </div>
          </ForkCard>
        </>
      )}
      {caravan && (
        <Modal title={t('delve.camp.caravan')} icon="shop" size="lg" onClose={() => setCaravan(false)}>
          <span className="chip self-start">
            <Icon name="gold" />
            {character.goldInPocket}
          </span>
          <WareShelves room={room} />
        </Modal>
      )}
    </OpenRoom>
  );
}
