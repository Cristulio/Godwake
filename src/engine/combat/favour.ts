import type { Character } from '../../types/character';
import type { CombatState, MonsterCombatant } from '../../types/combat';
import { getBond, type FavourKind } from '../../content/bonds';
import { t } from '../../i18n';
import { bondName, friendLine } from '../../i18n/bonds';
import { applyDamage, evaluateCombatEnd } from './attack/damage';
import { isPlayerTurn } from './turn';
import { isPlayerParalyzed } from './holdPerson';
import { appendLog } from './log';
import { combatResult, type CombatActionResult } from './types';
import { attachCombatVfx, attachCombatVfxBatch } from './vfx';

/** Share of an enemy's full health each blow takes. Bosses and elites are somebody's life's work. */
const BLOW: Record<'strike' | 'volley', { common: number; ranked: number }> = {
  strike: { common: 0.45, ranked: 0.15 },
  volley: { common: 0.25, ranked: 0.08 },
};
const COVER = 0.4;
const MEND = 0.4;

const living = (state: CombatState): MonsterCombatant[] =>
  state.combatants.filter((c): c is MonsterCombatant => c.kind === 'monster' && c.instance.hp.current > 0);

const toughest = (foes: MonsterCombatant[]) => foes.reduce((a, b) => (b.instance.hp.current > a.instance.hp.current ? b : a));

export function favourKind(who: string): FavourKind | undefined {
  return getBond(who).friend?.does;
}

/** One favour a turn: it costs no action, and it's gone for good. */
export function canCallFavour(state: CombatState, character: Readonly<Character>): boolean {
  return (
    isPlayerTurn(state) &&
    state.status === 'active' &&
    character.hp.current > 0 &&
    !isPlayerParalyzed(character) &&
    (state.favours?.length ?? 0) > 0 &&
    state.ally?.round !== state.round
  );
}

export function callFavour({ character, state }: { character: Character; state: CombatState }, who: string): CombatActionResult {
  const at = state.favours?.indexOf(who) ?? -1;
  const bond = getBond(who);
  const foes = living(state);
  if (at < 0 || !bond.friend || foes.length === 0 || !canCallFavour(state, character)) return combatResult(state, character);

  let next: CombatState = appendLog(
    {
      ...state,
      favours: state.favours!.filter((_, i) => i !== at),
      favoursCalled: [...(state.favoursCalled ?? []), who],
      ally: { who, round: state.round },
    },
    { id: state.log.length + 1, kind: 'narration', text: `${bondName(who)}: ${friendLine(who)}` },
  );
  let hero = character;

  switch (bond.friend.does) {
    case 'strike':
    case 'volley': {
      const share = BLOW[bond.friend.does];
      const targets = bond.friend.does === 'strike' ? [toughest(foes)] : foes;
      for (const foe of targets) {
        const blow = Math.max(1, Math.round(foe.instance.hp.max * (foe.instance.rank ? share.ranked : share.common)));
        const damaged = applyDamage(next, foe.id, blow, hero, { friend: true });
        hero = damaged.character;
        next = appendLog(damaged.state, {
          id: damaged.state.log.length + 1,
          kind: 'damage',
          text: t('combat.log.favourHit', { name: foe.instance.displayName, dmg: damaged.landed }),
        });
      }
      next = attachCombatVfxBatch(next, targets.map((foe) => ({ kind: 'slash', attackerId: 'player', targetId: foe.id })));
      const ended = evaluateCombatEnd(next, hero);
      return combatResult(ended.state, ended.character);
    }
    case 'cover': {
      const temp = Math.max(hero.hp.temp, Math.round(hero.hp.max * COVER));
      hero = { ...hero, hp: { ...hero.hp, temp } };
      next = appendLog(next, { id: next.log.length + 1, kind: 'system', text: t('combat.log.favourCover', { n: temp }) });
      return combatResult(attachCombatVfx(next, 'shield', 'player'), hero);
    }
    case 'mend': {
      const healed = Math.min(hero.hp.max - hero.hp.current, Math.round(hero.hp.max * MEND));
      hero = { ...hero, hp: { ...hero.hp, current: hero.hp.current + healed } };
      next = appendLog(next, { id: next.log.length + 1, kind: 'system', text: t('combat.log.favourMend', { n: healed }) });
      return combatResult(attachCombatVfx(next, 'second-wind', 'player'), hero);
    }
    case 'stop': {
      const target = foes.find((f) => f.instance.pendingTelegraph) ?? toughest(foes);
      next = {
        ...next,
        combatants: next.combatants.map((c) =>
          c.kind === 'monster' && c.id === target.id
            ? { ...c, instance: { ...c.instance, staggeredTurns: Math.max(1, c.instance.staggeredTurns ?? 0) } }
            : c,
        ),
      };
      next = appendLog(next, { id: next.log.length + 1, kind: 'system', text: t('combat.log.favourStop', { name: target.instance.displayName }) });
      return combatResult(attachCombatVfx(next, 'hold-person', 'player', target.id, undefined, 'landed'), hero);
    }
  }
}

/** The favour worth calling right now, for Auto: it saves them for trouble, and stops what is about to land. */
export function favourWorthCalling(state: CombatState, character: Readonly<Character>): string | undefined {
  if (!canCallFavour(state, character)) return undefined;
  const foes = living(state);
  const health = character.hp.current / character.hp.max;
  const ranked = foes.some((f) => f.instance.rank);
  const charging = foes.some((f) => f.instance.pendingTelegraph && !(f.instance.staggeredTurns ?? 0));
  const of = (kind: FavourKind) => state.favours!.find((who) => favourKind(who) === kind);
  if (charging && of('stop')) return of('stop');
  if (health < 0.4) return of('mend') ?? of('cover') ?? of('stop') ?? of('strike') ?? of('volley');
  if (ranked && state.round > 1) return of('strike') ?? (foes.length > 1 ? of('volley') : undefined);
  return undefined;
}
