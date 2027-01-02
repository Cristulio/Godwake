import { ItemIcon } from '../inventory/ItemIcon';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { playSfx } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { useMoves, type Cost, type MoveProps } from './moves';

interface ActionBarProps extends MoveProps {
  /** Pointing at Attack: who would take it, when there's no doubt. */
  onAimAttack: (on: boolean, byKey?: boolean) => void;
  /** The enemy panel is already telling what the attack would do. */
  aiming: boolean;
}

export function ActionBar({ onAimAttack, aiming, ...props }: ActionBarProps) {
  const { t } = useT();
  const { attack, guard, moves, favour, item, end } = useMoves(props);

  return (
    <div className="actions">
      <div className="move-lead">
        <span className="contents" onPointerEnter={(e) => e.pointerType !== 'touch' && onAimAttack(true)} onPointerLeave={() => onAimAttack(false)} onFocus={(e) => e.target.matches(':focus-visible') && onAimAttack(true, true)} onBlur={() => onAimAttack(false)}>
          <Tip mode="wrap" content={!aiming && <MoveNote label={attack.label} cost="action" text={attack.tip} />}>
            <button type="button" data-tutorial="attack" className="move move-attack" disabled={!attack.can} onClick={() => press(attack.run)}>
              <Icon name="attack" size={48} />
              <span>{attack.label}</span>
              {attack.left !== undefined && <b className="move-left">{attack.left}</b>}
            </button>
          </Tip>
        </span>
        <Tip
          mode="wrap"
          content={
            <MoveNote label={guard.label} cost="action" text={guard.tip} />
          }
        >
          <button
            type="button"
            data-tutorial="guard"
            className={`move ${guard.on ? 'move-on' : ''}`}
            disabled={!guard.can}
            aria-pressed={guard.on}
            onClick={() => press(guard.run)}
          >
            <Icon name="shield" />
            <span>{guard.label}</span>
          </button>
        </Tip>
      </div>
      <div className="move-grid">
        {moves.filter((m) => !m.from).map((m) => (
          <Tip key={m.id} mode="wrap" content={<MoveNote label={m.label} cost={m.cost} price={m.price} text={m.tip} />}>
            <button
              type="button"
              data-tutorial={m.tutorial}
              className={`move move-${m.cost} ${m.on ? 'move-on' : ''}`}
              disabled={!m.can}
              aria-pressed={m.on}
              onClick={() => press(m.run)}
            >
              <Icon name={m.icon} />
              <span>
                {m.label}
                <small>{[t(`combat.cost.${m.cost}`), m.price].filter(Boolean).join(' · ')}</small>
              </span>
              {m.left !== undefined && <b className="move-left">{m.left}</b>}
            </button>
          </Tip>
        ))}
      </div>
      <div className="move-foot">
        {moves.filter((m) => m.from).map((m) => (
          <Tip key={m.id} mode="wrap" content={<MoveNote label={m.label} cost={m.cost} text={m.tip} />}>
            <button type="button" className="move move-next" onClick={() => press(m.run)}>
              <ItemIcon id={m.from!} size={34} />
              <span>{m.label}</span>
            </button>
          </Tip>
        ))}
        {favour && (
          <button type="button" className="move" disabled={!favour.can} onClick={() => press(favour.run)}>
            <Icon name="favour" />
            <span>{favour.label}</span>
            <b className="move-left">{favour.left}</b>
          </button>
        )}
        <button type="button" className="move" disabled={!item.can} onClick={() => press(item.run)}>
          <Icon name="use-item" />
          <span>{item.label}</span>
          {item.left !== undefined && <b className="move-left">{item.left}</b>}
        </button>
        <button type="button" className={`move ${end.on ? 'move-next' : ''}`} disabled={!end.can} onClick={() => press(end.run)}>
          <Icon name="end-turn" />
          <span>{end.label}</span>
        </button>
      </div>
    </div>
  );
}

export function press(run: () => void) {
  playSfx('ui_click');
  run();
}

export function MoveNote({ label, cost, price, text }: { label: string; cost: Cost; price?: string; text: string }) {
  const { t } = useT();
  return (
    <>
      <b className="tip-title">{label}</b>
      <span className={`tip-cost tip-cost-${cost}`}>
        {[t(`combat.costLong.${cost}`), price].filter(Boolean).join(' · ')}
      </span>
      <span>{text}</span>
    </>
  );
}
