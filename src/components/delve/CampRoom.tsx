import { useEffect, useMemo, useState } from 'react';
import type { RoomSpec } from '../../types/delve';
import { Button } from '../ui/Button';
import { BlessingCard } from '../ui/BlessingCard';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { useGameStore } from '../../stores/gameStore';
import { useMetaStore } from '../../stores/metaStore';
import { getBlessing } from '../../content/blessings';
import { playSfx } from '../../engine/audio';
import { boonsForCampTier, type CampBoon, type CampBoonTier } from '../../content/campBoons';
import { RollScene } from '../ui/RollScene';
import { ForkCard, type ForkState } from './ForkCard';
import { RoomStage } from './RoomStage';
import { WareShelves } from './WareShelves';
import { roomScene } from './roomScene';
import { useT } from '../../i18n/useT';

interface CampRoomProps {
  room: RoomSpec;
  onPressSouth: () => void;
}

export function CampRoom({ room, onPressSouth }: CampRoomProps) {
  const { t, tc, lr } = useT();
  const character = useGameStore((s) => s.character);
  const delve = useGameStore((s) => s.delve);
  const pickCampChoice = useGameStore((s) => s.pickCampChoice);
  const pickCampBoon = useGameStore((s) => s.pickCampBoon);
  const resolveCampRisk = useGameStore((s) => s.resolveCampRisk);
  const showTaunt = useGameStore((s) => s.showTaunt);

  // Which camp of the run this is: camps reached so far, this one included.
  const campTier = useMemo<CampBoonTier | null>(() => {
    const count = delve?.rooms.slice(0, delve.currentRoomIdx + 1).filter((r) => r.kind === 'camp').length ?? 0;
    return count === 1 || count === 2 || count === 3 ? count : null;
  }, [delve]);
  const boonOptions = useMemo<CampBoon[]>(() => (character && campTier !== null ? boonsForCampTier(campTier, character) : []), [character, campTier]);

  const [expanded, setExpanded] = useState<'attune' | 'risk' | null>(null);
  const [caravan, setCaravan] = useState(false);
  const [rollingRisk, setRollingRisk] = useState<{ roll: number; win: boolean } | null>(null);
  // On the delve, not here, so opening the pack and coming back can't throw twice.
  const risk = delve?.campRisk ?? null;

  // Inara whispers when the road opens up, once per soul.
  useEffect(() => {
    if (useMetaStore.getState().seenDialogueBeats.includes('imoen-camp-whisper')) return;
    const id = setTimeout(() => {
      showTaunt('imoen', 'rest');
      useMetaStore.getState().markDialogueBeatSeen('imoen-camp-whisper');
    }, 500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!character) return null;

  const restTaken = delve?.campChoice === 'rest';
  const boonId = delve?.campBoons?.find((e) => e.tier === campTier)?.boonId;
  const takenBoon = boonOptions.find((b) => b.id === boonId) ?? null;
  const committed = restTaken || takenBoon !== null || risk !== null;
  const riskTier = campTier ?? 1;
  const state = (taken: boolean, branch?: 'attune' | 'risk'): ForkState =>
    taken ? 'taken' : committed ? 'closed' : branch && expanded === branch ? 'active' : 'open';

  function toggle(branch: 'attune' | 'risk') {
    setExpanded((cur) => (cur === branch ? null : branch));
    playSfx('ui_click');
  }

  function throwBones() {
    if (committed) return;
    const result = resolveCampRisk(riskTier);
    setExpanded(null);
    // The dice overlay plays the throw and its outcome in step with the tumble.
    if (result) setRollingRisk({ roll: result.roll, win: result.outcome === 'win' });
  }

  const riskResult =
    risk &&
    (risk.outcome === 'loss'
      ? t('delve.camp.risk.loss', { roll: risk.roll, damage: risk.damage })
      : risk.blessingId
        ? t('delve.camp.risk.winBlessing', {
            roll: risk.roll,
            gold: risk.gold,
            name: tc('blessings', risk.blessingId, 'name', getBlessing(risk.blessingId).name),
          })
        : t('delve.camp.risk.win', { roll: risk.roll, gold: risk.gold }));

  return (
    <RoomStage
      room={room}
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      sceneLabel={t(`delve.campScene.${roomScene(room).slice(5)}`)}
      actions={
        <>
          <Button icon="shop" onClick={() => setCaravan(true)}>
            {t('delve.camp.caravan')}
          </Button>
          <Button variant={committed ? 'primary' : 'secondary'} onClick={onPressSouth}>
            {t('delve.camp.pressSouth')}
          </Button>
        </>
      }
    >
      <h2 className="section-title">{t('delve.camp.forkIntro')}</h2>
      <ForkCard
        icon="camp"
        title={t('delve.camp.rest.title')}
        text={t('delve.camp.rest.text')}
        state={state(restTaken)}
        onPick={() => {
          pickCampChoice('rest');
          setExpanded(null);
          playSfx('heal_chime');
        }}
        result={t('delve.camp.rest.taken')}
      />
      {(boonOptions.length > 0 || takenBoon) && (
        <ForkCard
          icon="spells-arcane"
          title={t('delve.camp.attune.title')}
          text={t('delve.camp.attune.text')}
          state={state(takenBoon !== null, 'attune')}
          onPick={() => toggle('attune')}
          result={takenBoon && `${tc('campBoons', takenBoon.id, 'name', takenBoon.name)}: ${tc('campBoons', takenBoon.id, 'description', takenBoon.description)}`}
        >
          {boonOptions.map((b) => (
            <button
              type="button"
              key={b.id}
              className="card"
              onClick={() => {
                if (campTier === null) return;
                pickCampBoon(campTier, b.id);
                setExpanded(null);
                playSfx('shrine_chime');
              }}
            >
              <span className="flex flex-col gap-1">
                <span className="card-title">{tc('campBoons', b.id, 'name', b.name)}</span>
                <span className="card-text">{tc('campBoons', b.id, 'description', b.description)}</span>
                <span className="card-note font-narrative italic">{tc('campBoons', b.id, 'flavor', b.flavor)}</span>
              </span>
            </button>
          ))}
        </ForkCard>
      )}
      <ForkCard
        icon="dice"
        title={t('delve.camp.risk.title')}
        text={t('delve.camp.risk.text')}
        state={state(risk !== null && !rollingRisk, 'risk')}
        onPick={() => toggle('risk')}
        result={riskResult}
        bad={risk?.outcome === 'loss'}
      >
        <p className="card-text flex items-center gap-2">
          <Icon name="blessing" />
          {t('delve.camp.risk.high', { gold: 15 * riskTier, altGold: 50 * riskTier })}
        </p>
        <p className="card-text flex items-center gap-2">
          <Icon name="death" />
          {t('delve.camp.risk.low', { damage: Math.max(1, Math.floor(character.hp.max * 0.25)) })}
        </p>
        <Button variant="primary" icon="dice" className="self-start" onClick={throwBones}>
          {t('delve.camp.risk.throwButton')}
        </Button>
      </ForkCard>
      {risk?.blessingId && !rollingRisk && <BlessingCard blessingId={risk.blessingId} />}

      {caravan && (
        <Modal title={t('delve.camp.caravan')} icon="shop" size="lg" onClose={() => setCaravan(false)}>
          <span className="chip self-start">
            <Icon name="gold" />
            {character.goldInPocket}
          </span>
          <WareShelves room={room} />
        </Modal>
      )}
      {rollingRisk && (
        <RollScene
          title={t('delve.camp.risk.title')}
          natural={rollingRisk.roll}
          good={rollingRisk.win}
          glow={rollingRisk.win}
          sum={<b>{rollingRisk.roll}</b>}
          verdict={t(rollingRisk.win ? 'delve.camp.risk.diceWin' : 'delve.camp.risk.diceLoss')}
          onDone={() => setRollingRisk(null)}
        />
      )}
    </RoomStage>
  );
}
