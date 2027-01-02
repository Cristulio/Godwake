import type { RoomSpec } from '../../types/delve';
import { useGameStore } from '../../stores/gameStore';
import { getMonster } from '../../content/monsters';
import { earned, eliteToll } from '../../engine/delve';
import { FLOOR_Y } from '../../assets/scenes';
import { SceneActor } from '../ui/Scene';
import { useT } from '../../i18n/useT';
import { ForkCard } from './ForkCard';
import { Prizes } from './Prizes';
import { OpenRoom } from './OpenRoom';

/** The elite's fork, shown before the fight: beat it for everything it has, or pay in blood to walk off with half its purse. */
export function EliteRoom({ room }: { room: RoomSpec }) {
  const { t, tc, lr } = useT();
  const pickEliteChoice = useGameStore((s) => s.pickEliteChoice);
  const character = useGameStore((s) => s.character);
  const ascension = useGameStore((s) => s.delve?.ascensionLevel ?? 0);
  if (!character) return null;
  const toll = eliteToll(character, room);
  const bounty = earned(character, ascension, toll.gold, 0).gold;
  const count = (room.monsters ?? []).reduce((n, m) => n + m.count, 0);
  const foes = (room.monsters ?? []).flatMap((m) => Array.from({ length: m.count }, () => m.defId)).slice(0, 3);

  return (
    <OpenRoom
      room={room}
      title={lr(room.chapter, room.title)}
      caption={lr(room.chapter, room.flavorText)}
      cast={foes.map((id, i) => (
        <SceneActor key={i} id={id} label={tc('monsters', id, 'name', getMonster(id).name)} x={640 + i * 86} y={FLOOR_Y - (i % 2) * 16} />
      ))}
    >
      <h2 className="section-title">{t('delve.elite.title')}</h2>
      <ForkCard icon="combat" title={t('delve.elite.fightHead')} text={<><span>{t('ui.map.foes', { count })}</span><Prizes room={room} /></>} state="open" onPick={() => pickEliteChoice('fight')} />
      <ForkCard icon="gold" title={t('delve.elite.goldHead')} text={toll.spared ? t('delve.elite.goldBodyLow', { gold: bounty }) : t('delve.elite.goldBody', { gold: bounty, hp: toll.blow })} state="open" onPick={() => pickEliteChoice('gold')} />
    </OpenRoom>
  );
}
