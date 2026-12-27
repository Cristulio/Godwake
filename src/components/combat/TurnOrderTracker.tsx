import type { CombatState } from '../../types/combat';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { MonsterPortrait } from './MonsterPortrait';
import { PlayerPortrait } from './PlayerPortrait';

interface TurnOrderTrackerProps {
  state: CombatState;
  character: Character;
}

/** Faces in the order they act; the one acting now stands forward. */
export function TurnOrderTracker({ state, character }: TurnOrderTrackerProps) {
  const { t } = useT();
  return (
    <ol className="turn-order" aria-label={t('combat.order.label')}>
      {state.turnOrder.map((id, idx) => {
        const c = state.combatants.find((x) => x.id === id);
        if (!c) return null;
        const isPlayer = c.kind === 'player';
        const hp = isPlayer ? character.hp : c.instance.hp;
        if (hp.current <= 0) return null;
        const active = idx === state.currentTurnIndex;
        return (
          <li
            key={id}
            title={isPlayer ? character.name : c.instance.displayName}
            aria-current={active ? 'step' : undefined}
            className={`turn-face ${active ? 'turn-face-active' : ''} ${isPlayer ? 'turn-face-hero' : ''}`}
          >
            {isPlayer ? (
              <PlayerPortrait classId={character.classId} face className="w-full h-full" />
            ) : (
              <MonsterPortrait defId={c.instance.defId} face className="w-full h-full" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
