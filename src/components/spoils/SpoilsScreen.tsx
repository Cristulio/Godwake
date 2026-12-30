import { useEffect, type ReactNode } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { SceneActor } from '../ui/Scene';
import { OpenStage } from '../ui/OpenStage';
import { getItem } from '../../content/items';
import { getClass } from '../../content/classes';
import { getLegendary } from '../../content/legendaries';
import { getSetPiece, setForPiece } from '../../content/sets';
import { hasPendingLevelUp } from '../../engine/character/leveling';
import { canEquip, equippedRefsForItemSlot, slotForItem } from '../../engine/character/equip';
import { currentRoom, earned, survivorPay } from '../../engine/delve';
import { getBond, survivorBond } from '../../content/bonds';
import { beggingLine, bondName } from '../../i18n/bonds';
import type { DelveState, RoomSpec, SurvivorChoice } from '../../types/delve';
import { ForkCard } from '../delve/ForkCard';
import { playSfx } from '../../engine/audio';
import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { RunBar } from '../delve/RunBar';
import { roomScene, sceneSpot } from '../delve/roomScene';
import { roomTitle } from '../delve/roomTitle';
import { ItemIcon } from '../inventory/ItemIcon';
import { ItemLines } from '../inventory/ItemLines';
import { GEAR_RARITY_COLOR, refRarity } from '../inventory/rarity';
import { baseStatLine, gearRarityLabel, localizedItemName } from '../inventory/itemDisplay';
import { useT } from '../../i18n/useT';

export function SpoilsScreen() {
  const { t, tc } = useT();
  const loot = useGameStore((s) => s.lastLoot);
  const character = useGameStore((s) => s.character);
  const delve = useGameStore((s) => s.delve);
  const acceptSpoils = useGameStore((s) => s.acceptSpoils);
  const goToInventory = useGameStore((s) => s.goToInventory);
  useEffect(() => {
    if (loot && (loot.items.length > 0 || loot.bankedLegendaryId || loot.foundSetPieceId)) playSfx('loot');
  }, [loot]);
  if (!loot || !character) return null;

  const room = delve ? currentRoom(delve) : null;
  const scene = roomScene(room ?? undefined);
  const spot = sceneSpot(scene);
  const survivor = delve?.survivor?.roomId === room?.id ? delve?.survivor : undefined;
  const undecided = survivor !== undefined && !survivor.choice;
  const levelUp = hasPendingLevelUp(character);
  const relic = loot.bankedLegendaryId ? getLegendary(loot.bankedLegendaryId) : undefined;
  const piece = loot.foundSetPieceId ? getSetPiece(loot.foundSetPieceId) : undefined;
  const set = piece && setForPiece(piece.id);
  const setName = set && tc('setGear', set.id, 'name', set.name);
  const found = loot.items.length > 0 || relic || piece;

  return (
    <OpenStage
      scene={scene}
      look={spot.x}
      flip={spot.flip}
      cast={
        <>
          {undecided && <SceneActor id={survivor.defId} label={bondName(survivorBond(survivor.defId))} x={spot.x + (spot.flip ? -58 : 58)} y={spot.y} flip={spot.flip} pose="hurt" still down />}
          <SceneActor id={`hero-${character.classId}`} label={tc('classes', character.classId, 'name', getClass(character.classId).name)} x={spot.x} y={spot.y} flip={spot.flip} />
        </>
      }
      title={t('screens.spoils.victory')}
      kicker={room ? roomTitle(room) : undefined}
      bar={<RunBar />}
      aside={
        found && (
          <>
            <h2 className="section-title">{t('screens.spoils.found')}</h2>
            {loot.items.map((ref, i) => (
              <LootCard key={i} itemRef={ref} character={character} />
            ))}
            {relic && (
              <FoundCard icon={<Icon name="relics" size={48} />} color="var(--color-accent-gold)" name={tc('legendaries', relic.id, 'name', relic.name)} note={t('screens.spoils.legendaryBanked')}>
                {tc('legendaries', relic.id, 'effect', relic.effect)}
              </FoundCard>
            )}
            {piece && (
              <FoundCard icon={<ItemIcon item={getItem(piece.id)} gearRarity="set" />} color={GEAR_RARITY_COLOR.set} name={tc('setGear', piece.id, 'name', piece.name)} note={setName && t('screens.spoils.setUnlocked', { set: setName })}>
                {tc('setGear', piece.id, 'effect', piece.effectLine)}
              </FoundCard>
            )}
          </>
        )
      }
      actions={
        !undecided && (
          <>
            {/* A level that's owed comes first, so the pack isn't offered as a way around it. */}
            {found && !levelUp && (
              <Button
                icon="pack"
                onClick={() => {
                  acceptSpoils();
                  goToInventory();
                }}
              >
                {t('screens.spoils.openPack')}
              </Button>
            )}
            <Button variant="primary" size="lg" onClick={acceptSpoils}>
              {t(levelUp ? 'screens.spoils.acceptLevelUp' : (room?.next?.length ?? 0) > 1 ? 'screens.spoils.toMap' : 'ui.common.continue')}
            </Button>
          </>
        )
      }
    >
      <div className="spoils">
        {loot.gold > 0 && <Gain icon="gold" amount={loot.gold} name={t('screens.spoils.gold')} />}
        {loot.xp > 0 && <Gain icon="xp" amount={loot.xp} name={t('screens.spoils.xp')} />}
        {loot.renown > 0 && <Gain icon="renown" amount={loot.renown} name={t('screens.spoils.renown')} />}
      </div>
      {survivor && room && <Survivor survivor={survivor} room={room} />}
      {loot.gold + loot.xp + loot.renown === 0 && !found && <p className="card-note">{t('screens.spoils.noReward')}</p>}
      {levelUp && (
        <p className="section-title flex items-center gap-2">
          <Icon name="level" size={48} />
          {t('screens.spoils.levelUp', { n: character.level + 1 })}
        </p>
      )}
    </OpenStage>
  );
}

