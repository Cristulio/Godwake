import { useEffect, useMemo, useState } from 'react';
import type { RoomSpec } from '../../types/delve';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { useGameStore } from '../../stores/gameStore';
import { getActiveRoller } from '../../engine/dice';
import { getEvent } from '../../content/events';
import {
  applyEventOutcome,
  canTakeChoice,
  eventGoldScale,
  eventHpScale,
  resolveChoiceOutcome,
  rollChoiceCheck,
  scaleGold,
  type AppliedEffect,
  type EventOutcomeResult,
} from '../../engine/delve';
import { skillBonus, type SkillCheckResult } from '../../engine/character/skillCheck';
import { bossIntelBuffFor } from '../../content/bossIntel';
import { SKILL_TO_ABILITY } from '../../types/skills';
import { ABILITY_FULL_NAMES } from '../../types/abilities';
import type { SkillName } from '../../types/skills';
import type { Character } from '../../types/character';
import { playMusic, playSfx, stopMusic } from '../../engine/audio';
import type { EventChoice } from '../../schemas/event';
import { isFeatureUnlocked } from '../../engine/progression/unlocks';
import { useT } from '../../i18n/useT';
import { EventDiceRoll } from './EventDiceRoll';
import { RoomStage } from './RoomStage';

type TFn = (key: string, params?: Record<string, string | number>) => string;

function skillLabel(skill: SkillName, t: TFn): string {
  return t(`delve.skill.${skill}`);
}

interface EventRoomProps {
  room: RoomSpec;
  onContinue: () => void;
  /** Called when an outcome demands a combat encounter (spawn_ambush). */
  onAmbush: (monsterDefIds: string[]) => void;
}

/** A content-seam pointer (namespace + id + field) into an es overlay. */
interface OverlayRef {
  namespace: string;
  id: string;
  field: string;
}

interface ResolvedTurn {
  choiceId: string;
  choiceLabel: string;
  /**
   * The overlay row to read the resolution from (`events`/`choice.<id>.…` for
   * ordinary events, `bossIntel`/<resolution-field> for intel rooms), or null
   * when the displayed resolution can't be mapped to a canonical one (a
   * random-weighted branch or an appended suffix) — then the engine's English
   * resolution stands.
   */
  resolutionRef: OverlayRef | null;
  result: EventOutcomeResult;
  /** Present when the chosen option resolved via a skill check. */
  check?: SkillCheckResult;
}

/** boss-intel choice id → the es/bossIntel.json resolution field for it. */
const BOSS_INTEL_RESOLUTION_FIELD: Record<string, string> = {
  'find-weak-spot': 'weakSpotResolution',
  'study-the-approach': 'battlePlanResolution',
  'walk-past': 'walkPastResolution',
};

/** Boss def id when this room is a boss-intel beat, else null. */
function bossDefIdForRoom(room: RoomSpec): string | null {
  const id = room.eventTemplateId;
  return id && id.startsWith('boss-intel-') ? id.slice('boss-intel-'.length) : null;
}

