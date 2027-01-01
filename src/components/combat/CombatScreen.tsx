import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { CombatLog } from './CombatLog';
import { ActionBar } from './ActionBar';
import { CombatHUD } from './CombatHUD';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { TipDock } from '../ui/tipDock';
import { FoeNote } from './FoeNote';
import { SoulLedger } from '../delve/SoulLedger';
import { DiceRollOverlay } from './DiceRollOverlay';
import { Battlefield } from './Battlefield';
import { pageSize, screenRatio, wholePixel } from '../ui/pixels';
import { FIELD_HEIGHT, compactStageSize, stageSize, type StageSize } from './battlefieldLayout';
import { TurnOrderTracker } from './TurnOrderTracker';

import { useFight, foeIn, type FightProps } from './useFight';
import { FightWindows } from './FightWindows';

const DESKTOP = '(min-width: 1024px)';

function measureStage(width: number): StageSize & { wide: boolean } {
  const wide = window.matchMedia?.(DESKTOP).matches ?? false;
  return { wide, ...(wide ? stageSize(width, pageSize().height, screenRatio()) : compactStageSize(width)) };
}

/** On the board, lengths are enlarged by the stage, so whole pixels need their own sizes. */
function boardPixels(scale: number): CSSProperties {
  const ratio = screenRatio() * scale;
  const size = (n: number) => `${wholePixel(n, ratio)}px`;
  return { '--dp': `${1 / ratio}px`, '--px1': size(1), '--px2': size(2), '--px3': size(3), '--px4': size(4) } as CSSProperties;
}

export function CombatScreen(props: FightProps) {
  const { roomTitle, caption, roomLabel, scene = 'combat', chapter = 0, onAbandon } = props;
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

  const fight = useFight(props, { wide });
  const {
    character, state, t, tc, twist, speed, setSpeed, speedCeiling, autoBattle, setAutoBattle, selectingTarget, overlayActive, setOverlayActive, shake,
    screenFlash, setConfirmAbandon, setPickingItem, setPickingFavour, setPickingCunning, setPickingSpell, raise, waiting, shown, settle, setPanel, pointedAt,
    dock, aimedAt, aim, foe, forecast, hurryEnemies, obviousTarget, handleAttackClick, handleTargetPicked, handleWildShape, handleEndTurn,
    handleGuard, handleSecondWind, handleActionSurge, handleMartialOffense, handleMartialDefense, handleRage, handleMartialDisrupt, handleFlurry,
    handlePatientDefense, handleStunningStrike, handleElementalBurst, handleBardSong, handleLayOnHands, handleDivineSmite, handleHuntersMarkClick,
    handleToggleShieldAutoFire, handleContinue, isResolved, won, lastAttack, rolls, prompt, means,
  } = fight;

  // Who fights is a picture inside a drawing, which doesn't say when it has arrived: the same file, asked for again, does.
  useEffect(() => {
    const files = [...frameRef.current!.querySelectorAll('.scene-plate > img, image')].map((e) => {
      const file = new Image();
      file.src = e.getAttribute('src') ?? e.getAttribute('href')!;
      return file;
    });
    const late = files.filter((f) => !f.complete);
    if (!late.length) raise();
    else void Promise.allSettled(late.map((f) => f.decode())).then(raise);
  }, [raise]);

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
              selectingTarget={selectingTarget && !waiting}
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

          {isResolved && !won && !overlayActive && (
            <div className="combat-verdict animate-pop-in">
              <div className="font-display text-4xl text-[var(--color-accent-blood)]">{t('combat.screen.fallen')}</div>
              <Button variant="primary" size="lg" onClick={handleContinue}>
                {t('combat.screen.wakeAtGrove')}
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="combat-deck" style={{ maxWidth: Math.max(field * bfScale, 1240) }}>
        <CombatHUD character={shown.character} state={shown.state} onToggleShieldAutoFire={handleToggleShieldAutoFire} />
        <fieldset className="combat-actions" disabled={waiting || isResolved}>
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

      <FightWindows fight={fight} onAbandon={onAbandon} />
    </div>
  );
  return <TipDock.Provider value={dock}>{screen}</TipDock.Provider>;
}
