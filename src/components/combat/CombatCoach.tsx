import type { ClassId } from '../../schemas/ids';
import { STARTER_CLASSES } from '../../engine/progression/unlocks';
import { COMBAT_INTRO_TUTORIAL_ID } from '../../content/tutorials';
import { useT } from '../../i18n/useT';
import { CoachMark } from '../ui/CoachMark';
import { Button } from '../ui/Button';

/**
 * The first-combat coach: a one-time spotlight/coachmark overlay that teaches a
 * brand-new player the core loop (Attack → pick a target → where the class
 * actions live). It is a SEPARATE system from the tutorialQueue reveal cards —
 * this one paints a dim mask with a cutout over the live combat UI and advances
 * off the player's own taps. Gentle by design: the spotlighted control stays
 * fully interactive, nothing is keyboard-trapped, and Skip is always present.
 */

export type CoachStep = 'attack' | 'target' | 'abilities';

/** The bits of meta + context the first-combat gate reads. */
export interface CombatIntroGate {
  hasReincarnated: boolean;
  seenTutorials: string[];
  classId: ClassId;
  scene: 'combat' | 'elite' | 'boss';
}

/**
 * Should the first-combat coach fire? ONCE, on a brand-new soul's first-ever
 * life (`!hasReincarnated`), in a normal combat (not a boss), while wearing a
 * starter body (a fresh soul always is), and only until the seen-flag is set —
 * which the coach writes on dismiss so it never repeats across reincarnations
 * or class swaps. "First combat" falls out of the seen-flag: it is written the
 * first time the coach completes, so later fights in the same life never re-show.
 */
export function combatIntroEligible(gate: CombatIntroGate): boolean {
  return (
    !gate.hasReincarnated &&
    gate.scene === 'combat' &&
    STARTER_CLASSES.includes(gate.classId) &&
    !gate.seenTutorials.includes(COMBAT_INTRO_TUTORIAL_ID)
  );
}

const SELECTOR: Record<CoachStep, string> = {
  attack: '[data-tutorial="attack"]',
  target: '[data-tutorial="targets"] .cast-body',
  abilities: '[data-tutorial="abilities"]',
};

const PROMPT_KEY: Record<CoachStep, string> = {
  attack: 'combat.coach.attack',
  target: 'combat.coach.target',
  abilities: 'combat.coach.abilities',
};

interface CombatCoachProps {
  step: CoachStep;
  /** Abandon the coach entirely (Skip) — marks it seen, never re-shows. */
  onSkip: () => void;
  /** Acknowledge the informational final step ("Got it"). */
  onDismiss: () => void;
  /**
   * Caster first lesson: a spellcaster (the Wizard) opens on SPELLS, not Attack —
   * the first step spotlights the Spells control and teaches Burning Hands instead
   * of a weapon swing. Other classes keep the default Attack-first flow.
   */
  castFirst?: boolean;
}

export function CombatCoach({ step, onSkip, onDismiss, castFirst = false }: CombatCoachProps) {
  const { t } = useT();
  const spells = step === 'attack' && castFirst;
  return (
    <CoachMark
      selector={spells ? '[data-tutorial="spells"]' : SELECTOR[step]}
      text={t(spells ? 'combat.coach.castFirst' : PROMPT_KEY[step])}
      label={t('combat.coach.tutorialLabel')}
      blocking
    >
      {step === 'abilities' ? (
        <Button variant="primary" onClick={onDismiss}>
          {t('combat.coach.gotIt')}
        </Button>
      ) : (
        <Button variant="ghost" size="sm" onClick={onSkip}>
          {t('combat.coach.skip')}
        </Button>
      )}
    </CoachMark>
  );
}