export function EventRoom({ room, onContinue, onAmbush }: EventRoomProps) {
  useEffect(() => {
    playMusic('event_theme');
    return () => {
      stopMusic();
    };
  }, []);

  const { t, tc } = useT();
  const character = useGameStore((s) => s.character);
  const setCharacter = useGameStore((s) => s.setCharacter);

  const template = useMemo(() => {
    if (!room.eventTemplateId) return null;
    try {
      return getEvent(room.eventTemplateId);
    } catch {
      return null;
    }
  }, [room.eventTemplateId]);

  const [resolved, setResolved] = useState<ResolvedTurn | null>(null);
  const [rolling, setRolling] = useState<{ check: SkillCheckResult; skillName: string; turn: ResolvedTurn } | null>(null);
  const delveCount = useGameStore((s) => s.delveCount);
  const chaptersCleared = useGameStore((s) => s.chaptersCleared);
  const renownSpent = useGameStore((s) => s.renownSpent);
  const druidGroveUnlocked = useGameStore((s) => s.druidGroveUnlocked);
  const progressionMeta = { delveCount, chaptersCleared, renownSpent, druidGroveUnlocked };
  const bossIntelUnlocked = isFeatureUnlocked('boss-intel', progressionMeta);

  if (!character) return null;

  // Boss-intel rooms are event rooms whose template id starts with "boss-intel-".
  // Until the feature unlocks there is nothing to prepare, only the scene.
  const bossDefId = bossDefIdForRoom(room);
  const isBossIntelRoom = bossDefId != null;
  if (!template || (isBossIntelRoom && !bossIntelUnlocked)) {
    return (
      <RoomStage
        room={room}
        title={bossDefId ? tc('bossIntel', bossDefId, 'roomTitle', room.title) : room.title}
        caption={bossDefId ? tc('bossIntel', bossDefId, 'roomFlavor', room.flavorText) : undefined}
        actions={
          <Button variant="primary" onClick={onContinue}>
            {t('delve.common.pressOn')}
          </Button>
        }
      >
        <p className="card-text">{isBossIntelRoom ? t('delve.event.sealedNote') : t('delve.event.nothing')}</p>
      </RoomStage>
    );
  }

  // Event gold (rewards AND the costs that buy them) scales with chapter depth
  // so a flat authored payout stays proportional to the chapter economy instead
  // of going trivial in the late game. Anchored at the event's own minChapter so
  // already-rich deep events don't double-count into a jackpot. Boss-intel fees
  // price themselves by chapter already (bossIntelCoinCost), so leave those ×1.
  const goldScale = isBossIntelRoom
    ? 1
    : eventGoldScale(room.chapter ?? 1, template.minChapter ?? 1);
  // HP heals/costs scale on their own (hotter) ramp so they stay a constant slice
  // of the chapter's pool instead of going stale deep. Same minChapter anchor.
  const hpScale = isBossIntelRoom
    ? 1
    : eventHpScale(room.chapter ?? 1, template.minChapter ?? 1);

  // Boss-intel rooms carry their Spanish in the bossIntel overlay (keyed by boss
  // def id); ordinary events in the events overlay (keyed by template id).
  const localizedTitle = bossDefId
    ? tc('bossIntel', bossDefId, 'roomTitle', template.title)
    : tc('events', template.id, 'title', template.title);
  const localizedFlavor = bossDefId
    ? tc('bossIntel', bossDefId, 'roomFlavor', template.flavor)
    : tc('events', template.id, 'flavor', template.flavor);

  // The resolution is translatable only when the displayed text is verbatim a
  // canonical outcome resolution the overlay carries — not a random-weighted
  // branch and not a suffixed string. Boss-intel resolutions live in the
  // bossIntel overlay (keyed by boss def id); ordinary events in the events
  // overlay (keyed by template + choice id).
  function resolutionRefFor(
    choice: EventChoice,
    succeeded: boolean | undefined,
    displayedResolution: string,
  ): OverlayRef | null {
    if (bossDefId) {
      const field = BOSS_INTEL_RESOLUTION_FIELD[choice.id];
      if (field && choice.outcome && 'resolution' in choice.outcome && choice.outcome.resolution === displayedResolution) {
        return { namespace: 'bossIntel', id: bossDefId, field };
      }
      return null;
    }
    const srcOutcome = succeeded === false ? choice.failureOutcome : choice.outcome;
    if (srcOutcome && 'resolution' in srcOutcome && srcOutcome.resolution === displayedResolution) {
      const field = succeeded === false ? 'failureResolution' : 'resolution';
      return { namespace: 'events', id: template!.id, field: `choice.${choice.id}.${field}` };
    }
    return null;
  }

  function handlePick(choice: EventChoice) {
    if (!character) return;
    const roller = getActiveRoller();
    const checked = rollChoiceCheck(choice, roller, character);
    const outcome = resolveChoiceOutcome(checked.outcome, roller);
    const result = applyEventOutcome(character, outcome, roller, goldScale, hpScale);
    setCharacter(result.character);
    const turn: ResolvedTurn = {
      choiceId: choice.id,
      choiceLabel: choice.label,
      resolutionRef: resolutionRefFor(choice, checked.succeeded, result.resolution),
      result,
      check: checked.skillCheck,
    };
    // A contested choice shows the die first (BG3-style); the resolution panel
    // commits when the roll finishes. Uncontested choices resolve immediately.
    if (checked.skillCheck) {
      playSfx('ui_click');
      setRolling({ check: checked.skillCheck, skillName: skillLabel(checked.skillCheck.skill, t), turn });
      return;
    }
    setResolved(turn);
    playSfx('ui_click');
  }

  function handleContinue() {
    if (!resolved) {
      onContinue();
      return;
    }
    if (resolved.result.ambush) {
      onAmbush(resolved.result.ambush.monsterDefIds);
      return;
    }
    onContinue();
  }

  return (
    <RoomStage
      room={room}
      title={localizedTitle}
      caption={localizedFlavor}
      actions={
        resolved && (
          <Button variant="primary" onClick={handleContinue}>
            {resolved.result.ambush ? t('delve.event.drawSteel') : t('delve.common.continueDeeper')}
          </Button>
        )
      }
    >
      {resolved ? (
        <Resolution resolutionRef={resolved.resolutionRef} result={resolved.result} check={resolved.check} />
      ) : (
        template.choices.map((choice) => (
          <ChoiceButton
            key={choice.id}
            templateId={template.id}
            choice={choice}
            character={character}
            goldScale={goldScale}
            bossDefId={bossDefId}
            onPick={() => handlePick(choice)}
          />
        ))
      )}
      {rolling && (
        <EventDiceRoll
          check={rolling.check}
          skillName={rolling.skillName}
          onDone={() => {
            setResolved(rolling.turn);
            setRolling(null);
          }}
        />
      )}
    </RoomStage>
  );
}