/** Somebody is still breathing. What the hero does about it follows them down. */
function Survivor({ survivor, room }: { survivor: NonNullable<DelveState['survivor']>; room: RoomSpec }) {
  const { t } = useT();
  const answer = useGameStore((s) => s.answerSurvivor);
  const character = useGameStore((s) => s.character);
  const ascension = useGameStore((s) => s.delve?.ascensionLevel ?? 0);
  const { defId, choice } = survivor;
  const pay = survivorPay(room);
  const gain = earned(character, ascension, pay.gold, pay.xp);
  const options: { id: SurvivorChoice; icon: string; text: string; bad?: boolean }[] = [
    { id: 'spare', icon: 'favour', text: t('screens.spoils.survivor.spareText', { does: t(`delve.bonds.does.${getBond(survivorBond(defId)).friend!.does}`) }) },
    { id: 'rob', icon: 'grudge', text: t('screens.spoils.survivor.robText', { gold: gain.gold }), bad: true },
    { id: 'finish', icon: 'xp', text: t('screens.spoils.survivor.finishText', { xp: gain.xp }) },
  ];
  return (
    <section className="flex flex-col gap-2 animate-pop-in">
      <h2 className="section-title">{t('screens.spoils.survivor.title', { name: bondName(survivorBond(defId)) })}</h2>
      {!choice && <p className="open-told">{beggingLine(defId, room.id)}</p>}
      {options
        .filter(({ id }) => !choice || id === choice)
        .map(({ id, icon, text, bad }) => (
          <ForkCard
            key={id}
            icon={icon}
            title={t(`screens.spoils.survivor.${id}`)}
            text={text}
            state={choice ? 'taken' : 'open'}
            result={t(`screens.spoils.survivor.${id}Done`)}
            bad={bad}
            onPick={() => {
              playSfx(id === 'rob' ? 'coin' : id === 'spare' ? 'shrine_chime' : 'hit_blade');
              answer(id);
            }}
          />
        ))}
    </section>
  );
}

function Gain({ icon, amount, name }: { icon: string; amount: number; name: string }) {
  return (
    <span className="gain animate-pop-in">
      <Icon name={icon} size={48} />
      <b>+{amount}</b>
      <small>{name}</small>
    </span>
  );
}

function FoundCard({ icon, color, name, note, children }: { icon: ReactNode; color: string; name: string; note?: string; children: ReactNode }) {
  return (
    <div className="card animate-pop-in" style={{ borderColor: color }}>
      {icon}
      <div>
        <div className="card-title" style={{ color }}>{name}</div>
        <p className="card-text">{children}</p>
        {note && <p className="card-note">{note}</p>}
      </div>
    </div>
  );
}

/** A dropped piece, already in the pack, that can go straight on. */
function LootCard({ itemRef, character }: { itemRef: ItemRef; character: Character }) {
  const { t } = useT();
  const equip = useGameStore((s) => s.equipFromInventory);
  const item = getItem(itemRef.itemId);
  const rarity = refRarity(itemRef);
  const color = GEAR_RARITY_COLOR[rarity];
  const idx = character.inventory.indexOf(itemRef);
  const worn = equippedRefsForItemSlot(character, itemRef.itemId);
  const isWorn = worn.includes(itemRef);
  const canWear = idx >= 0 && slotForItem(itemRef.itemId) !== null && canEquip(character, itemRef.itemId);
  return (
    <div className="card animate-pop-in" style={{ borderColor: color }}>
      <ItemIcon item={item} gearRarity={rarity} />
      <div className="min-w-0 flex-1">
        <div className="card-title" style={{ color }}>{localizedItemName(itemRef)}</div>
        <div className="card-note">
          {gearRarityLabel(rarity)} · {baseStatLine(item)}
        </div>
        <ItemLines itemRef={itemRef} character={character} />
        {!isWorn && canWear && worn.length > 0 && (
          <div className="worn-now">
            {worn.map((ref, i) => (
              <div key={i}>
                <p className="card-note">{t('screens.spoils.wearing', { name: localizedItemName(ref) })}</p>
                {getItem(ref.itemId).kind !== 'accessory' && <p className="card-note">{baseStatLine(getItem(ref.itemId))}</p>}
                <ItemLines itemRef={ref} character={character} />
              </div>
            ))}
          </div>
        )}
      </div>
      {canWear && (
        <Button size="sm" variant={isWorn ? 'secondary' : 'primary'} disabled={isWorn} onClick={() => equip(idx)}>
          {t(isWorn ? 'screens.inventory.worn' : 'screens.inventory.wear')}
        </Button>
      )}
    </div>
  );
}
