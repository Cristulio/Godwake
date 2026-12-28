import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { BardSongId, Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { useGameStore } from '../../stores/gameStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useGameSpeed } from '../../hooks/useGameSpeed';
import { maxUnlockedSpeed } from '../../content/upgrades';
import { getActiveRoller } from '../../engine/dice';
import {
  endTurn,
  isPlayerTurn,
  monsterAttack,
  playerAttack,
  canGuard,
  guard,
  liveMonstersOf,
  useSecondWind,
  useActionSurge,
  useMartialOffense,
  useMartialDefense,
  useMartialDisrupt,
  useCunningAction,
  type CunningActionChoice,
  useRage,
  useHuntersMark,
  useFlurryOfBlows,
  usePatientDefense,
  useStunningStrike,
  startBardSong,
  useLayOnHands,
  useDivineSmite,
  useWildShape,
  hasRemainingTurnPlay,
  attackWeaponId,
  useConsumable,
  castSpell,
  chooseCombatAction,
  applyPlannedAction,
  callFavour,
} from '../../engine/combat';
import { buildPostmortem } from '../../engine/combat/postmortem';
import { useElementalBurst } from '../../engine/combat/fourElements';
import { getSpell } from '../../content/spells';
import { FavourPicker } from './FavourPicker';
import { ItemPicker } from './ItemPicker';
import { CombatLog } from './CombatLog';
import { ActionBar } from './ActionBar';
import { CunningActionPicker } from './CunningActionPicker';
import { SpellPicker } from './SpellPicker';
import { CombatHUD } from './CombatHUD';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { TipDock } from '../ui/tipDock';
import { useRest } from '../ui/useRest';
import { FoeNote } from './FoeNote';
import { forecastAttack, forecastSpell } from '../../engine/combat/forecast';
import { getItem } from '../../content/items';
import { Modal } from '../ui/Modal';
import { SoulLedger } from '../delve/SoulLedger';
import { getTwist } from '../../engine/delve/twists';
import { DiceRollOverlay } from './DiceRollOverlay';
import { Battlefield } from './Battlefield';
import { useStagedCombat, DIE_SETTLE_MS } from './useStagedCombat';
import { wholePixel } from '../ui/pixels';
import { FIELD_HEIGHT, compactStageSize, stageSize, type StageSize } from './battlefieldLayout';
import { TurnOrderTracker } from './TurnOrderTracker';
import {
  playMusic,
  stopMusic,
  playSfx,
  pickCombatMusic,
  withHeldSfx,
  type MusicId,
} from '../../engine/audio';
import { useBlockingModalOpen } from '../ui/useInputBlock';
import { CoachMark } from '../ui/CoachMark';
import { CombatCoach, combatIntroEligible, type CoachStep } from './CombatCoach';
import { useMetaStore } from '../../stores/metaStore';
import { COMBAT_INTRO_TUTORIAL_ID, GUARD_INTRO_TUTORIAL_ID } from '../../content/tutorials';
import { useEscape } from '../ui/useEscape';
import { useT } from '../../i18n/useT';

interface CombatScreenProps {
  character: Character;
  state: CombatState;
  onCombatResolved: (outcome: 'victory' | 'defeat') => void;
  onAbandon?: () => void;
  roomTitle?: string;
  /** What the hero sees on the way in: the first line of the log. */
  caption?: string;
  roomLabel?: string;
  /** The room's curse, if it has one. */
  twistId?: string;
  scene?: 'combat' | 'elite' | 'boss';
  /** Delve chapter: the music grows darker with it. */
  chapter?: number;
}

/** An enemy turn at 1x: a beat, then time to read the swing. Past two foes each turn is shorter. */
const ENEMY_LEAD_MS = 250;
const ENEMY_READ_MS = 1150;
const CROWD_PACE = 1.3;
const HURRY = 3;
const DESKTOP = '(min-width: 1024px)';

function measureStage(width: number): StageSize & { wide: boolean } {
  const wide = window.matchMedia?.(DESKTOP).matches ?? false;
  return { wide, ...(wide ? stageSize(width, window.innerHeight, window.devicePixelRatio || 1) : compactStageSize(width)) };
}

/** Notes and enemies share one panel; this tells an enemy's id from a note's. */
const FOE = 'foe:';
const foeIn = (id: string | null) => (id?.startsWith(FOE) ? id.slice(FOE.length) : null);

/** On the board, lengths are enlarged by the stage, so whole pixels need their own sizes. */
function boardPixels(scale: number): CSSProperties {
  const ratio = (window.devicePixelRatio || 1) * scale;
  const size = (n: number) => `${wholePixel(n, ratio)}px`;
  return { '--dp': `${1 / ratio}px`, '--px1': size(1), '--px2': size(2), '--px3': size(3), '--px4': size(4) } as CSSProperties;
}

export function CombatScreen({
  character,
  state,
  onCombatResolved,
  onAbandon,
  roomTitle,
  caption,
  roomLabel,
  twistId,
  scene = 'combat',
  chapter = 0,
}: CombatScreenProps) {
  const { t, tc } = useT();
  const twist = getTwist(twistId);
  const setCombat = useGameStore((s) => s.setCombat);
  const setCharacter = useGameStore((s) => s.setCharacter);
  const baseSpeed = useGameSpeed();
  const [hurriedRound, setHurriedRound] = useState<number | null>(null);
  const speed = hurriedRound === state.round && !isPlayerTurn(state) ? baseSpeed * HURRY : baseSpeed;
  const paceRef = useRef(speed);
  const finishEnemyStep = useRef<(() => void) | null>(null);
  useEffect(() => {
    paceRef.current = speed;
  }, [speed]);
  const setSpeed = useSettingsStore((s) => s.setSpeed);
  // Grove speed gates: ×2/×4 are renown unlocks. The control shows all three
  // tiers; locked ones render greyed (useGameSpeed clamps any stale setting).
  const unlockedUpgrades = useGameStore((s) => s.unlockedUpgrades);
  const speedCeiling = maxUnlockedSpeed(unlockedUpgrades ?? {});
  const autoEndTurnDelayMs = useSettingsStore((s) => s.autoEndTurnDelayMs);
  const autoBattle = useSettingsStore((s) => s.autoBattle);
  const setAutoBattle = useSettingsStore((s) => s.setAutoBattle);
  const [selectingTarget, setSelectingTarget] = useState(false);
  const [overlayActive, setOverlayActive] = useState(false);
  // A blocking reveal/notice (IrenicusTaunt, UnlockTutorialCard, etc.) is up —
  // freeze every auto-advance timer behind it so the fight doesn't auto-play.
  const blockingModalOpen = useBlockingModalOpen();
  const [shake, setShake] = useState<'hard' | 'soft' | null>(null);
  const [screenFlash, setScreenFlash] = useState<'player-crit' | 'enemy-crit' | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [autoEndNotice, setAutoEndNotice] = useState(false);
  const [pickingItem, setPickingItem] = useState(false);
  const [pickingFavour, setPickingFavour] = useState(false);
  const [pickingCunning, setPickingCunning] = useState(false);
  const [markingTarget, setMarkingTarget] = useState(false);
  const [pickingSpell, setPickingSpell] = useState(false);
  const [castingSpellId, setCastingSpellId] = useState<string | null>(null);
  const bedChoiceRef = useRef<MusicId | null>(null);

  // First-combat coach: a one-time spotlight onboarding for a brand-new soul's
  // very first fight (see CombatCoach). Eligibility is locked in on mount — the
  // overlay writes the seen-flag on dismiss, which would otherwise flip the gate
  // mid-fight. 'done' = inactive/finished; the overlay never renders then.
  const [coachActive] = useState(() =>
    combatIntroEligible({
      hasReincarnated: useMetaStore.getState().hasReincarnated,
      seenTutorials: useMetaStore.getState().seenTutorials,
      classId: character.classId,
      scene,
    }),
  );
  const [coachStep, setCoachStep] = useState<CoachStep | 'done'>('attack');
  // The Wizard opens its first lesson on SPELLS (cast Burning Hands), not Attack —
  // a single focused step that completes the moment it acts. Every other class
  // keeps the Attack → target → abilities flow.
  const castFirst = character.classId === 'wizard';
  function finishCoach() {
    setCoachStep('done');
    useMetaStore.getState().markTutorialSeen(COMBAT_INTRO_TUTORIAL_ID);
  }

  // The Guard hint waits for the first charged blow that is about to land, and stays for that round.
  const [guardUnknown] = useState(() => !useMetaStore.getState().seenTutorials.includes(GUARD_INTRO_TUTORIAL_ID));
  const [guardRound, setGuardRound] = useState<number | null>(null);
  const [guardTold, setGuardTold] = useState(false);
  const blowComing =
    guardUnknown &&
    !autoBattle &&
    !(coachActive && coachStep !== 'done') &&
    isPlayerTurn(state) &&
    canGuard(state, character) &&
    liveMonstersOf(state).some((m) => m.instance.intent?.imminent && m.instance.intent.damageMax !== undefined);
  useEffect(() => {
    if (!blowComing) return;
    setGuardRound((round) => round ?? state.round);
    useMetaStore.getState().markTutorialSeen(GUARD_INTRO_TUTORIAL_ID);
  }, [blowComing, state.round]);

  // The coach teaches the core loop ONCE per soul. Write the seen-flag the
  // moment it's active for this first fight — NOT only on explicit Skip/Dismiss
  // (finishCoach). A player who just plays the fight through (taps Attack, wins)
  // without dismissing would otherwise never set it, so the coach re-appeared on
  // every later fight. coachActive is frozen by the useState initializer above,
  // so marking seen here does not drop THIS fight's coach; later fights read the
  // now-set flag and stay ineligible.
  useEffect(() => {
    if (coachActive) {
      useMetaStore.getState().markTutorialSeen(COMBAT_INTRO_TUTORIAL_ID);
    }
  }, [coachActive]);

  const frameRef = useRef<HTMLDivElement>(null);
  const [{ field, scale: bfScale, crop, wide }, setStage] = useState(() => measureStage(0));
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    const el = frameRef.current;
    if (!el) return;
    const measure = () => setStage(measureStage(el.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const { rolling, shown, settle } = useStagedCombat(character, state);
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  const { at: pointedAt, settled: noteOf, point, leave } = useRest<string>({ rest: 200, linger: 380 });
  const dock = useMemo(() => (wide && panel ? { panel, shown: noteOf, point, leave } : null), [wide, panel, noteOf, point, leave]);
  const aimedAt = foeIn(noteOf);
  const aimedByKey = useRef(false);
  function aim(id: string | null, byKey = false) {
    aimedByKey.current = byKey;
    point(id && FOE + id, byKey);
  }
  // A key press can disable the button it used, and then nothing says the focus left.
  function acted() {
    if (aimedByKey.current) aim(null);
  }
  const aimed = shown.state.combatants.find((c) => c.id === aimedAt);
  const foe = aimed?.kind === 'monster' && aimed.instance.hp.current > 0 ? aimed.instance : null;
  const canPromise = foe !== null && !rolling && !markingTarget && isPlayerTurn(state);
  const forecast = useMemo(
    () => (canPromise && aimedAt ? (castingSpellId ? forecastSpell(character, state, castingSpellId, aimedAt) : forecastAttack(character, state, aimedAt)) : null),
    [canPromise, aimedAt, castingSpellId, character, state],
  );

  useEffect(() => {
    // If the last attack ever clears while the dice are up, nothing would lower
    // the flag that holds the turn timers.
    setOverlayActive(!!state.lastAttack);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.lastAttack?.id]);

  // The blow lands once the die has settled: a critical flashes and shakes the
  // room, a heavy hit only nudges it.
  const landedId = shown.state.lastAttack?.id;
  useEffect(() => {
    const attack = shown.state.lastAttack;
    if (!attack) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (attack.crit) {
      setShake('hard');
      setScreenFlash(attack.attackerKind === 'player' ? 'player-crit' : 'enemy-crit');
      timers.push(setTimeout(() => setShake(null), 460), setTimeout(() => setScreenFlash(null), 220));
    } else if ((attack.damageDealt ?? 0) >= 12) {
      setShake('soft');
      timers.push(setTimeout(() => setShake(null), 300));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landedId]);

  const shownStatus = shown.state.status;
  // Combat music: the theme is picked from the lead foe's id so different
  // creatures feel different, never repeating the previous fight's track, and
  // is locked in for the rest of the fight. Boss rooms draw from the boss pool
  // after a 3s intro sting.
  useEffect(() => {
    if (shownStatus !== 'active') {
      stopMusic();
      return () => {
        stopMusic();
      };
    }

    if (!bedChoiceRef.current) {
      const lead = state.combatants.find((c) => c.kind === 'monster');
      const signal = lead?.instance.defId ?? roomTitle ?? 'combat';
      bedChoiceRef.current = pickCombatMusic(signal, {
        boss: scene === 'boss',
        elite: scene === 'elite',
        chapter,
      });
    }
    const theme = bedChoiceRef.current;

    if (scene === 'boss') {
      playSfx('boss_intro');
      const introTimer = setTimeout(() => {
        playMusic(theme);
      }, 2800);
      return () => {
        clearTimeout(introTimer);
        stopMusic();
      };
    }

    playMusic(theme);
    return () => {
      stopMusic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownStatus, scene]);

  // Victory / death sting on combat resolution.
  useEffect(() => {
    if (shownStatus === 'player-victory') {
      playSfx('victory_sting');
    } else if (shownStatus === 'player-defeat') {
      playSfx('death_sting');
      // Snapshot the moment of death for the postmortem screen. Has to run
      // BEFORE the DelveScreen tears combat down via failDelve(); doing it
      // here in CombatScreen guarantees lastAttack/lastSave are still live.
      const snapshot = buildPostmortem(state, character);
      useGameStore.getState().setPostmortem(snapshot);
      if (snapshot.killerDefId) {
        useGameStore
          .getState()
          .recordPlayerKilledBy(snapshot.killerDefId, snapshot.attackName);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownStatus]);

  // The engine sounds hits and deaths as it resolves them. When that roll put a
  // die on the table, those sounds wait for it; the swing itself doesn't.
  function struck<T extends { state: CombatState }>(before: CombatState, act: () => T): T {
    return withHeldSfx(act, (r) =>
      r.state.lastAttack?.id !== before.lastAttack?.id ? DIE_SETTLE_MS / speed : 0,
    );
  }

  // Enemy turns play by themselves: a beat, the swing, time to read it. `finishEnemyStep`
  // holds what is still to come this turn, so hurrying can never make a foe act twice.
  useEffect(() => {
    if (state.status !== 'active') return;
    if (blockingModalOpen) return;
    if (isPlayerTurn(state)) return;
    const currentId = state.turnOrder[state.currentTurnIndex];
    const crowd = state.combatants.filter((c) => c.kind === 'monster' && c.instance.hp.current > 0).length > 2 ? CROWD_PACE : 1;
    let timer = 0;

    const strike = () => {
      const roller = getActiveRoller();
      // Read latest character from the store — the closure-captured `character`
      // is from when the effect last fired (currentTurnIndex change), which is
      // stale if anything updated character between effect-fire and this timer.
      const latestChar = useGameStore.getState().character;
      const latestState = useGameStore.getState().combat;
      if (!latestChar || !latestState) return;
      const result = struck(latestState, () => monsterAttack({ roller, character: latestChar, state: latestState }, currentId));
      setCharacter(result.character);
      setCombat(result.state);
      schedule(advance, ENEMY_READ_MS / crowd);
    };
    const advance = () => {
      finishEnemyStep.current = null;
      const latest = useGameStore.getState().combat;
      if (!latest || latest.status !== 'active') return;
      const latestChar = useGameStore.getState().character;
      if (!latestChar) return;
      const result = endTurn(latest, latestChar);
      setCharacter(result.character);
      setCombat(result.state);
    };
    const schedule = (step: () => void, ms: number) => {
      window.clearTimeout(timer);
      const run = () => {
        window.clearTimeout(timer);
        step();
      };
      timer = window.setTimeout(run, ms / paceRef.current);
      finishEnemyStep.current = run;
    };
    schedule(strike, ENEMY_LEAD_MS / crowd);

    return () => {
      window.clearTimeout(timer);
      finishEnemyStep.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentTurnIndex, state.status, blockingModalOpen]);

  /** Click the field while the enemies act: this step ends now and the rest of the round runs fast. */
  function hurryEnemies() {
    if (state.status !== 'active' || isPlayerTurn(state)) return;
    setHurriedRound(state.round);
    paceRef.current = speed * HURRY;
    finishEnemyStep.current?.();
  }

  // Auto-end the player's turn when their action and any usable bonus are spent.
  // Disabled while Auto-Battle drives the turn — that loop ends the turn itself.
  // Pulled out of the dep array below (a plain value the exhaustive-deps check
  // can track): 2nd-level slots gate the druid's bonus-action Entangle hold.
  const secondLevelSlots = character.resources.spellSlots?.[2];
  useEffect(() => {
    if (autoBattle) return;
    if (state.status !== 'active') return;
    if (!isPlayerTurn(state)) return;
    if (overlayActive) return;
    if (blockingModalOpen) return;
    // Still something to spend — an unused action, or a class bonus/resource
    // worth holding for (Second Wind, Action Surge, Cunning Action, Rage,
    // Hunter's Mark, a Monk's queued Flurry / usable Ki)? Hold the turn. Every
    // class's hold lives in this one predicate.
    if (hasRemainingTurnPlay(character, state)) return;
    // Don't auto-end mid-spell-pick — the player may have a cantrip queued
    // even after a slot-spell. The Spells modal flow short-circuits this.
    if (pickingSpell || castingSpellId) return;
    setAutoEndNotice(true);
    const t = setTimeout(() => {
      setAutoEndNotice(false);
      const latest = useGameStore.getState().combat;
      if (!latest) return;
      const latestChar = useGameStore.getState().character;
      if (!latestChar) return;
      const result = endTurn(latest, latestChar);
      setCharacter(result.character);
      setCombat(result.state);
    }, autoEndTurnDelayMs / speed);

    return () => {
      clearTimeout(t);
      setAutoEndNotice(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    character.actionEconomy.actionUsed,
    character.actionEconomy.bonusActionUsed,
    character.resources.secondWindAvailable,
    character.resources.secondWindBonusRemaining,
    character.resources.actionSurgeRemaining,
    character.resources.cunningActionUsesRemaining,
    character.resources.rageRoundsRemaining,
    character.resources.kiPointsRemaining,
    // 2nd-level slots gate the druid's bonus-action Entangle hold below; re-run
    // when one is spent so the turn auto-ends once Roots is no longer castable.
    secondLevelSlots,
    character.flurryStrikesRemaining,
    character.hp.current,
    state.currentTurnIndex,
    overlayActive,
    blockingModalOpen,
    autoBattle,
    // Re-run when the spell flow opens/closes so the mid-spell-pick guard above
    // actually cancels a pending auto-end instead of letting it fire under the
    // open picker.
    pickingSpell,
    castingSpellId,
  ]);

  // If AUTO is engaged while a manual enemy-target pick is still open (player
  // tapped Attack or chose a spell, then flipped AUTO), cancel the pick so the
  // AUTO loop, which waits on an open pick, takes over and chooses its own.
  useEffect(() => {
    if (!autoBattle) return;
    if (selectingTarget) setSelectingTarget(false);
    if (markingTarget) setMarkingTarget(false);
    if (castingSpellId) setCastingSpellId(null);
  }, [autoBattle, selectingTarget, markingTarget, castingSpellId]);

  useEscape(() => {
    cancelTargeting();
    document.querySelector<HTMLElement>('.move-attack')?.focus();
  }, selectingTarget);

  // Auto-Battle: when on, the shared action policy plays the player's turn one
  // timed step at a time (paced by the speed multiplier so 2× + AUTO fast-
  // forwards). The player can toggle it off any turn to resume manual control.
  // Reads fresh state/character from the store inside the timer so it never
  // dispatches against a stale closure, and bails on any open picker/overlay
  // so manual flows aren't interrupted.
  useEffect(() => {
    if (!autoBattle) return;
    if (state.status !== 'active') return;
    if (!isPlayerTurn(state)) return;
    if (overlayActive) return;
    if (blockingModalOpen) return;
    if (
      selectingTarget ||
      markingTarget ||
      pickingItem ||
      pickingFavour ||
      pickingCunning ||
      pickingSpell ||
      castingSpellId ||
      confirmAbandon
    ) {
      return;
    }

    const stepDelay = 600 / speed;
    const t = setTimeout(() => {
      if (!useSettingsStore.getState().autoBattle) return;
      const latestState = useGameStore.getState().combat;
      const latestChar = useGameStore.getState().character;
      if (!latestState || !latestChar) return;
      if (latestState.status !== 'active' || !isPlayerTurn(latestState)) return;

      const action = chooseCombatAction(latestState, latestChar);
      if (action.kind === 'end-turn') {
        const r = endTurn(latestState, latestChar);
        setCharacter(r.character);
        setCombat(r.state);
        return;
      }
      const roller = getActiveRoller();
      const r = struck(latestState, () =>
        applyPlannedAction({ roller, state: latestState, character: latestChar }, action),
      );
      // Engine refused the action (no-op) — end the turn rather than stall.
      if (r.state === latestState && r.character === latestChar) {
        const e = endTurn(latestState, latestChar);
        setCharacter(e.character);
        setCombat(e.state);
        return;
      }
      if (action.kind === 'item' || action.kind === 'second-wind') {
        playSfx('heal_chime');
      }
      setCharacter(r.character);
      setCombat(r.state);
    }, stepDelay);

    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    autoBattle,
    state,
    character,
    overlayActive,
    blockingModalOpen,
    selectingTarget,
    markingTarget,
    pickingItem,
    pickingFavour,
    pickingCunning,
    pickingSpell,
    castingSpellId,
    confirmAbandon,
    speed,
  ]);

  /** Whoever an attack goes to without asking: the ranger's quarry, or the last one standing. */
  function obviousTarget(): string | null {
    const alive = liveMonstersOf(state);
    if (character.classId === 'ranger' && alive.some((c) => c.id === state.huntersMarkTargetId)) return state.huntersMarkTargetId!;
    return alive.length === 1 ? alive[0].id : null;
  }

  function handleAttackClick() {
    setCastingSpellId(null);
    setMarkingTarget(false);
    if (liveMonstersOf(state).length === 0) return;
    const target = obviousTarget();
    if (target) {
      doAttack(target);
    } else {
      // Coach: tapping Attack with multiple foes opens target-selection. (The
      // Wizard's lesson is to CAST, not swing — its coach doesn't ride this path.)
      if (coachActive && coachStep === 'attack' && !castFirst) setCoachStep('target');
      setSelectingTarget(true);
    }
  }

  function handleTargetPicked(targetId: string) {
    if (castingSpellId) doCastSpell(castingSpellId, targetId);
    else if (markingTarget) doHuntersMark(targetId);
    else doAttack(targetId);
  }

  function doAttack(targetId: string) {
    const roller = getActiveRoller();
    // The shared dispatch pick (same read as the bot's actionPolicy): a
    // transformed body — dragon form OR a wild-shaped druid — strikes with its
    // natural claws, a bare-handed monk with its Martial Arts die, anyone else
    // with the equipped main-hand.
    const weaponId = attackWeaponId(character);
    if (!weaponId) return;
    const result = struck(state, () => playerAttack({ roller, character, state }, targetId, weaponId));
    acted();
    setSelectingTarget(false);
    setCharacter(result.character);
    setCombat(result.state);
    // Coach: the swing has landed — point the player at their class actions. The
    // Wizard's lesson was to cast, so a weapon swing instead just completes it.
    if (coachActive && (coachStep === 'attack' || coachStep === 'target')) {
      if (castFirst) finishCoach();
      else setCoachStep('abilities');
    }
  }

  function handleSpellPicked(spellId: string) {
    const spell = getSpell(spellId);
    setPickingSpell(false);
    const aliveMonsters = state.combatants.filter(
      (c) => c.kind === 'monster' && c.instance.hp.current > 0,
    );
    if (spell.target === 'single' && aliveMonsters.length > 1) {
      // Need a target pick.
      setMarkingTarget(false);
      setCastingSpellId(spellId);
      setSelectingTarget(true);
      return;
    }
    const targetId =
      spell.target !== 'self' && aliveMonsters[0]
        ? aliveMonsters[0].id
        : undefined;
    doCastSpell(spellId, targetId);
  }

  function doCastSpell(spellId: string, targetId?: string) {
    const roller = getActiveRoller();
    const result = struck(state, () => castSpell({ roller, character, state, spellId, targetId }));
    acted();
    cancelTargeting();
    setCharacter(result.character);
    if (result.cast) setCombat(result.state);
    // Coach: the Wizard's first lesson is to cast — once a spell lands, it's done.
    if (result.cast && coachActive && castFirst && coachStep === 'attack') finishCoach();
  }

  // Druid Wild Shape: a one-tap bonus-action shift into the beast form (temp-HP
  // cushion + claws) straight from the ActionBar. Self-targeted, so it clears any
  // in-progress target pick like the other self actions.
  function handleWildShape() {
    cancelTargeting();
    const result = useWildShape({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleEndTurn() {
    cancelTargeting();
    const result = endTurn(state, character);
    setCharacter(result.character);
    setCombat(result.state);
  }

  // Self-only actions (Rage, Second Wind, etc.) resolve on the caster, so they
  // must clear any in-progress target pick. Activating one while the "Select a
  // target" prompt is up would otherwise leave the battlefield stuck in
  // targeting mode.
  function cancelTargeting() {
    setSelectingTarget(false);
    setMarkingTarget(false);
    setCastingSpellId(null);
    if (coachStep === 'target') setCoachStep('attack');
  }

  function handleGuard() {
    cancelTargeting();
    const result = guard({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleSecondWind() {
    cancelTargeting();
    const roller = getActiveRoller();
    const result = useSecondWind({ roller, character, state });
    playSfx('heal_chime');
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleActionSurge() {
    cancelTargeting();
    const result = useActionSurge({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleCunningAction(choice: CunningActionChoice) {
    cancelTargeting();
    const result = useCunningAction({ character, state, choice });
    setPickingCunning(false);
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleMartialOffense() {
    cancelTargeting();
    const result = useMartialOffense({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleMartialDefense() {
    cancelTargeting();
    const result = useMartialDefense({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleRage() {
    cancelTargeting();
    const result = useRage({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleMartialDisrupt() {
    cancelTargeting();
    const result = useMartialDisrupt({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleFlurry() {
    cancelTargeting();
    const result = useFlurryOfBlows({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handlePatientDefense() {
    cancelTargeting();
    const result = usePatientDefense({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleStunningStrike() {
    cancelTargeting();
    const result = useStunningStrike({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleElementalBurst() {
    cancelTargeting();
    const result = useElementalBurst({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleBardSong(songId: BardSongId) {
    cancelTargeting();
    const result = startBardSong({ character, state }, songId);
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleLayOnHands() {
    cancelTargeting();
    const result = useLayOnHands({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleDivineSmite() {
    cancelTargeting();
    const result = useDivineSmite({ character, state });
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleHuntersMarkClick() {
    const aliveMonsters = state.combatants.filter(
      (c) => c.kind === 'monster' && c.instance.hp.current > 0,
    );
    if (aliveMonsters.length === 0) return;
    if (aliveMonsters.length === 1) {
      doHuntersMark(aliveMonsters[0].id);
    } else {
      setCastingSpellId(null);
      setMarkingTarget(true);
      setSelectingTarget(true);
    }
  }

  function doHuntersMark(targetId: string) {
    const result = useHuntersMark({ character, state, targetId });
    setMarkingTarget(false);
    setSelectingTarget(false);
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleUseItem(inventoryIndex: number) {
    const roller = getActiveRoller();
    const result = useConsumable({ roller, character, state }, inventoryIndex);
    playSfx('heal_chime');
    setPickingItem(false);
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleFavour(who: string) {
    const result = struck(state, () => callFavour({ character, state }, who));
    playSfx('buff_surge');
    setPickingFavour(false);
    setCharacter(result.character);
    setCombat(result.state);
  }

  function handleToggleShieldAutoFire() {
    const current = character.resources.shieldAutoFire !== false;
    setCharacter({ ...character, resources: { ...character.resources, shieldAutoFire: !current } });
  }

  function handleContinue() {
    onCombatResolved(state.status === 'player-victory' ? 'victory' : 'defeat');
  }

  const isResolved = shownStatus !== 'active';
  const won = shownStatus === 'player-victory';
  const lastAttack = state.lastAttack;
  const batch = state.attackEvents;
  const rolls =
    lastAttack && batch?.some((e) => e.id === lastAttack.id) ? batch.slice(-4) : lastAttack ? [lastAttack] : [];
  const prompt = selectingTarget
    ? markingTarget
      ? t('combat.screen.selectQuarry')
      : t('combat.screen.selectTarget')
    : character.conditions.some((c) => c.name === 'paralyzed')
      ? t('combat.screen.paralyzedBanner')
      : autoEndNotice
        ? t('combat.screen.autoEndNotice')
        : null;

  const spell = castingSpellId ? getSpell(castingSpellId) : null;
  const weaponId = attackWeaponId(character);
  const means = spell ? tc('spells', spell.id, 'name', spell.name) : weaponId ? tc('items', weaponId, 'name', getItem(weaponId).name) : undefined;

  const screen = (
    <div className="combat-screen animate-room-enter" data-title={roomTitle}>
      {screenFlash && (
        <div
          className="fixed inset-0 pointer-events-none z-30 animate-screen-flash"
          style={{ backgroundColor: screenFlash === 'player-crit' ? 'rgba(244, 167, 66, 0.5)' : 'rgba(200, 51, 46, 0.6)' }}
        />
      )}
      <div ref={frameRef} className="stage-frame">
        <div
          onClick={hurryEnemies}
          className={`combat-stage ${shake === 'hard' ? 'animate-shake' : shake === 'soft' ? 'animate-shake-soft' : ''}`}
          style={{ width: field * bfScale, height: (FIELD_HEIGHT - crop) * bfScale, ['--bf-scale' as string]: bfScale, ['--stage-w' as string]: `${field * bfScale}px`, ['--crop' as string]: `${crop}px` }}
        >
          <div style={{ ...boardPixels(bfScale), width: field, height: FIELD_HEIGHT, marginTop: -crop * bfScale, transform: `scale(${bfScale})`, transformOrigin: 'top left' }}>
            <Battlefield
              character={shown.character}
              state={shown.state}
              scene={scene}
              chapter={chapter}
              width={field}
              scale={bfScale}
              selectingTarget={selectingTarget && !rolling}
              onSelectTarget={handleTargetPicked}
              pointedAt={foeIn(pointedAt)}
              aim={foe && aimedAt ? { id: aimedAt, left: forecast && forecast.damage[1] > 0 ? forecast.left : undefined } : undefined}
              onAim={aim}
            />
          </div>

          <header className="combat-top">
            <div className="min-w-0">
              <h1 className="font-display text-xl text-[var(--color-accent-amber)] truncate">{roomTitle ?? t('combat.screen.encounter')}</h1>
              <p className="text-[var(--color-text-primary)] text-sm">{roomLabel ?? t('combat.screen.round', { n: shown.state.round })}</p>
              {twist && (
                <Tip className="combat-twist" content={tc('twists', twist.id, 'flavorText', twist.flavorText)}>
                  <Icon name="death" />
                  {tc('twists', twist.id, 'telegraph', twist.telegraph)}
                </Tip>
              )}
            </div>
            <TurnOrderTracker state={shown.state} character={shown.character} />
            <div className="flex items-start justify-end gap-1.5">
              {([1, 2, 4] as const).map((mult) => {
                const locked = mult > speedCeiling;
                return (
                  <Tip key={mult} mode="wrap" content={locked ? t('combat.screen.speedLocked') : t('combat.screen.speedSet', { n: mult })}>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => setSpeed(mult)}
                      aria-pressed={speed === mult}
                      className={`stage-btn ${speed === mult ? 'stage-btn-on' : ''}`}
                    >
                      {mult}×
                    </button>
                  </Tip>
                );
              })}
              <Tip mode="wrap" className="ml-2" content={autoBattle ? t('combat.screen.autoOn') : t('combat.screen.autoOff')}>
                <button
                  type="button"
                  onClick={() => setAutoBattle(!autoBattle)}
                  aria-pressed={autoBattle}
                  className={`stage-btn ${autoBattle ? 'stage-btn-on' : ''}`}
                >
                  {t('combat.screen.auto')}
                </button>
              </Tip>
              <SoulLedger className="stage-btn stage-btn-icon" />
              {onAbandon && (
                <button type="button" onClick={() => setConfirmAbandon(true)} className="stage-btn">
                  {t('combat.screen.abandon')}
                </button>
              )}
            </div>
          </header>

          {overlayActive && lastAttack && (
            <DiceRollOverlay key={lastAttack.id} rolls={rolls} speed={speed} onSettle={settle} onDismiss={() => setOverlayActive(false)} />
          )}
          {prompt && !isResolved && !overlayActive && <div className="combat-prompt">{prompt}</div>}

          {isResolved && !overlayActive && (
            <div className="combat-verdict animate-pop-in">
              <div className={`font-display text-4xl ${won ? 'text-[var(--color-accent-amber)]' : 'text-[var(--color-accent-blood)]'}`}>
                {won ? t('combat.screen.victory') : t('combat.screen.fallen')}
              </div>
              <Button variant="primary" size="lg" onClick={handleContinue}>
                {won ? t('combat.screen.continueDeeper') : t('combat.screen.wakeAtGrove')}
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="combat-deck" style={{ maxWidth: Math.max(field * bfScale, 1240) }}>
        <CombatHUD character={shown.character} state={shown.state} onToggleShieldAutoFire={handleToggleShieldAutoFire} />
        <fieldset className="combat-actions" disabled={rolling || isResolved}>
          <ActionBar
            character={character}
            state={state}
            onGuard={handleGuard}
            onAttack={handleAttackClick}
            onAimAttack={(on, byKey) => aim(on ? obviousTarget() : null, byKey)}
            aiming={wide && obviousTarget() !== null}
            onSecondWind={handleSecondWind}
            onActionSurge={handleActionSurge}
            onMartialOffense={handleMartialOffense}
            onMartialDefense={handleMartialDefense}
            onMartialDisrupt={handleMartialDisrupt}
            onCunningAction={() => setPickingCunning(true)}
            onRage={handleRage}
            onFlurry={handleFlurry}
            onPatientDefense={handlePatientDefense}
            onStunningStrike={handleStunningStrike}
            onElementalBurst={handleElementalBurst}
            onBardSong={handleBardSong}
            onLayOnHands={handleLayOnHands}
            onDivineSmite={handleDivineSmite}
            onHuntersMark={handleHuntersMarkClick}
            onWildShape={handleWildShape}
            onSpells={() => setPickingSpell(true)}
            onUseItem={() => setPickingItem(true)}
            onFavour={() => setPickingFavour(true)}
            onEndTurn={handleEndTurn}
          />
        </fieldset>
        <div className="combat-side">
          <CombatLog entries={shown.state.log} caption={caption} />
          {wide && foe && (
            <div className="combat-detail">
              <FoeNote key={foe.id} foe={foe} means={means} forecast={forecast} />
            </div>
          )}
          <div ref={setPanel} className="combat-dock" />
        </div>
      </div>

      {pickingFavour && <FavourPicker favours={state.favours ?? []} onPick={handleFavour} onCancel={() => setPickingFavour(false)} />}

      {pickingItem && (
        <ItemPicker
          character={character}
          onPick={handleUseItem}
          onCancel={() => setPickingItem(false)}
        />
      )}

      {pickingCunning && (
        <CunningActionPicker
          onPick={handleCunningAction}
          onCancel={() => setPickingCunning(false)}
        />
      )}

      {pickingSpell && (
        <SpellPicker
          character={character}
          onPick={handleSpellPicked}
          onCancel={() => setPickingSpell(false)}
        />
      )}

      {confirmAbandon && (
        <Modal
          title={t('ui.map.abandonTitle')}
          icon="abandon"
          size="sm"
          tone="blood"
          onClose={() => setConfirmAbandon(false)}
          footer={
            <>
              <Button onClick={() => setConfirmAbandon(false)}>{t('combat.screen.stay')}</Button>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirmAbandon(false);
                  onAbandon?.();
                }}
              >
                {t('ui.map.abandonConfirm')}
              </Button>
            </>
          }
        >
          <p>{t('combat.screen.abandonBody')}</p>
        </Modal>
      )}

      {/* First-combat coach (one-time, brand-new soul). It waits for a turn with
          something left to spend, so it never lights a dead control or holds up
          a finished turn: a swing that ends the turn leaves the class moves for
          the next one. Held behind any blocking dialogue (lore beat /
          taunt) so the coach never co-renders with one — the real sequencing
          (DelveScreen holds the fight behind a dialogue) means combat usually
          isn't even built yet, but this is the backstop. */}
      {coachActive &&
        coachStep !== 'done' &&
        !isResolved &&
        !blockingModalOpen &&
        !pickingSpell &&
        !autoBattle &&
        !overlayActive &&
        isPlayerTurn(state) &&
        hasRemainingTurnPlay(character, state) && (
          <CombatCoach
            step={coachStep}
            castFirst={castFirst}
            onSkip={finishCoach}
            onDismiss={finishCoach}
          />
        )}
      {blowComing && guardRound === state.round && !guardTold && !blockingModalOpen && !pickingSpell && !overlayActive && (
        <CoachMark selector='[data-tutorial="guard"]' text={t('combat.coach.guard')} label={t('combat.coach.tutorialLabel')}>
          <Button variant="primary" onClick={() => setGuardTold(true)}>
            {t('combat.coach.gotIt')}
          </Button>
        </CoachMark>
      )}
    </div>
  );
  return <TipDock.Provider value={dock}>{screen}</TipDock.Provider>;
}
