import { useEffect, useRef, useState } from 'react';
import type { AttackEvent } from '../../types/combat';
import { useGameSpeed } from '../../hooks/useGameSpeed';
import { playSfx } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { D20Die } from '../ui/D20Die';
import { DIE_SETTLE_MS } from './useStagedCombat';

interface DiceRollOverlayProps {
  /** Every swing this turn landed together; one die each. */
  rolls: AttackEvent[];
  /** The dice have stopped: let the wounds show. */
  onSettle: () => void;
  onDismiss: () => void;
}

export function DiceRollOverlay({ rolls, onSettle, onDismiss }: DiceRollOverlayProps) {
  const { t } = useT();
  const speed = useGameSpeed();
  const [settled, setSettled] = useState(false);
  const [tumble, setTumble] = useState(20);
  const callbacks = useRef({ onSettle, onDismiss });
  useEffect(() => {
    callbacks.current = { onSettle, onDismiss };
  });
  const last = rolls[rolls.length - 1];
  const byMonster = last.attackerKind === 'monster';

  useEffect(() => {
    const ms = (n: number) => Math.max(40, Math.round(n / speed));
    playSfx('dice_clack');
    // The hero's swing sounds from the engine, matched to the weapon in hand.
    if (byMonster) playSfx('swing_whoosh');
    const spin = setInterval(() => setTumble(Math.floor(Math.random() * 20) + 1), ms(45));
    const stop = setTimeout(() => {
      clearInterval(spin);
      setSettled(true);
      const struck = rolls.some((r) => r.hit || r.graze);
      if (rolls.some((r) => r.crit)) playSfx('crit_hit');
      else if (struck) playSfx(byMonster ? 'player_hurt' : 'hit_thud');
      // A miss that would have hit bare skin met a shield or a plate.
      else playSfx(rolls.some((r) => r.total >= 10) ? 'block' : 'miss_whiff');
      callbacks.current.onSettle();
    }, ms(DIE_SETTLE_MS));
    const done = setTimeout(() => callbacks.current.onDismiss(), ms(DIE_SETTLE_MS + 900));
    return () => {
      clearInterval(spin);
      clearTimeout(stop);
      clearTimeout(done);
    };
    // The overlay is keyed by attack id: one mount, one roll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const verdict = (r: AttackEvent) =>
    r.crit
      ? { text: t('combat.dice.crit'), tone: 'text-[var(--color-dmg-crit)]' }
      : r.hit
        ? { text: t('combat.dice.hit'), tone: 'text-[#b6e07a]' }
        : r.graze
          ? { text: t('combat.dice.graze'), tone: 'text-[var(--color-accent-gold)]' }
          : { text: t('combat.dice.miss'), tone: 'text-[var(--color-text-secondary)]' };

  return (
    <div className="dice-overlay animate-fade-in" aria-live="polite">
      <div className="text-[var(--color-text-secondary)] text-sm text-center">
        {last.attackerName}: <span className="text-[var(--color-text-primary)]">{last.weaponName}</span>
      </div>
      <div className="flex justify-center gap-4">
        {rolls.map((r) => {
          const v = verdict(r);
          return (
            <div key={r.id} className={`dice-roll ${rolls.length === 1 ? 'dice-roll-single' : ''}`}>
              <D20Die natural={settled ? r.natural : tumble} spinning={!settled} glow={settled && r.crit} dim={settled && !r.hit && !r.graze} />
              <div className="h-14 text-center">
                {settled && (
                  <div className="animate-scale-in">
                    <div className={`font-display text-2xl leading-none ${v.tone}`}>{v.text}</div>
                    <div className="text-sm text-[var(--color-text-primary)] mt-1 whitespace-nowrap">
                      {r.natural} {r.attackBonus >= 0 ? '+' : '-'} {Math.abs(r.attackBonus)} = <b>{r.total}</b>{' '}
                      <span className="text-[var(--color-text-secondary)]">{t('combat.dice.vsAc', { ac: r.targetAC })}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
