import { useState } from 'react';
import { DiceRollOverlay } from '../combat/DiceRollOverlay';
import { CombatLog } from '../combat/CombatLog';
import { FightWindows } from '../combat/FightWindows';
import { useFight, type FightProps } from '../combat/useFight';
import { SoulLedger } from '../delve/SoulLedger';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { TipDock } from '../ui/tipDock';
import { useEscape } from '../ui/useEscape';
import { FightDeck } from './FightDeck';
import { FightStage } from './FightStage';
import './fight.css';

/** A fight with the room filling the window: light, bodies and blows above, one key per action below. */
export function FightScreen(props: FightProps) {
  const { roomTitle, caption, roomLabel, scene = 'combat', chapter = 0, onAbandon } = props;
  const fight = useFight(props, true);
  const { t, tc, twist, shown, speed, setSpeed, speedCeiling, autoBattle, setAutoBattle, dock, overlayActive, setOverlayActive, lastAttack, rolls, settle, prompt, isResolved, won, handleContinue, setConfirmAbandon } = fight;
  const [log, setLog] = useState(false);
  useEscape(() => setLog(false), log);
  const turn = shown.state.turnOrder[shown.state.currentTurnIndex];

  return (
    <TipDock.Provider value={dock}>
      <div className="fight" data-title={roomTitle}>
        <FightStage fight={fight} scene={scene} chapter={chapter} />
        <header className="fight-top">
          <div className="min-w-0">
            <h1>{roomTitle ?? t('combat.screen.encounter')}</h1>
            <p>{roomLabel ?? t('combat.screen.round', { n: shown.state.round })}</p>
            {twist && <Tip className="combat-twist" content={tc('twists', twist.id, 'flavorText', twist.flavorText)}><Icon name="death" />{tc('twists', twist.id, 'telegraph', twist.telegraph)}</Tip>}
          </div>
          <ol className="fight-turns" aria-label={t('combat.turnOrder')}>
            {shown.state.turnOrder.map((id) => {
              const who = shown.state.combatants.find((c) => c.id === id);
              if (id !== 'player' && (who?.kind !== 'monster' || who.instance.hp.current <= 0)) return null;
              return <li key={id} aria-current={id === turn || undefined}>{who?.kind === 'monster' ? who.instance.displayName : shown.character.name}</li>;
            })}
          </ol>
          <div className="fight-menu">
            <button type="button" className="stage-btn" aria-pressed={log} onClick={() => setLog(!log)}>{t('fight.log')}</button>
            <button type="button" className={`stage-btn ${autoBattle ? 'stage-btn-on' : ''}`} aria-pressed={autoBattle} onClick={() => setAutoBattle(!autoBattle)}>{t('combat.screen.auto')}</button>
            <button type="button" className="stage-btn" disabled={speedCeiling < 2} onClick={() => setSpeed(speed >= speedCeiling ? 1 : ((speed * 2) as 1 | 2 | 4))}>{speed}×</button>
            <SoulLedger className="stage-btn stage-btn-icon" />
            {onAbandon && <button type="button" className="stage-btn" onClick={() => setConfirmAbandon(true)}>{t('combat.screen.abandon')}</button>}
          </div>
        </header>
        {log && <div className="fight-log"><CombatLog entries={shown.state.log} caption={caption} /></div>}
        {overlayActive && lastAttack && <DiceRollOverlay key={lastAttack.id} rolls={rolls} speed={speed} onSettle={settle} onDismiss={() => setOverlayActive(false)} />}
        {prompt && !isResolved && !overlayActive && <div className="combat-prompt">{prompt}</div>}
        {isResolved && !overlayActive && (
          <div className="combat-verdict animate-pop-in">
            <div className={`font-display text-4xl ${won ? 'text-[var(--color-accent-amber)]' : 'text-[var(--color-accent-blood)]'}`}>{won ? t('combat.screen.victory') : t('combat.screen.fallen')}</div>
            <Button variant="primary" size="lg" onClick={handleContinue}>{won ? t('combat.screen.continueDeeper') : t('combat.screen.wakeAtGrove')}</Button>
          </div>
        )}
        <FightDeck fight={fight} caption={caption} />
        <FightWindows fight={fight} onAbandon={onAbandon} deckHasSpells />
      </div>
    </TipDock.Provider>
  );
}
