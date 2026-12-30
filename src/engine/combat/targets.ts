import { getMonster } from '../../content/monsters';
import type { Character } from '../../types/character';
import type { CombatState, MonsterCombatant } from '../../types/combat';
import { parseDiceExpression } from '../dice';
import { hasPower, wearsPowers } from '../items/worn';
import { maxAttacksPerAction } from './attack/playerAttack';
import { recall, recallTurn } from './powers/memory';
import { swingsFromPowers } from './powers/swing';

export function liveMonstersOf(state: CombatState): MonsterCombatant[] {
  return state.combatants.filter(
    (c): c is MonsterCombatant => c.kind === 'monster' && c.instance.hp.current > 0,
  );
}

export function avgOfExpr(expr: string): number {
  const { count, die, modifier } = parseDiceExpression(expr);
  return count * ((die + 1) / 2) + modifier;
}

/** Best (highest-average-damage) single attack this monster can land, per swing. */
export function monsterThreat(m: MonsterCombatant): number {
  const def = getMonster(m.instance.defId);
  const bonus = m.instance.bonusDamage ?? 0;
  let best = 0;
  for (const a of def.actions) {
    if (a.kind !== 'attack') continue;
    const avg = avgOfExpr(a.damage) + bonus;
    if (avg > best) best = avg;
  }
  return best;
}

/**
 * The standing SOURCE that keeps a room full: a live summoner or sustainer
 * refills/re-wards chaff faster than chaff dies, so swinging at its spawn is a
 * treadmill (the owner's Mask-Chamberlain report: auto-battle killed
 * Mirror-Doubles forever while the chamberlain restocked the hall). Cut the
 * source first. Lowest-HP among sources, so a nearly-felled source still dies
 * before a fresh one. Ward gates still outrank this (wardingAddTarget): a
 * gated boss's anchor add must fall first.
 */
function supportSourceTarget(live: MonsterCombatant[]): MonsterCombatant | undefined {
  const sources = live.filter((m) =>
    getMonster(m.instance.defId).actions.some((a) => a.kind === 'summon' || a.kind === 'sustain'),
  );
  if (sources.length === 0) return undefined;
  return lowestHpTarget(sources);
}

/** Focus-fire target: lowest current HP (fastest removal), ties to higher threat. */
export function lowestHpTarget(live: MonsterCombatant[]): MonsterCombatant | undefined {
  if (live.length === 0) return undefined;
  return [...live].sort((a, b) => {
    const hp = a.instance.hp.current - b.instance.hp.current;
    if (hp !== 0) return hp;
    return monsterThreat(b) - monsterThreat(a);
  })[0];
}

/**
 * The add currently WARDING a gated boss: a living boss whose `gate.whileAddAlive`
 * names a living add (Matron's handmaiden, the Unmade's anchor-mote, the Hollow
 * Pretender's mirror-double, Hargan-Vor's heart). While that add lives the boss
 * shrugs off most/all damage, so the bot must drop the ward FIRST. Returns the
 * lowest-HP warding add to focus. Without this the bot reads a gated boss as a
 * near-invulnerable wall and pours wasted damage into it.
 */
function wardingAddTarget(live: MonsterCombatant[]): MonsterCombatant | undefined {
  for (const boss of live) {
    const gate = getMonster(boss.instance.defId).gate;
    if (!gate) continue;
    const adds = live.filter((m) => m.instance.defId === gate.whileAddAlive);
    if (adds.length === 0) continue;
    return adds.sort((a, b) => a.instance.hp.current - b.instance.hp.current)[0];
  }
  return undefined;
}

/** The enemy that what the hero wears would rather have hit, among those it makes sense to hit. */
function targetForPowers(state: CombatState, character: Character, live: MonsterCombatant[]): MonsterCombatant | undefined {
  if (!wearsPowers(character)) return undefined;
  const { prey, lastAttacked, streak } = recall(state);
  if (hasPower(character, 'hunters-eye')) {
    const chosen = live.find((m) => m.id === prey);
    if (chosen) return chosen;
  }
  if (hasPower(character, 'wandering-soles') && lastAttacked?.length) {
    const others = live.filter((m) => !lastAttacked.includes(m.id));
    if (others.length > 0) return lowestHpTarget(others);
  }
  if (hasPower(character, 'duelists-whetstone')) return live.find((m) => m.id === streak?.id);
  return hasPower(character, 'the-tally') ? leaveForLater(state, character, live) : undefined;
}

/** The Tally: with one blow left, a lone weak enemy waits for the turn in which two can fall. */
function leaveForLater(state: CombatState, character: Character, live: MonsterCombatant[]): MonsterCombatant | undefined {
  const oneBlow = 5 + character.level;
  const weak = live.filter((m) => m.instance.hp.current <= oneBlow), strong = live.filter((m) => m.instance.hp.current > oneBlow);
  const kills = recallTurn(state).kills ?? 0;
  const blows = maxAttacksPerAction(character) - (state.playerAttacksThisTurn ?? 0) + swingsFromPowers(state, character);
  const inReach = kills + Math.min(blows, weak.length);
  if (kills >= 2 || inReach >= 2 || strong.length === 0 || weak.length === 0) return undefined;
  return character.hp.current > character.hp.max / 2 ? lowestHpTarget(strong) : undefined;
}

/**
 * The enemy a plain attack goes to when nobody has pointed at one. Gate-aware
 * focus: a boss warded by a live add shrugs off blows until the add dies, so the
 * add goes first. A foe off balance comes next, while the opening lasts. Falls
 * back to ordinary lowest-HP focus-fire when ungated.
 */
export function attackTarget(state: CombatState, character: Character): MonsterCombatant | undefined {
  const live = liveMonstersOf(state);
  return (
    wardingAddTarget(live) ??
    lowestHpTarget(live.filter((m) => m.instance.offBalance)) ??
    targetForPowers(state, character, live) ??
    supportSourceTarget(live) ??
    lowestHpTarget(live)
  );
}
