import { useEffect, useRef, useState } from 'react';
import { useMetaStore } from '../../stores/metaStore';
import { ELITE_INTRO_TUTORIAL_ID } from '../../content/tutorials';
import { useT } from '../../i18n/useT';
import { CoachMark } from '../ui/CoachMark';
import { Button } from '../ui/Button';

/**
 * The first-elite coach: a one-time spotlight/coachmark that points a brand-new
 * soul at the first SELECTABLE elite node on the route map, mirroring the
 * first-combat coach (CombatCoach) but for the map instead of the Attack button.
 * It reuses CombatCoach's cutout geometry (a dim mask with a hole over the live
 * node, tracked from getBoundingClientRect) and portals to <body>.
 *
 * Two deliberate differences from the combat coach: it is GENTLER — the dim
 * panels are pointer-events-none so the player can still click ANY node (the
 * coach never blocks the route choice) — and it is a single informational beat
 * rather than a multi-step walkthrough.
 */

/** What the first-elite gate reads. */
export interface EliteIntroGate {
  hasReincarnated: boolean;
  seenTutorials: string[];
  /** True when a reachable, unlocked elite node is on the current map. */
  hasSelectableElite: boolean;
}

/**
 * Should the first-elite coach fire? ONCE, on a brand-new soul's first-ever life
 * (`!hasReincarnated`), only while a SELECTABLE elite is on the route, and only
 * until the seen-flag is set — which the coach writes the moment it activates
 * (see useEliteIntroCoach), so it is strictly one-time and never reappears on a
 * later map even if the player never explicitly dismissed it.
 */
export function eliteIntroEligible(gate: EliteIntroGate): boolean {
  return (
    !gate.hasReincarnated &&
    gate.hasSelectableElite &&
    !gate.seenTutorials.includes(ELITE_INTRO_TUTORIAL_ID)
  );
}

/**
 * Drives the one-time first-elite coach off whether a selectable elite is on the
 * map. The moment the gate first passes, it locks (a fight can't re-arm it this
 * mount), shows the overlay, AND writes the seen-flag — NOT only on dismiss.
 *
 * That write-on-activate is the #417 lesson: the combat coach once wrote its
 * flag only on explicit Skip/Dismiss, so a player who simply moved on left it
 * unset and the coach re-appeared. Marking seen on activation makes a later map
 * (a fresh DelveMap mount) ineligible whether or not this one was dismissed.
 */
export function useEliteIntroCoach(hasSelectableElite: boolean): {
  active: boolean;
  dismiss: () => void;
} {
  const [active, setActive] = useState(false);
  const locked = useRef(false);
  useEffect(() => {
    if (locked.current) return;
    const eligible = eliteIntroEligible({
      hasReincarnated: useMetaStore.getState().hasReincarnated,
      seenTutorials: useMetaStore.getState().seenTutorials,
      hasSelectableElite,
    });
    if (eligible) {
      locked.current = true;
      setActive(true);
      useMetaStore.getState().markTutorialSeen(ELITE_INTRO_TUTORIAL_ID);
    }
  }, [hasSelectableElite]);
  return { active, dismiss: () => setActive(false) };
}

interface EliteCoachProps {
  onDismiss: () => void;
}

/** The map stays usable under the light: any road can still be picked. */
export function EliteCoach({ onDismiss }: EliteCoachProps) {
  const { t } = useT();
  return (
    <CoachMark selector='[data-tutorial="elite"]' text={t('delve.coach.copy')} label={t('delve.coach.aria')} tone="blood" above>
      <Button variant="danger" onClick={onDismiss}>
        {t('delve.coach.gotIt')}
      </Button>
    </CoachMark>
  );
}
