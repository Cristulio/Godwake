import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { AttackEvent, CombatState } from '../../types/combat';
import { useT } from '../../i18n/useT';
import { useSettingsStore } from '../../stores/settingsStore';

type T = ReturnType<typeof useT>['t'];
interface Line { id: number; round: number; who: 'mine' | 'theirs' | 'both'; text: string }

const MOST = 120;

function tell(e: AttackEvent, t: T): string {
  const side = e.attackerKind === 'player' ? 'mine' : 'theirs';
  return t(`fight.story.${side}.${e.crit ? 'crit' : e.hit || e.graze ? 'hit' : 'miss'}`, { foe: side === 'mine' ? e.targetName : e.attackerName, n: e.damageDealt ?? 0, roll: e.total, ac: e.targetAC });
}

/** Everything that has happened, in plain words. */
function useStory(state: CombatState, t: T): Line[] {
  const [seen, setSeen] = useState({ log: state.log.length, attack: state.lastAttack?.id ?? 0, next: 1, lines: [] as Line[] });
  const attack = state.lastAttack?.id ?? 0;
  if (seen.log !== state.log.length || seen.attack !== attack) {
    const blows = (state.attackEvents?.some((e) => e.id === attack) ? state.attackEvents : state.lastAttack ? [state.lastAttack] : []).filter((e) => e.id > seen.attack);
    // The names of the turns are on the screen already.
    const turns = new Set(state.combatants.map((c) => t('combat.log.enemyTurn', { name: c.kind === 'monster' ? c.instance.displayName : '' })));
    const said = state.log.slice(seen.log).filter((l) => (l.kind === 'system' || l.kind === 'narration') && !turns.has(l.text) && l.text !== t('combat.log.yourTurn', { round: state.round }));
    const fresh = [
      ...blows.map((e) => ({ who: e.attackerKind === 'player' ? ('mine' as const) : ('theirs' as const), text: tell(e, t) })),
      ...said.map((l) => ({ who: l.source === 'player' ? ('mine' as const) : ('both' as const), text: l.text })),
    ].map((l, i) => ({ ...l, id: seen.next + i, round: state.round }));
    setSeen({ log: state.log.length, attack, next: seen.next + fresh.length, lines: [...seen.lines, ...fresh].slice(-MOST) });
  }
  return seen.lines;
}

/** The edge of the log that is dragged to make it longer or shorter. In a low window the log stands on the floor and grows upwards. */
function Edge({ up, onSize }: { up: boolean; onSize: (share: number | null) => void }) {
  const { t } = useT();
  const keep = useSettingsStore((s) => s.setLogHeight);
  const from = useRef<{ y: number; tall: number } | null>(null);
  const tall = (e: { currentTarget: Element }) => e.currentTarget.parentElement!.getBoundingClientRect().height;
  const down = (e: PointerEvent<HTMLElement>) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { y: e.clientY, tall: tall(e) }; };
  const move = (e: PointerEvent) => from.current && onSize((from.current.tall + (e.clientY - from.current.y) * (up ? -1 : 1)) / window.innerHeight);
  /** The window may have stopped it short, so what is kept is the size it really has. */
  const drop = (e: PointerEvent) => { if (from.current && e.clientY !== from.current.y) keep(tall(e) / window.innerHeight); from.current = null; onSize(null); };
  const key = (e: KeyboardEvent) => {
    const way = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!way) return;
    e.preventDefault();
    keep(Math.min(1, Math.max(0, tall(e) / window.innerHeight + way * (up ? -0.05 : 0.05))));
  };
  return <div className="fight-log-edge" role="separator" aria-orientation="horizontal" aria-label={t('fight.logEdge')} tabIndex={0} onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onDoubleClick={() => keep(null)} onKeyDown={key} />;
}

/** What has happened so far, the newest at the bottom. It stays there unless the player scrolls up to read. */
export function FightLog({ state, caption, low }: { state: CombatState; caption?: string; low: boolean }) {
  const { t } = useT();
  const lines = useStory(state, t);
  const box = useRef<HTMLDivElement>(null), reading = useRef(false);
  const newest = lines.at(-1)?.id;
  const kept = useSettingsStore((s) => s.logHeight), [dragged, setDragged] = useState<number | null>(null), share = dragged ?? kept;
  useEffect(() => { if (box.current && !reading.current) box.current.scrollTop = box.current.scrollHeight; }, [newest, share]);
  return (
    <section className="fight-log" aria-label={t('fight.log')} style={share === null ? undefined : { height: `calc(${share * 100} * var(--vh))` }}>
      <div ref={box} tabIndex={0} onScroll={(e) => { const b = e.currentTarget; reading.current = b.scrollHeight - b.scrollTop - b.clientHeight > 24; }}>
        <div className="fight-log-lines" role="log" aria-live="polite">
          {caption && <p className="fight-log-caption">{caption}</p>}
          {lines.map((l, i) => (
            <div key={l.id} className="contents">
              {l.round !== lines[i - 1]?.round && <h3>{t('combat.screen.round', { n: l.round })}</h3>}
              <p className={`fight-log-${l.who}`}>{l.text}</p>
            </div>
          ))}
        </div>
      </div>
      <Edge up={low} onSize={setDragged} />
    </section>
  );
}
