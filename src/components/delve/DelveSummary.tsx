import type { DelveState } from '../../types/delve';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { SceneActor } from '../ui/Scene';
import { OpenStage } from '../ui/OpenStage';
import { computeDelveRenown, useGameStore } from '../../stores/gameStore';
import { baneQuirkCount, SOUL_MARK_PER_BANE } from '../../engine/character/quirks';
import { currentRoom, getAscensionLevel, MAX_ASCENSION } from '../../engine/delve';
import { getClass } from '../../content/classes';
import { roomScene, sceneSpot } from './roomScene';
import { useT } from '../../i18n/useT';

interface DelveSummaryProps {
  delve: DelveState;
  outcome: 'completed' | 'failed';
  onReturn: () => void;
}

/** The end of a run: the road walked to its end, or a death whose details were lost to a reload. */
export function DelveSummary({ delve, outcome, onReturn }: DelveSummaryProps) {
  const { t, tc } = useT();
  const character = useGameStore((s) => s.character);
  const ascensionUnlocked = useGameStore((s) => s.ascensionUnlocked);
  const won = outcome === 'completed';
  const ascension = delve.ascensionLevel ?? 0;
  const banes = character ? baneQuirkCount(character) : 0;
  // A settled run carries its exact payout: working it out again would use the
  // reborn hero's quirks instead of the ones that earned it.
  const renown = delve.renownSettledBreakdown ?? (character ? computeDelveRenown(delve, character) : null);
  // ascensionUnlocked only moves on when the run is banked, after this screen.
  const opensAscension = won && ascension >= ascensionUnlocked && ascensionUnlocked < MAX_ASCENSION;
  const scene = won ? roomScene(currentRoom(delve) ?? undefined) : 'fallen';
  const spot = sceneSpot(scene);

  return (
    <OpenStage
      scene={scene}
      look={spot.x}
      flip={spot.flip}
      cast={won && character && <SceneActor id={`hero-${character.classId}`} label={tc('classes', character.classId, 'name', getClass(character.classId).name)} x={spot.x} y={spot.y} flip={spot.flip} />}
      title={t(won ? 'ui.summary.wonTitle' : 'ui.death.unseen')}
      actions={
        <Button variant="primary" size="lg" onClick={onReturn}>
          {t(won ? 'ui.common.continue' : 'ui.death.wake')}
        </Button>
      }
    >
      <div className="spoils">
        <span className="gain">
          <Icon name="renown" size={48} />
          <b>+{renown?.total ?? 0}</b>
          <small>{t('ui.summary.renown')}</small>
        </span>
      </div>
      <ul className="stat-lines">
        <li>
          <Icon name="descend" />
          {t('ui.summary.rooms', { n: delve.roomsCleared })}
        </li>
        {renown && (
          <li>
            <Icon name="combat" />
            {t('ui.summary.mobs', { n: renown.mobsKilled })}
          </li>
        )}
        {renown && (
          <li>
            <Icon name="boss" />
            {t('ui.summary.bosses', { n: renown.bossesKilled })}
          </li>
        )}
        {won && (
          <li>
            <Icon name="gold" />
            {t('ui.summary.gold', { n: delve.goldEarned })}
          </li>
        )}
        {banes > 0 && (
          <li>
            <Icon name="quirk" />
            {t('ui.summary.banes', { pct: Math.round(SOUL_MARK_PER_BANE * banes * 100) })}
          </li>
        )}
        {ascension > 0 && (
          <li>
            <Icon name="boss" />
            {t('ui.summary.ascension', { n: ascension, pct: Math.round((getAscensionLevel(ascension).renownMult - 1) * 100) })}
          </li>
        )}
      </ul>
      {opensAscension && <p className="card card-gold card-text">{t('ui.summary.opens', { n: ascensionUnlocked + 1 })}</p>}
    </OpenStage>
  );
}
