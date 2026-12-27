import type { RoomSpec } from '../../types/delve';
import { useGameStore } from '../../stores/gameStore';
import { getMonster } from '../../content/monsters';
import { SceneActor } from '../ui/Scene';
import { useT } from '../../i18n/useT';
import { ForkCard } from './ForkCard';
import { RoomStage } from './RoomStage';

/** The elite's fork, shown before the fight: beat it for everything it has, or pay in blood to walk off with half its purse. */
export function EliteRoom({ room }: { room: RoomSpec }) {
  const { t, tc, lr } = useT();
  const pickEliteChoice = useGameStore((s) => s.pickEliteChoice);
  const character = useGameStore((s) => s.character);
  // Keep both numbers in sync with delveStore's 'gold' branch in pickEliteChoice.
  const bounty = Math.round((room.goldReward ?? 0) * 0.5);
  const blow = character ? Math.max(1, Math.round(character.hp.max * 0.3)) : 0;
  const nearlyDead = character ? character.hp.current <= blow : false;
  const foes = (room.monsters ?? []).flatMap((m) => Array.from({ length: m.count }, () => m.defId)).slice(0, 3);

  return (
    <RoomStage
      room={room}
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      cast={foes.map((id, i) => (
        <SceneActor key={i} id={id} label={tc('monsters', id, 'name', getMonster(id).name)} x={280 - 22 * foes.length + i * 34} y={184 - (i % 2) * 8} />
      ))}
    >
      <h2 className="section-title">{t('delve.elite.title')}</h2>
      <ForkCard icon="combat" title={t('delve.elite.fightHead')} text={t('delve.elite.fightBody')} state="open" onPick={() => pickEliteChoice('fight')} />
      <ForkCard icon="gold" title={t('delve.elite.goldHead')} text={nearlyDead ? t('delve.elite.goldBodyLow', { gold: bounty }) : t('delve.elite.goldBody', { gold: bounty, hp: blow })} state="open" onPick={() => pickEliteChoice('gold')} />
    </RoomStage>
  );
}
