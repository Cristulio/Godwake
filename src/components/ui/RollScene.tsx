import { useEffect, useState, type ReactNode } from 'react';
import { useGameSpeed } from '../../hooks/useGameSpeed';
import { playSfx } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { D20Die } from './D20Die';

interface RollSceneProps {
  title: string;
  natural: number;
  good: boolean;
  /** The sum under the die: bonuses, total, what it had to beat. */
  sum?: ReactNode;
  verdict: string;
  glow?: boolean;
  /** Fires once the roll has been shown, or as soon as the player taps. */
  onDone: () => void;
}

/** A d20 thrown outside combat: it tumbles, lands, adds up, and says how it went. */
export function RollScene({ title, natural, good, sum, verdict, glow, onDone }: RollSceneProps) {
  const { t } = useT();
  const speed = useGameSpeed();
  const [shown, setShown] = useState(natural);
  const [step, setStep] = useState<'rolling' | 'landed' | 'summed' | 'judged'>('rolling');

  useEffect(() => {
    // The die never plays faster than 2x: at 4x nobody can read it.
    const ms = (n: number) => Math.max(40, Math.round(n / Math.min(speed, 2)));
    playSfx('dice_clack');
    const tick = setInterval(() => setShown(Math.floor(Math.random() * 20) + 1), ms(60));
    const timers = [
      setTimeout(() => {
        clearInterval(tick);
        setShown(natural);
        setStep('landed');
        playSfx('dice_settle');
      }, ms(900)),
      setTimeout(() => setStep('summed'), ms(1300)),
      setTimeout(() => {
        setStep('judged');
        playSfx(good ? 'shrine_chime' : 'miss_whiff');
      }, ms(1700)),
      setTimeout(onDone, ms(2700)),
    ];
    return () => {
      clearInterval(tick);
      timers.forEach(clearTimeout);
    };
  }, [natural, good, onDone, speed]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={t('delve.event.skipRoll')}
      onClick={onDone}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') onDone();
      }}
      className="roll-scene animate-fade-in"
    >
      <h2 className="section-title">{title}</h2>
      <D20Die natural={shown} spinning={step === 'rolling'} glow={step !== 'rolling' && !!glow} />
      <p className="roll-sum">{(step === 'summed' || step === 'judged') && <span className="animate-scale-in">{sum}</span>}</p>
      <p className={`roll-verdict ${good ? 'roll-good' : 'roll-bad'}`}>
        {step === 'judged' && <span className="animate-scale-in">{verdict}</span>}
      </p>
    </div>
  );
}
