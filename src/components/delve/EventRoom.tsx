import { useEffect, useMemo, useState } from 'react';
import type { EventPick, RoomSpec } from '../../types/delve';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { useGameStore } from '../../stores/gameStore';
import { useDelveStore } from '../../stores/delveStore';
import { getActiveRoller } from '../../engine/dice';
import { getEvent } from '../../content/events';
import {
  applyEventOutcome,
  canTakeChoice,
  choiceHpPrice,
  eventGoldScale,
  eventHpScale,
  rememberOutcome,
  rollChoiceCheck,
  scaleGold,
  type AppliedEffect,
} from '../../engine/delve';
import { skillBonus, type SkillCheckResult } from '../../engine/character/skillCheck';
import { bossIntelBuffFor } from '../../content/bossIntel';
import { SKILL_TO_ABILITY } from '../../types/skills';
import type { SkillName } from '../../types/skills';
import type { Character } from '../../types/character';
import { playMusic, playSfx, stopMusic } from '../../engine/audio';
import type { EventChoice } from '../../schemas/event';
import { isFeatureUnlocked } from '../../engine/progression/unlocks';
import { useT } from '../../i18n/useT';
import { EventDiceRoll } from './EventDiceRoll';
import { RoomStage } from './RoomStage';
import { eventFigure } from './eventCast';
import { bossDefIdForRoom } from './roomTitle';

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

