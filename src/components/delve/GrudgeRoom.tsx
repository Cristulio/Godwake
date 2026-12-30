import type { RoomSpec } from '../../types/delve';
import { grudgeIn, roomFoes } from '../../engine/delve';
import { useGameStore } from '../../stores/gameStore';
import { bondName, foeLine } from '../../i18n/bonds';
import { useT } from '../../i18n/useT';
import { ForkCard } from './ForkCard';
import { Prizes } from './Prizes';
import { OpenRoom } from './OpenRoom';

/** Somebody the hero crossed has been waiting here: fight them on top of the room's own enemies, or pay up. */
export function GrudgeRoom({ room }: { room: RoomSpec }) {
  const { t } = useT();
  const delve = useGameStore((s) => s.delve);
  const gold = useGameStore((s) => s.character?.goldInPocket ?? 0);
  const answerGrudge = useGameStore((s) => s.answerGrudge);
  const grudge = delve && grudgeIn(delve, room);
  if (!grudge) return null;
  const { bond, debt } = grudge;
  const foes = roomFoes(delve, room).reduce((n, m) => n + m.count, 0);

  return (
    <OpenRoom
      room={room}
      title={bondName(bond.id)}
      caption={foeLine(bond.id)}
      figure={{ id: bond.foe!.monster, facesLeft: true }}
    >
      <h2 className="section-title">{t('delve.grudge.title')}</h2>
      <ForkCard icon="combat" title={t('delve.grudge.fightHead')} text={<><span>{t('ui.map.foes', { count: foes })}</span><Prizes room={room} /></>} state="open" onPick={() => answerGrudge('fight')} />
      <ForkCard
        icon="gold"
        title={t('delve.grudge.payHead', { gold: debt })}
        text={t('delve.grudge.payBody', { count: foes - 1 })}
        state="open"
        blocked={gold < debt ? t('delve.outcome.needGold', { cost: debt, have: gold }) : undefined}
        onPick={() => answerGrudge('pay')}
      />
    </OpenRoom>
  );
}