interface ChoiceButtonProps {
  templateId: string;
  choice: EventChoice;
  character: Character;
  /** Chapter gold multiplier — scales the displayed cost and the gate check. */
  goldScale: number;
  /** Set on a boss-intel room — its three generic choices localize via fixed keys. */
  bossDefId: string | null;
  onPick: () => void;
}

/** The boss-intel choice ids → their fixed delve.intel.* localization key. */
const INTEL_CHOICE_KEY: Record<string, string> = {
  'find-weak-spot': 'findWeakSpot',
  'study-the-approach': 'study',
  'walk-past': 'walkPast',
};

function ChoiceButton({ templateId, choice, character, goldScale, bossDefId, onPick }: ChoiceButtonProps) {
  const { t, tc } = useT();
  // Boss-intel choices are generic (same labels every boss) and the per-boss
  // template id never matches an es/events overlay — localize them via fixed
  // delve.intel.* keys, interpolating the chapter-scaled temp-HP into the study hint.
  const intelKey = bossDefId ? INTEL_CHOICE_KEY[choice.id] : undefined;
  const intelGird =
    intelKey === 'study' && bossDefId
      ? (bossIntelBuffFor(bossDefId, 'battle-plan')?.tempHp ?? 0)
      : 0;
  const label = intelKey
    ? t(`delve.intel.${intelKey}.label`)
    : tc('events', templateId, `choice.${choice.id}.label`, choice.label);
  const hint = intelKey
    ? intelKey === 'findWeakSpot' && bossDefId
      ? bossIntelBuffFor(bossDefId, 'weak-spot', character)?.description
      : t(`delve.intel.${intelKey}.hint`, { n: intelGird })
    : choice.hint
      ? tc('events', templateId, `choice.${choice.id}.hint`, choice.hint)
      : null;
  const availability = canTakeChoice(character, choice, goldScale);
  const disabled = !availability.ok;
  const disabledReason = !availability.ok ? availability.reason : null;
  let skillTag: { skill: SkillName; dc: number; bonus: number; proficient: boolean } | null = null;
  if (choice.skillCheck) {
    const bonus = skillBonus(character, choice.skillCheck.skill);
    skillTag = {
      skill: choice.skillCheck.skill,
      dc: choice.skillCheck.dc,
      bonus,
      proficient:
        character.expertSkills.includes(choice.skillCheck.skill) ||
        character.skillProficiencies.includes(choice.skillCheck.skill),
    };
  }

  const signed = skillTag && `${skillTag.bonus >= 0 ? '+' : ''}${skillTag.bonus}`;
  return (
    <button type="button" onClick={onPick} disabled={disabled} className="card">
      <span className="flex flex-col gap-1 min-w-0 flex-1">
        <span className="card-title">{label}</span>
        {hint && <span className="card-text">{hint}</span>}
        {disabledReason && <span className="card-note text-[#ff8a74]">{disabledReason}</span>}
      </span>
      <span className="card-side">
        {skillTag && (
          <span
            data-testid="skillcheck-badge"
            title={t('delve.event.checkTitle', {
              skill: skillLabel(skillTag.skill, t),
              ability: ABILITY_FULL_NAMES[SKILL_TO_ABILITY[skillTag.skill]],
              bonus: signed!,
              proficient: skillTag.proficient ? t('delve.event.proficientSuffix') : '',
            })}
            className={`event-tag ${skillTag.proficient ? 'text-[var(--color-accent-amber)]' : ''}`}
          >
            <Icon name="dice" />
            {t('delve.event.dcBadge', { skill: skillLabel(skillTag.skill, t), dc: skillTag.dc, bonus: signed! })}
          </span>
        )}
        {choice.successChance !== undefined && (
          <span data-testid="chance-badge" className="event-tag">
            <Icon name="dice" />
            {Math.round(choice.successChance * 100)}%
          </span>
        )}
        {choice.requiresGold !== undefined && (
          <span className="ware-price">
            <Icon name="gold" />
            {scaleGold(choice.requiresGold, goldScale)}
          </span>
        )}
      </span>
    </button>
  );
}

