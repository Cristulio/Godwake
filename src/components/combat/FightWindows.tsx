import { isPlayerTurn, hasRemainingTurnPlay } from '../../engine/combat';
import { FavourPicker } from './FavourPicker';
import { ItemPicker } from './ItemPicker';
import { CunningActionPicker } from './CunningActionPicker';
import { SpellPicker } from './SpellPicker';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { CoachMark } from '../ui/CoachMark';
import { CombatCoach } from './CombatCoach';

import type { Fight } from './useFight';

/** Whatever opens over a fight: the pickers, the way out and the first lessons. */
export function FightWindows({ fight, onAbandon, deckHasSpells }: { fight: Fight; onAbandon?: () => void; deckHasSpells?: boolean }) {
  const {
    character, state, t, autoBattle, overlayActive, blockingModalOpen, confirmAbandon, setConfirmAbandon, pickingItem, setPickingItem, pickingFavour,
    setPickingFavour, pickingCunning, setPickingCunning, pickingSpell, setPickingSpell, coachActive, coachStep, castFirst, finishCoach, guardRound,
    guardTold, setGuardTold, blowComing, waiting, handleSpellPicked, handleCunningAction, handleUseItem, handleFavour, isResolved,
  } = fight;
  return (
    <>
      {pickingFavour && <FavourPicker favours={state.favours ?? []} onPick={handleFavour} onCancel={() => setPickingFavour(false)} />}

      {pickingItem && (
        <ItemPicker
          state={state}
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

      {pickingSpell && !deckHasSpells && (
        <SpellPicker
          character={character}
          state={state}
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
        !waiting &&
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
      {blowComing && guardRound === state.round && !guardTold && !waiting && !blockingModalOpen && !pickingSpell && !overlayActive && (
        <CoachMark selector='[data-tutorial="guard"]' text={t('combat.coach.guard')} label={t('combat.coach.tutorialLabel')}>
          <Button variant="primary" onClick={() => setGuardTold(true)}>
            {t('combat.coach.gotIt')}
          </Button>
        </CoachMark>
      )}
    </>
  );
}
