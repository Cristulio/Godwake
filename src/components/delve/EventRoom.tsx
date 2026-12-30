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
  eventGoldScale,
  eventHpScale,
  foretellChoice,
  rememberOutcome,
  rollChoiceCheck,
  type AppliedEffect,
} from '../../engine/delve';
import { skillBonus, type SkillCheckResult } from '../../engine/character/skillCheck';
import { SKILL_TO_ABILITY } from '../../types/skills';
import type { SkillName } from '../../types/skills';
import type { Character } from '../../types/character';
import { playMusic, playSfx, stopMusic } from '../../engine/audio';
import type { EventChoice } from '../../schemas/event';
import { isFeatureUnlocked } from '../../engine/progression/unlocks';
import { useT } from '../../i18n/useT';
import { EventDiceRoll } from './EventDiceRoll';
import { OpenRoom } from './OpenRoom';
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
      <OpenRoom
        room={room}
        title={bossDefId ? tc('bossIntel', bossDefId, 'roomTitle', room.title) : room.title}
        caption={bossDefId ? tc('bossIntel', bossDefId, 'roomFlavor', room.flavorText) : undefined}
        actions={
          <Button variant="primary" onClick={onContinue}>
            {t('delve.common.pressOn')}
          </Button>
        }
      >
        <p className="open-told">{isBossIntelRoom ? t('delve.event.sealedNote') : t('delve.event.nothing')}</p>
      </OpenRoom>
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
    <OpenRoom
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
            chapter={room.chapter ?? 1}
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
    </OpenRoom>
  );
}

interface ChoiceButtonProps {
  templateId: string;
  choice: EventChoice;
  character: Character;
  /** Chapter gold multiplier: scales what the choice gives and takes, and the gate check. */
  goldScale: number;
  hpScale: number;
  chapter: number;
  /** Set on a boss-intel room, whose three choices are the same for every boss. */
  bossDefId: string | null;
  onPick: () => void;
}

/** The boss-intel choice ids → their fixed delve.intel.* localization key. */
const INTEL_CHOICE_KEY: Record<string, string> = {
  'find-weak-spot': 'findWeakSpot',
  'study-the-approach': 'study',
  'walk-past': 'walkPast',
};

/** A choice says what it gives and takes before it's made, and how likely each way is. */
function ChoiceButton({ templateId, choice, character, goldScale, hpScale, chapter, bossDefId, onPick }: ChoiceButtonProps) {
  const { t, tc } = useT();
  const label = bossDefId
    ? t(`delve.intel.${INTEL_CHOICE_KEY[choice.id]}.label`)
    : tc('events', templateId, `choice.${choice.id}.label`, choice.label);
  const availability = canTakeChoice(character, choice, goldScale, hpScale);
  const { chance, gains, losses } = foretellChoice(character, choice, goldScale, hpScale, chapter);
  const percent = chance === undefined ? null : Math.round(chance * 100);
  return (
    <button type="button" onClick={onPick} disabled={!availability.ok} className="card choice">
      <span className="card-title">{label}</span>
      {choice.skillCheck && !choice.mystery && <CheckTag check={choice.skillCheck} character={character} />}
      {choice.mystery ? (
        <span className="choice-way choice-mystery">
          <Icon name="event" />
          {t('delve.promise.mystery')}
        </span>
      ) : percent === null ? (
        <Way lines={gains} />
      ) : (
        <>
          <Way lines={gains} percent={percent} good />
          <Way lines={losses} percent={100 - percent} />
        </>
      )}
      {!availability.ok && <span className="card-note text-[#ff8a74]">{availability.reason}</span>}
    </button>
  );
}

/** One way a choice can go. */
function Way({ lines, percent, good }: { lines: AppliedEffect[]; percent?: number; good?: boolean }) {
  return (
    <span className="choice-way" data-testid={percent === undefined ? undefined : 'chance'}>
      {percent !== undefined && <b className={good ? 'choice-good' : 'choice-bad'}>{percent}%</b>}
      <span className="choice-does">
        {lines.map((eff, i) => (
          <span key={i} style={{ color: toneForEffect(eff) }}>
            <Icon name={iconForEffect(eff)} />
            {eff.detail}
          </span>
        ))}
      </span>
    </span>
  );
}

function CheckTag({ check, character }: { check: NonNullable<EventChoice['skillCheck']>; character: Character }) {
  const { t } = useT();
  const { skill, dc } = check;
  const bonus = skillBonus(character, skill);
  const trained = character.expertSkills.includes(skill) || character.skillProficiencies.includes(skill);
  return (
    <Tip
      mode="wrap"
      content={t('delve.event.checkTitle', {
        skill: skillLabel(skill, t),
        ability: t(`ui.level.ability.${SKILL_TO_ABILITY[skill]}`),
        bonus: `${bonus >= 0 ? '+' : ''}${bonus}`,
        proficient: trained ? t('delve.event.proficientSuffix') : '',
        dc,
      })}
    >
      <span data-testid="skillcheck-badge" className="event-tag">
        <Icon name="dice" />
        {skillLabel(skill, t)}
      </span>
    </Tip>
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
      <p className="open-told">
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
