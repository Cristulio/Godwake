import { useEffect, useState } from 'react';
import type { RoomSpec } from '../../types/delve';
import { playSfx } from '../../engine/audio';
import { raise, replacedBy, withGear, type EquipSlot } from '../../engine/character/equip';
import { restHeals, slotsToStake, stakeOffer, type CampDeed } from '../../engine/delve/camp';
import { raisable } from '../../engine/items';
import { goldBack, takeItem } from '../../engine/items/price';
import { freeUpgradesAtCamp } from '../../engine/items/roadRelics';
import { useGameStore } from '../../stores/gameStore';
import { offerSeed } from '../../stores/delveStore';
import { useT } from '../../i18n/useT';
import { Changes, Rules } from '../loot/ItemWords';
import { changesBetween, factsOf } from '../loot/outlook';
import { loadLoot } from '../loot/lootPicture';
import { PieceCard } from '../loot/PieceCard';
import { useItemWords } from '../loot/useItemWords';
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

/** Any fire on the way. There is time for one thing: rest, the smith, or a game for something the hero has on. */
export function CampRoom({ room, onContinue }: CampRoomProps) {
  const { t, lr } = useT();
  const { nameOf } = useItemWords();
  const character = useGameStore((s) => s.character);
  const delve = useGameStore((s) => s.delve);
  const restAtCamp = useGameStore((s) => s.restAtCamp);
  const visitSmith = useGameStore((s) => s.visitSmith);
  const stakeAtCamp = useGameStore((s) => s.stakeAtCamp);
  const takeStake = useGameStore((s) => s.takeStake);
  const [open, setOpen] = useState<CampDeed | null>(null);
  const [caravan, setCaravan] = useState(false);

  const seed = delve && offerSeed(delve, room.id);
  useEffect(() => {
    if (character && seed) loadLoot(slotsToStake(character, seed).flatMap((slot) => stakeOffer(character, slot, seed)).map((piece) => piece.itemId));
  }, [character, seed]);

  if (!character || !delve || !seed) return null;

  const camp = delve.camp?.roomId === room.id ? delve.camp : undefined;
  const chapter = room.chapter ?? 1, did = camp?.did, heals = restHeals(character);
  /** The Hammer's visit takes no time, so it is still there after the one thing. */
  const smithWaits = did !== undefined && freeUpgradesAtCamp(character) > 0 && !camp?.freeSmith;
  const state = (deed: CampDeed): ForkState => {
    const may = !did || (deed === 'smith' && smithWaits);
    if (did === deed && !may) return 'taken';
    if (may) return open === deed ? 'active' : 'open';
    return deed === 'smith' && camp?.freeSmith ? 'taken' : 'closed';
  };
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
  const pieces = (slots: EquipSlot[]) => slots.map((slot) => ({ slot, piece: character.equipped[slot]! }));

  const raises = did && !smithWaits ? [] : pieces(raisable(character, chapter)), stakes = did ? [] : pieces(slotsToStake(character, seed));
  /** What the new piece changes, next to the one that was staked. */
  const before = choosing ? withGear(character, { [camp.slot!]: camp.piece }) : character;
  const now = factsOf(before);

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
          <h2 className="section-title">{t('delve.camp.gamble.pick', { item: nameOf(camp.piece!.itemId) })}</h2>
          {camp.offer!.map((piece, i) => {
            const gone = replacedBy(character, piece.itemId);
            return (
              <PieceCard key={piece.itemId} piece={piece} onPick={() => act(() => takeStake(i), 'loot')}>
                <Changes changes={changesBetween(now, factsOf(takeItem(character, piece)))} />
                <Rules id={piece.itemId} character={character} />
                {gone.length > 0 && <span className="item-gone">{t('gear.lose', { name: nameOf(gone[0].itemId), gold: goldBack(character, piece.itemId) })}</span>}
              </PieceCard>
            );
          })}
        </>
      ) : (
        <>
          <h2 className="section-title">{t(did ? 'delve.camp.done' : 'delve.camp.intro')}</h2>
          {camp?.freeSmith && !did && <p className="card-note">{t('delve.camp.smith.free')}</p>}
          {smithWaits && raises.length > 0 && <p className="card-note">{t('delve.camp.smith.waits')}</p>}
          <ForkCard
            icon="rest"
            title={t('delve.camp.rest.title')}
            text={heals > 0 ? t('delve.camp.rest.text', { n: heals }) : t(character.hp.current < character.hp.max ? 'delve.camp.rest.limit' : 'delve.camp.rest.full')}
            state={state('rest')}
            onPick={() => act(restAtCamp, 'heal_chime')}
            result={camp?.healed ? t('delve.camp.rest.taken', { n: camp.healed }) : t('delve.camp.rest.takenFull')}
          />
          <ForkCard
            icon="hone"
            title={t('delve.camp.smith.title')}
            text={t('delve.camp.smith.text', { n: chapter })}
            state={state('smith')}
            blocked={raises.length > 0 || (did && !smithWaits) ? undefined : t('delve.camp.smith.none')}
            onPick={() => toggle('smith')}
            result={camp?.raised && t('delve.camp.smith.taken', { item: nameOf(camp.raised.itemId) })}
          >
            {open === 'smith' && raises.map(({ slot, piece }) => (
              <PieceCard key={slot} piece={piece} size={56} onPick={() => act(() => visitSmith(slot), 'armor_clang')}>
                <Changes changes={changesBetween(now, factsOf(raise(character, slot, chapter)))} />
              </PieceCard>
            ))}
          </ForkCard>
          <ForkCard
            icon="dice"
            title={t('delve.camp.gamble.title')}
            text={t('delve.camp.gamble.text')}
            state={state('gamble')}
            blocked={stakes.length > 0 || did ? undefined : t('delve.camp.gamble.none')}
            onPick={() => toggle('gamble')}
            result={camp?.taken && camp.piece && t('delve.camp.gamble.taken', { old: nameOf(camp.piece.itemId), item: nameOf(camp.taken.itemId) })}
          >
            <div className="fork-pairs">
              {stakes.map(({ slot, piece }) => <PieceCard key={slot} piece={piece} size={56} onPick={() => act(() => stakeAtCamp(slot), 'ui_click')} />)}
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
