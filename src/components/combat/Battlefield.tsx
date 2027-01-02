import { useEffect, useRef } from 'react';
import type { Character } from '../../types/character';
import type { CombatState, MonsterCombatant, MonsterInstance } from '../../types/combat';
import { getMonster } from '../../content/monsters';
import { wardLabel } from '../../engine/combat/attack';
import { t, getLocalizedMonsterPhaseName } from '../../i18n';
import { bondName } from '../../i18n/bonds';
import { getBond } from '../../content/bonds';
import { chapterScene } from '../../assets/scenes';
import { OldRoom } from './OldRoom';
import { BattlefieldSprite } from './BattlefieldSprite';
import { FIELD_HEIGHT, GROUND_Y, PIXEL, heroX, layoutMonsterSprites } from './battlefieldLayout';
import { CastSprite } from './CastSprite';
import { castFrame } from './castSprites';
import { PixelFilter } from './PixelFilter';
import { SpellEffectLayer } from './SpellEffect';

/** boss-framework: the active phase name once a monster has shifted, else undefined. */
function phaseLabel(instance: MonsterInstance): string | undefined {
  const entered = instance.phasesEntered;
  if (!entered?.length) return undefined;
  const idx = entered[entered.length - 1];
  const last = getMonster(instance.defId).phases?.[idx];
  if (last?.name) return getLocalizedMonsterPhaseName(instance.defId, idx, last.name);
  return instance.transformed ? t('combat.phase.transformed') : t('combat.phase.enraged');
}

/** Whoever came to help stands beside the hero until the round is over. */
function Ally({ who, x }: { who: string; x: number }) {
  const { figure } = getBond(who);
  const f = castFrame(figure);
  const ground = GROUND_Y - 18;
  return (
    <span className="absolute z-[2] combat-ally" style={{ left: x - (f.w - f.ax) * PIXEL, top: ground - (f.h + (f.hover ?? 0)) * PIXEL, width: f.w * PIXEL, height: f.h * PIXEL }}>
      <CastSprite id={figure} label={bondName(who)} pose="strike" className="block w-full h-full -scale-x-100" />
    </span>
  );
}

interface BattlefieldProps {
  character: Character;
  state: CombatState;
  selectingTarget: boolean;
  onSelectTarget: (id: string) => void;
  /** The enemy the player has clicked with nothing to choose it for yet. */
  chosen: string | null;
  onChoose: (id: string) => void;
  scene: 'combat' | 'elite' | 'boss';
  chapter: number;
  width: number;
  /** How much the stage enlarges the board. */
  scale: number;
  /** The foe under the pointer right now. */
  pointedAt: string | null;
  /** The foe whose note is up, and the health it would keep. */
  aim?: { id: string; left?: [number, number] };
  /** `byKey`: it was reached with the keyboard, not pointed at. */
  onAim: (id: string | null, byKey?: boolean) => void;
}

export function Battlefield({ character, state, selectingTarget, onSelectTarget, chosen, onChoose, scene, chapter, width, scale, pointedAt, aim, onAim }: BattlefieldProps) {
  // The sprites are memoized and keep an old click handler, one that would act
  // with the hero, the fight and the choice of an earlier moment.
  const pick = useRef(onSelectTarget);
  useEffect(() => {
    pick.current = onSelectTarget;
  });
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
    damageTraitEvents: state.damageTraitEvents,
  };

  return (
    <div className="relative overflow-hidden bg-[var(--color-bg-deep)]" style={{ width, height: FIELD_HEIGHT }}>
      <OldRoom id={chapterScene(chapter, scene)} />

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

      {state.ally && state.ally.round === state.round && <Ally key={`${state.ally.who}-${state.ally.round}`} who={state.ally.who} x={heroX(width) + 78} />}

      {slots.map(({ combatant: c, x, ground, plate, depth }) => (
        <div
          key={c.id}
          data-tutorial="targets"
          className="foe-slot"
          style={{ left: x, top: ground, zIndex: depth }}
          onPointerOver={(e) => {
            // The chips and the badge over its head have notes of their own.
            if (e.pointerType !== 'touch' && c.instance.hp.current > 0 && !(e.target as Element).closest('.tip-anchor')) onAim(c.id);
          }}
          onPointerLeave={() => onAim(null)}
          onClick={() => !selectingTarget && onChoose(c.id)}
          onFocus={(e) => e.target.matches(':focus-visible') && onAim(c.id, true)}
          onBlur={() => onAim(null)}
        >
          <BattlefieldSprite
            kind="monster"
            instance={c.instance}
            isActiveTurn={currentTurnId === c.id}
            facing="left"
            plate={plate}
            plateDrop={GROUND_Y - ground}
            selectable={selectingTarget}
            onSelect={() => pick.current(c.id)}
            attackPulse={monsterAttackPulseFor(c)}
            marked={state.huntersMarkTargetId === c.id}
            wardLabel={wardLabel(state, c.instance)}
            phaseLabel={phaseLabel(c.instance)}
            aimedAt={pointedAt === c.id || chosen === c.id}
            leftLow={aim?.id === c.id ? aim.left?.[0] : undefined}
            leftHigh={aim?.id === c.id ? aim.left?.[1] : undefined}
            {...shared}
          />
        </div>
      ))}

      <PixelFilter scale={scale} />
      <SpellEffectLayer state={state} width={width} />
    </div>
  );
}
