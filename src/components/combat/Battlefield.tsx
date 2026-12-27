import type { Character } from '../../types/character';
import type { CombatState, MonsterCombatant, MonsterInstance } from '../../types/combat';
import { getMonster } from '../../content/monsters';
import { t, getLocalizedMonsterPhaseName } from '../../i18n';
import { chapterScene } from '../../assets/scenes';
import { Scene } from '../ui/Scene';
import { BattlefieldSprite } from './BattlefieldSprite';
import { FIELD_HEIGHT, GROUND_Y, heroX, layoutMonsterSprites } from './battlefieldLayout';
import { PixelFilter } from './PixelFilter';
import { SpellEffectLayer } from './SpellEffect';

/**
 * boss-framework: the active condition-gate ward label for a monster, or
 * undefined when it isn't currently warded. The gate holds while its linked add
 * lives — a read only the whole-field view here can make, so it's resolved here
 * and passed down to the (instance-only) sprite.
 */
function gateWardLabel(state: CombatState, instance: MonsterInstance): string | undefined {
  const gate = getMonster(instance.defId).gate;
  if (!gate) return undefined;
  const addAlive = state.combatants.some(
    (c) =>
      c.kind === 'monster' &&
      c.instance.hp.current > 0 &&
      c.instance.defId === gate.whileAddAlive,
  );
  return addAlive ? gate.wardLabel : undefined;
}

/** boss-framework: the active phase name once a monster has shifted, else undefined. */
function phaseLabel(instance: MonsterInstance): string | undefined {
  const entered = instance.phasesEntered;
  if (!entered?.length) return undefined;
  const idx = entered[entered.length - 1];
  const last = getMonster(instance.defId).phases?.[idx];
  if (last?.name) return getLocalizedMonsterPhaseName(instance.defId, idx, last.name);
  return instance.transformed ? t('combat.phase.transformed') : t('combat.phase.enraged');
}

interface BattlefieldProps {
  character: Character;
  state: CombatState;
  selectingTarget: boolean;
  onSelectTarget: (id: string) => void;
  scene: 'combat' | 'elite' | 'boss';
  chapter: number;
  width: number;
  /** How much the stage enlarges the board. */
  scale: number;
}

export function Battlefield({ character, state, selectingTarget, onSelectTarget, scene, chapter, width, scale }: BattlefieldProps) {
  const currentTurnId = state.turnOrder[state.currentTurnIndex];
  const monsterCombatants = state.combatants.filter((c) => c.kind === 'monster') as MonsterCombatant[];
  const slots = layoutMonsterSprites(monsterCombatants, width);

  const playerAttackPulse =
    state.lastAttack && state.lastAttack.attackerKind === 'player' ? state.lastAttack.id : 0;
  const monsterAttackPulseFor = (c: MonsterCombatant) =>
    state.lastAttack &&
    state.lastAttack.attackerKind === 'monster' &&
    state.lastAttack.attackerName === c.instance.displayName
      ? state.lastAttack.id
      : 0;
  const shared = {
    lastAttack: state.lastAttack,
    attackEvents: state.attackEvents,
    spellEffectEvent: state.spellEffectEvent,
    spellEffectEvents: state.spellEffectEvents,
  };

  return (
    <div className="relative overflow-hidden bg-[var(--color-bg-deep)]" style={{ width, height: FIELD_HEIGHT }}>
      <Scene id={chapterScene(chapter, scene)} />

      <div className="absolute z-[3]" style={{ left: heroX(width), top: GROUND_Y }}>
        <BattlefieldSprite
          kind="player"
          character={character}
          isActiveTurn={currentTurnId === 'player'}
          facing="right"
          plate={150}
          plateDrop={0}
          attackPulse={playerAttackPulse}
          {...shared}
        />
      </div>

      {slots.map(({ combatant: c, x, ground, plate, depth }) => (
        <div
          key={c.id}
          data-tutorial="targets"
          className="absolute"
          style={{ left: x, top: ground, zIndex: depth }}
        >
          <BattlefieldSprite
            kind="monster"
            instance={c.instance}
            isActiveTurn={currentTurnId === c.id}
            facing="left"
            plate={plate}
            plateDrop={GROUND_Y - ground}
            selectable={selectingTarget}
            onSelect={() => onSelectTarget(c.id)}
            attackPulse={monsterAttackPulseFor(c)}
            marked={state.huntersMarkTargetId === c.id}
            wardLabel={gateWardLabel(state, c.instance)}
            phaseLabel={phaseLabel(c.instance)}
            {...shared}
          />
        </div>
      ))}

      <PixelFilter scale={scale} />
      <SpellEffectLayer state={state} width={width} />
    </div>
  );
}
