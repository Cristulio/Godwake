import { useState } from 'react';
import type { AttackEvent, CombatState } from '../../types/combat';
import { useT } from '../../i18n/useT';
import type { Fight } from '../combat/useFight';

type T = ReturnType<typeof useT>['t'];

function tell(e: AttackEvent, t: T): string {
  const side = e.attackerKind === 'player' ? 'mine' : 'theirs';
  return t(`fight.story.${side}.${e.crit ? 'crit' : e.hit || e.graze ? 'hit' : 'miss'}`, { foe: side === 'mine' ? e.targetName : e.attackerName, n: e.damageDealt ?? 0 });
}

/** The newest things that fit in the line: three at most. */
const recent = (all: string[]): string[] => {
  let lines = all.slice(-3);
  while (lines.length > 1 && lines.join(' ').length > 110) lines = lines.slice(1);
  return lines;
};

/** What happened since the other side last moved, the newest last. */
function useStory(state: CombatState, t: T): string[] {
  const [seen, setSeen] = useState({ log: state.log.length, attack: state.lastAttack?.id ?? 0, mine: true, lines: [] as string[] });
  const attack = state.lastAttack?.id ?? 0;
  if (seen.log !== state.log.length || seen.attack !== attack) {
    const blows = (state.attackEvents?.some((e) => e.id === attack) ? state.attackEvents : state.lastAttack ? [state.lastAttack] : []).filter((e) => e.id > seen.attack);
    // The names of the turns are on the screen already, and the dice are in the log.
    const turns = new Set(state.combatants.map((c) => t('combat.log.enemyTurn', { name: c.kind === 'monster' ? c.instance.displayName : '' })));
    const said = state.log.slice(seen.log).filter((l) => (l.kind === 'system' || l.kind === 'narration') && !turns.has(l.text) && l.text !== t('combat.log.yourTurn', { round: state.round }));
    const mine = blows.length ? blows[blows.length - 1].attackerKind === 'player' : seen.mine;
    const fresh = [...blows.map((e) => tell(e, t)), ...said.map((l) => l.text)];
    setSeen({ log: state.log.length, attack, mine, lines: fresh.length ? recent([...(mine === seen.mine ? seen.lines : []), ...fresh]) : seen.lines });
  }
  return seen.lines;
}

/** One line that always says what is going on: what you point at, what to choose, or what just happened. */
export function Narrator({ fight, caption }: { fight: Fight; caption?: string }) {
  const { t } = useT();
  const { shown, foe, means, forecast, prompt, setPanel, isResolved } = fight;
  const story = useStory(shown.state, t);
  const range = ([a, b]: [number, number]) => (a === b ? `${a}` : t('combat.aim.range', { a, b }));
  const { left } = forecast ?? {};
  return (
    <div className="fight-tell">
      {foe && !isResolved ? (
        <p className="fight-odds">
          <b>{means && forecast ? t('fight.aim', { means, foe: foe.displayName }) : foe.displayName}</b>
          {forecast && (
            <>
              <span>{forecast.kind === 'sure' ? t('combat.aim.sure') : t(forecast.kind === 'save' ? 'combat.aim.land' : 'combat.aim.hit', { n: Math.round(forecast.chance * 100) })}</span>
              {forecast.damage[1] > 0 && <span data-damage={forecast.damage.join('-')}>{t('combat.aim.damage', { dmg: range(forecast.damage) })}</span>}
              {left && forecast.damage[1] > 0 && <em>{left[1] === 0 ? t('combat.aim.kills') : left[0] === 0 ? t('fight.canKill') : t('combat.aim.left', { hp: range(left) })}</em>}
            </>
          )}
        </p>
      ) : prompt ? (
        <p className="fight-ask">{prompt}</p>
      ) : (
        <p aria-live="polite">{story.length ? story.map((line, i) => <span key={`${i}${line}`}>{line}</span>) : <span>{caption}</span>}</p>
      )}
      <div ref={setPanel} className="fight-tell-note" />
    </div>
  );
}
