import { useEffect, useRef, useState } from 'react';
import type { AttackEvent, CombatState } from '../../types/combat';
import { useT } from '../../i18n/useT';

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

/** What has happened so far, the newest at the bottom. It stays there unless the player scrolls up to read. */
export function FightLog({ state, caption }: { state: CombatState; caption?: string }) {
  const { t } = useT();
  const lines = useStory(state, t);
  const box = useRef<HTMLDivElement>(null), reading = useRef(false);
  const newest = lines.at(-1)?.id;
  useEffect(() => { if (box.current && !reading.current) box.current.scrollTop = box.current.scrollHeight; }, [newest]);
  return (
    <section className="fight-log" aria-label={t('fight.log')}>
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
    </section>
  );
}