/** boss-intel choice id → the es/bossIntel.json resolution field for it. */
const BOSS_INTEL_RESOLUTION_FIELD: Record<string, string> = {
  'find-weak-spot': 'weakSpotResolution',
  'study-the-approach': 'battlePlanResolution',
  'walk-past': 'walkPastResolution',
};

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

  const pick = useDelveStore((s) => (s.delve?.eventPick?.roomId === room.id ? s.delve.eventPick : null));
  const [rolling, setRolling] = useState<{ check: SkillCheckResult; skillName: string } | null>(null);
  const resolved = rolling ? null : pick;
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
        <p className="font-narrative text-[24px] leading-[1.45] m-auto text-center">{isBossIntelRoom ? t('delve.event.sealedNote') : t('delve.event.nothing')}</p>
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

  // Boss-intel resolutions live in the bossIntel overlay (keyed by boss def id),
  // ordinary events in the events overlay (keyed by template + choice id).
  function resolutionRefFor({ choiceId, succeeded }: EventPick): OverlayRef {
    if (bossDefId) {
      return { namespace: 'bossIntel', id: bossDefId, field: BOSS_INTEL_RESOLUTION_FIELD[choiceId] };
    }
    const field = succeeded === false ? 'failureResolution' : 'resolution';
    return { namespace: 'events', id: template!.id, field: `choice.${choiceId}.${field}` };
  }

  function handlePick(choice: EventChoice) {
    if (!character || pick) return;
    const roller = getActiveRoller();
    const checked = rollChoiceCheck(choice, roller, character);
    const { outcome } = checked;
    const result = applyEventOutcome(character, outcome, roller, goldScale, hpScale, room.chapter ?? 1);
    setCharacter(result.character);
    const made: EventPick = {
      roomId: room.id,
      choiceId: choice.id,
      succeeded: checked.succeeded,
      resolution: outcome.resolution,
      effectsApplied: result.effectsApplied,
      goldGained: result.goldGained,
      ambush: result.ambush,
      check: checked.skillCheck,
    };
    useDelveStore.setState((s) =>
      s.delve
        ? { delve: { ...rememberOutcome(s.delve, outcome.effects, room.chapter ?? 1), eventPick: made, goldEarned: s.delve.goldEarned + made.goldGained } }
        : s,
    );
    playSfx('ui_click');
    // A contested choice shows the die first (BG3-style); the resolution panel
    // commits when the roll finishes. Uncontested choices resolve immediately.
    if (checked.skillCheck) {
      setRolling({ check: checked.skillCheck, skillName: skillLabel(checked.skillCheck.skill, t) });
    }
  }

  function handleContinue() {
    if (resolved?.ambush) onAmbush(resolved.ambush.monsterDefIds);
    else onContinue();
  }

  return (
    <RoomStage
      room={room}
      title={localizedTitle}
      caption={localizedFlavor}
      figure={eventFigure(template.id, character.classId)}
      scene={template.id === 'trial-of-greed' ? 'treasure' : undefined}
      actions={
        resolved && (
          <Button variant="primary" onClick={handleContinue}>
            {resolved.ambush ? t('delve.event.drawSteel') : t('delve.common.continueDeeper')}
          </Button>
        )
      }
    >
      {resolved ? (
        <Resolution resolutionRef={resolutionRefFor(resolved)} pick={resolved} />
      ) : (
        template.choices.map((choice) => (
          <ChoiceButton
            key={choice.id}
            templateId={template.id}
            choice={choice}
            character={character}
            goldScale={goldScale}
            hpScale={hpScale}
            bossDefId={bossDefId}
            onPick={() => handlePick(choice)}
          />
        ))
      )}
      {rolling && (
        <EventDiceRoll
          check={rolling.check}
          skillName={rolling.skillName}
          onDone={() => setRolling(null)}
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
  /** Chapter HP multiplier, for the displayed HP price and its gate. */
  hpScale: number;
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

function ChoiceButton({ templateId, choice, character, goldScale, hpScale, bossDefId, onPick }: ChoiceButtonProps) {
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
  const availability = canTakeChoice(character, choice, goldScale, hpScale);
  const hpPrice = choiceHpPrice(choice, hpScale);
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
    <button type="button" onClick={onPick} disabled={disabled} className="card choice">
      <span className="card-title">{label}</span>
      <span className="card-side">
        {skillTag && (
          <Tip
            mode="wrap"
            content={t('delve.event.checkTitle', {
              skill: skillLabel(skillTag.skill, t),
              ability: t(`ui.level.ability.${SKILL_TO_ABILITY[skillTag.skill]}`),
              bonus: signed!,
              proficient: skillTag.proficient ? t('delve.event.proficientSuffix') : '',
            })}
          >
            <span data-testid="skillcheck-badge" className={`event-tag ${skillTag.proficient ? 'text-[var(--color-accent-amber)]' : ''}`}>
              <Icon name="dice" />
              {t('delve.event.dcBadge', { skill: skillLabel(skillTag.skill, t), dc: skillTag.dc, bonus: signed! })}
            </span>
          </Tip>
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
        {hpPrice > 0 && (
          <span className="ware-price" style={{ color: '#ff8a74' }}>
            <Icon name="hp" />
            {hpPrice}
          </span>
        )}
      </span>
      {hint && <span className="card-text">{hint}</span>}
      {disabledReason && <span className="card-note text-[#ff8a74]">{disabledReason}</span>}
    </button>
  );
}

interface ResolutionProps {
  resolutionRef: OverlayRef;
  pick: EventPick;
}

function Resolution({ resolutionRef, pick }: ResolutionProps) {
  const { t, tc } = useT();
  const { check, resolution, effectsApplied } = pick;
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
        {tc(resolutionRef.namespace, resolutionRef.id, resolutionRef.field, resolution)}
      </p>
      {effectsApplied.length > 0 && (
        <ul className="flex flex-col gap-2">
          {effectsApplied.map((eff, idx) => (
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
  bond: 'favour',
  shop_prices: 'shop',
};

function iconForEffect(eff: AppliedEffect): string {
  return EFFECT_ICONS[eff.kind] ?? 'event';
}

function toneForEffect(eff: AppliedEffect): string {
  if (eff.kind === 'spawn_ambush') return '#ff8a74';
  if (eff.kind === 'shop_prices') return eff.detail.includes('+') ? '#ff8a74' : '#ffd76a';
  if (eff.kind === 'hp_delta' || eff.kind === 'gold_delta') return eff.detail.startsWith('-') ? '#ff8a74' : eff.kind === 'hp_delta' ? '#b6e04a' : '#ffd76a';
  return '#ffd890';
}
