import { useEffect } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { SceneActor } from '../ui/Scene';
import { OpenStage } from '../ui/OpenStage';
import { getItem } from '../../content/items';
import { getClass } from '../../content/classes';
import { isRelic } from '../../content/relics';
import { hasPendingLevelUp } from '../../engine/character/leveling';
import { currentRoom, earned, survivorPay } from '../../engine/delve';
import { getBond, survivorBond } from '../../content/bonds';
import { beggingLine, bondName } from '../../i18n/bonds';
import type { DelveState, RoomSpec, SurvivorChoice } from '../../types/delve';
import { ForkCard } from '../delve/ForkCard';
import { playSfx } from '../../engine/audio';
import { RunBar } from '../delve/RunBar';
import { roomScene, sceneSpot } from '../delve/roomScene';
import { roomTitle } from '../delve/roomTitle';
import { ItemIcon } from '../inventory/ItemIcon';
import { Rules } from '../loot/ItemWords';
import { useChest } from '../loot/useChest';
import { useItemWords } from '../loot/useItemWords';
import { useT } from '../../i18n/useT';

export function SpoilsScreen() {
  const { t, tc } = useT();
  const loot = useGameStore((s) => s.lastLoot);
  const character = useGameStore((s) => s.character);
  const delve = useGameStore((s) => s.delve);
  const acceptSpoils = useGameStore((s) => s.acceptSpoils);
  useEffect(() => {
    if (loot && (loot.potions.length > 0 || loot.relic)) playSfx('loot');
  }, [loot]);
  const room = delve ? currentRoom(delve) : null;
  const chest = useChest(room);
  if (!loot || !character) return null;
  if (chest.opened) return chest.opened;

  const scene = roomScene(room ?? undefined);
  const spot = sceneSpot(scene);
  const survivor = delve?.survivor?.roomId === room?.id ? delve?.survivor : undefined;
  const undecided = survivor !== undefined && !survivor.choice;
  const levelUp = hasPendingLevelUp(character);
  const { relic, potions } = loot;
  const kept = delve?.chest?.roomId === room?.id && typeof delve?.chest?.taken === 'number' ? delve.chest.items[delve.chest.taken] : undefined;
  const found = potions.length > 0 || relic || kept;

  return (
    <OpenStage
      scene={scene}
      look={spot.x}
      flip={spot.flip}
      cast={
        <>
          {undecided && <SceneActor id={survivor.defId} label={bondName(survivorBond(survivor.defId))} x={spot.x + (spot.flip ? -150 : 150)} y={spot.y} flip={spot.flip} pose="hurt" still down />}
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
            {kept && <FoundCard id={kept.itemId} note={t('gear.wornNow')} />}
            {relic && <FoundCard id={relic.id} note={t(relic.worn ? 'gear.relicWorn' : 'gear.relicKept')} />}
            {potions.map((id, i) => (
              <FoundCard key={i} id={id} note={t('gear.potionKept')} />
            ))}
          </>
        )
      }
      actions={
        !undecided &&
        (chest.button ?? (
          <Button variant="primary" size="lg" onClick={acceptSpoils}>
            {t(levelUp ? 'screens.spoils.acceptLevelUp' : (room?.next?.length ?? 0) > 1 ? 'screens.spoils.toMap' : 'ui.common.continue')}
          </Button>
        ))
      }
    >
      <div className="spoils">
        {loot.gold > 0 && <Gain icon="gold" amount={loot.gold} name={t('screens.spoils.gold')} />}
        {loot.xp > 0 && <Gain icon="xp" amount={loot.xp} name={t('screens.spoils.xp')} />}
        {loot.renown > 0 && <Gain icon="renown" amount={loot.renown} name={t('screens.spoils.renown')} />}
      </div>
      {survivor && room && <Survivor survivor={survivor} room={room} />}
      {loot.gold + loot.xp + loot.renown === 0 && !found && !chest.waits && <p className="card-note">{t('screens.spoils.noReward')}</p>}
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

/** Something that is already the hero's: a potion, a relic, or what came out of the chest. */
function FoundCard({ id, note }: { id: string; note: string }) {
  const { tc } = useT();
  const { nameOf } = useItemWords();
  const character = useGameStore((s) => s.character);
  const item = isRelic(id) ? null : getItem(id);
  return (
    <div className="card animate-pop-in">
      <ItemIcon id={id} size={80} />
      <div className="ware-words">
        <div className="card-title">{nameOf(id)}</div>
        <span className="item-gone">{note}</span>
        {item?.kind === 'consumable' ? <span>{tc('items', id, 'description', item.description ?? '')}</span> : <Rules id={id} character={character ?? undefined} />}
      </div>
    </div>
  );
}