interface ResolutionProps {
  /** Overlay row to read the resolution from, or null to keep English. */
  resolutionRef: OverlayRef | null;
  result: EventOutcomeResult;
  check?: SkillCheckResult;
}

function Resolution({ resolutionRef, result, check }: ResolutionProps) {
  const { t, tc } = useT();
  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {check && (
        <p data-testid="skillcheck-result" className="section-title flex items-center gap-2" style={{ color: check.passed ? '#b6e04a' : '#ff8a74' }}>
          <Icon name="dice" size={48} />
          <span>
            {skillLabel(check.skill, t)}: {check.total} {t('delve.event.vsDc', { dc: check.dc })}.{' '}
            {check.passed ? t('delve.event.success') : t('delve.event.failure')}
          </span>
        </p>
      )}
      <p className="font-narrative text-[21px] leading-[1.45]">
        {resolutionRef ? tc(resolutionRef.namespace, resolutionRef.id, resolutionRef.field, result.resolution) : result.resolution}
      </p>
      {result.effectsApplied.length > 0 && (
        <ul className="flex flex-col gap-2">
          {result.effectsApplied.map((eff, idx) => (
            <li key={`${eff.kind}-${idx}`} className="card items-center" style={{ color: toneForEffect(eff) }}>
              <Icon name={iconForEffect(eff)} size={24} />
              <b className="card-text" style={{ color: 'inherit' }}>
                {eff.detail}
              </b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const EFFECT_ICONS: Partial<Record<AppliedEffect['kind'], string>> = {
  hp_delta: 'hp',
  temp_hp: 'aegis',
  gold_delta: 'gold',
  cha_scaled_gold: 'gold',
  grant_item: 'pack',
  grant_blessing: 'blessing',
  grant_blessing_id: 'blessing',
  grant_quirk_reroll: 'quirk',
  apply_attack_bonus_run: 'attack',
  spawn_ambush: 'combat',
  grant_boss_buff: 'intel',
  mark_bold_approach: 'gold',
};

function iconForEffect(eff: AppliedEffect): string {
  return EFFECT_ICONS[eff.kind] ?? 'event';
}

function toneForEffect(eff: AppliedEffect): string {
  if (eff.kind === 'spawn_ambush') return '#ff8a74';
  if (eff.kind === 'hp_delta' || eff.kind === 'gold_delta') return eff.detail.startsWith('-') ? '#ff8a74' : eff.kind === 'hp_delta' ? '#b6e04a' : '#ffd76a';
  return '#ffd890';
}
