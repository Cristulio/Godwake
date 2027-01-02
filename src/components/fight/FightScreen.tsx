import { useState } from 'react';
import { DiceRollOverlay } from '../combat/DiceRollOverlay';
import { FightWindows } from '../combat/FightWindows';
import { useFight, type FightProps } from '../combat/useFight';
import { SoulLedger } from '../delve/SoulLedger';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { FightDeck } from './FightDeck';
import { FightLog } from './FightLog';
import { FightStage } from './FightStage';
import './fight.css';

/** A fight with the room filling the window: the hero's moves on the left, what has happened on the right, and light, bodies and blows between them. */
export function FightScreen(props: FightProps) {
  const { roomTitle, caption, roomLabel, scene = 'combat', chapter = 0, onAbandon } = props;
  const fight = useFight(props, { wide: true, staged: true });
  const { t, tc, twist, drawn, shown, speed, setSpeed, speedCeiling, autoBattle, setAutoBattle, prompt, overlayActive, setOverlayActive, lastAttack, rolls, settle, isResolved, won, handleContinue, setConfirmAbandon } = fight;
  const [low, setLow] = useState(false);
  const turn = shown.state.combatants.find((c) => c.id === shown.state.turnOrder[shown.state.currentTurnIndex]);
  const over = shown.state.status !== 'active';
  const foe = turn?.kind === 'monster' && !isResolved ? turn.instance.displayName : null;

  return (
    <div className={`fight ${low ? 'fight-low' : ''}`} data-title={roomTitle}>
      <FightStage fight={fight} scene={scene} chapter={chapter} onLow={setLow} onCardLost={props.onCardLost} />
      <header className="fight-top">
        <div className="min-w-0">
          <h1>{roomTitle ?? t('combat.screen.encounter')}</h1>
          <p>{roomLabel ?? t('combat.screen.round', { n: shown.state.round })}</p>
          {twist && <Tip className="combat-twist" content={tc('twists', twist.id, 'flavorText', twist.flavorText)}><Icon name="death" />{tc('twists', twist.id, 'telegraph', twist.telegraph)}</Tip>}
        </div>
        <p className={`fight-turn ${foe ? 'fight-turn-foe' : ''}`} hidden={over || !drawn} aria-live="polite">{foe ? t('fight.turnTheirs', { name: foe }) : (prompt ?? t('fight.turnMine'))}</p>
        <div className="fight-menu">
          <button type="button" className={`stage-btn ${autoBattle ? 'stage-btn-on' : ''}`} aria-pressed={autoBattle} onClick={() => setAutoBattle(!autoBattle)}>{t('combat.screen.auto')}</button>
          {speedCeiling > 1 && <button type="button" className="stage-btn" onClick={() => setSpeed(speed >= speedCeiling ? 1 : ((speed * 2) as 1 | 2 | 4))}>{speed}×</button>}
          <SoulLedger className="stage-btn stage-btn-icon" />
          {onAbandon && <button type="button" className="stage-btn" onClick={() => setConfirmAbandon(true)}>{t('combat.screen.abandon')}</button>}
        </div>
      </header>
      <FightLog state={shown.state} caption={caption} low={low} />
      {overlayActive && lastAttack && <DiceRollOverlay key={lastAttack.id} rolls={rolls} speed={speed} onSettle={settle} onDismiss={() => setOverlayActive(false)} />}
      {isResolved && !overlayActive && !(won && props.leavesOnWin) && (
        <div className="combat-verdict animate-pop-in">
          <div className={`font-display text-4xl ${won ? 'text-[var(--color-accent-amber)]' : 'text-[var(--color-accent-blood)]'}`}>{won ? t('combat.screen.victory') : t('combat.screen.fallen')}</div>
          <Button variant="primary" size="lg" onClick={handleContinue}>{won ? t('combat.screen.continueDeeper') : t('combat.screen.wakeAtGrove')}</Button>
        </div>
      )}
      <FightDeck fight={fight} />
      <FightWindows fight={fight} onAbandon={onAbandon} deckHasSpells />
    </div>
  );
}
