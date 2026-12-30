import { getClass } from '../../content/classes';
import { getSpell } from '../../content/spells';
import { getMonster } from '../../content/monsters';
import type { Monster } from '../../schemas/monster';
import { ABILITY_NAMES, type AbilityName } from '../../types/abilities';
import type { Character } from '../../types/character';
import { SKILL_NAMES, SKILL_TO_ABILITY } from '../../types/skills';
import { bardInspirationMax } from '../combat/bard';
import { createCombat } from '../combat/createCombat';
import { forecastAttack, forecastSpell, type Forecast } from '../combat/forecast';
import { rollPlayerSave } from '../combat/holdPerson';
import { monkKiSaveDC } from '../combat/monk';
import { layOnHandsMax } from '../combat/paladin';
import { spellSaveDC } from '../combat/spells/helpers';
import { normalFights } from '../delve/createDelve';
import { createDiceRoller, fixedRoller } from '../dice';
import { withResetActionEconomy } from './actions';
import { combatLean } from './combatLean';
import { characterHasMechanic, computeAC } from './derived';
import { ABILITY_SCORE_CAP, applyLevelUp } from './leveling';
import { skillBonus } from './skillCheck';

/** One thing that changes when an ability goes up. Shares are in percent. */
export type AbilityGain =
  | { kind: 'hit'; from: number; to: number; spell?: string }
  | { kind: 'damage'; by: number; spell?: string }
  | { kind: 'spellSaves' | 'kiSaves' | 'armor' | 'hp' | 'layOnHands' | 'inspiration' | 'allSaves'; by: number }
  /** Rolls of the ability itself: its saves, the skills it's behind, or both. */
  | { kind: 'saves' | 'checks' | 'rolls'; by: number; ability: AbilityName };

/** The enemy the odds are worked out against: the one with the middle armor of a chapter's ordinary fights. */
export function sparringPartner(chapter: number): Monster {
  const foes = [...new Set(normalFights(chapter).flatMap((f) => f.monsters.map((m) => m.defId)))].map(getMonster).sort((a, b) => a.ac - b.ac);
  return foes[Math.floor((foes.length - 1) / 2)];
}

/** A point of a d20, in percent. */
const FACE = 5;

function measure(before: Character, foe: Monster, chapter: number) {
  const c = applyLevelUp(before);
  const { character, state } = createCombat({ roller: createDiceRoller('gains'), character: withResetActionEconomy(c), monsters: [{ def: foe }], chapter });
  const target = state.combatants.find((q) => q.kind === 'monster')!.id;
  const calm = { ...state, combatants: state.combatants.map((q) => (q.kind === 'monster' ? { ...q, instance: { ...q.instance, hp: { max: 9999, current: 9999, temp: 0 } } } : q)) };
  const known = character.resources.knownSpells ?? [];
  const cantrip = known.find((id) => getSpell(id).level === 0);
  const blow = (f: Forecast | null) => f && { hit: Math.round(f.chance * 100), damage: (f.damage[0] + f.damage[1]) / 2 };
  const each = (roll: (ability: AbilityName) => number) => Object.fromEntries(ABILITY_NAMES.map((a) => [a, roll(a)])) as Record<AbilityName, number>;
  return {
    weapon: combatLean(c) === 'caster' && cantrip ? null : blow(forecastAttack(character, calm, target)),
    cantrip,
    spell: cantrip ? blow(forecastSpell(character, calm, cantrip, target)) : null,
    spellSaves: known.length > 0 ? spellSaveDC(character) : 0,
    kiSaves: characterHasMechanic(character, 'stunning-strike') ? monkKiSaveDC(character) : 0,
    armor: computeAC(c),
    hp: c.hp.max,
    layOnHands: c.classId === 'paladin' ? layOnHandsMax(c) : 0,
    inspiration: bardInspirationMax(c),
    saves: each((ability) => rollPlayerSave(fixedRoller(() => 10), character, ability, 10).mod),
    checks: each((ability) => SKILL_NAMES.filter((s) => SKILL_TO_ABILITY[s] === ability).reduce((n, s) => Math.max(n, skillBonus(c, s)), -99)),
  };
}

const raised = (c: Character, ability: AbilityName, by: number): Character => ({ ...c, runAsiGains: { ...c.runAsiGains, [ability]: (c.runAsiGains?.[ability] ?? 0) + by } });

function compare(was: ReturnType<typeof measure>, now: ReturnType<typeof measure>): AbilityGain[] {
  const out: AbilityGain[] = [];
  for (const [key, spell] of [['weapon', undefined], ['spell', now.cantrip]] as const) {
    const [a, b] = [was[key], now[key]];
    if (!a || !b) continue;
    if (b.damage !== a.damage) out.push({ kind: 'damage', by: b.damage - a.damage, spell });
    if (b.hit !== a.hit) out.push({ kind: 'hit', from: a.hit, to: b.hit, spell });
  }
  for (const kind of ['spellSaves', 'kiSaves'] as const) if (now[kind] !== was[kind]) out.push({ kind, by: (now[kind] - was[kind]) * FACE });
  for (const kind of ['armor', 'hp', 'layOnHands', 'inspiration'] as const) if (now[kind] !== was[kind]) out.push({ kind, by: now[kind] - was[kind] });
  const [saves, checks] = (['saves', 'checks'] as const).map((k) => ABILITY_NAMES.map((a) => ({ a, by: (now[k][a] - was[k][a]) * FACE })).filter(({ by }) => by > 0));
  const everySave = saves.length === ABILITY_NAMES.length;
  if (everySave) out.push({ kind: 'allSaves', by: Math.min(...saves.map(({ by }) => by)) });
  for (const { a, by } of checks) out.push({ kind: !everySave && saves.some((s) => s.a === a) ? 'rolls' : 'checks', by, ability: a });
  if (!everySave) for (const { a, by } of saves) if (!checks.some((c) => c.a === a)) out.push({ kind: 'saves', by, ability: a });
  return out;
}

/** How much a gain matters in a fight: blows first, then staying alive, then the rest. */
const weight = (g: AbilityGain) => (g.kind === 'hit' || g.kind === 'damage' || g.kind === 'spellSaves' || g.kind === 'kiSaves' ? 0 : g.kind === 'saves' || g.kind === 'checks' || g.kind === 'rolls' ? 2 : 1);

export interface AbilityOffer {
  ability: AbilityName;
  /** Points until something changes. */
  points: number;
  gains: AbilityGain[];
}

/** For each ability, the next score that changes something and what it changes. What helps this hero most comes first. */
export function abilityOffers(character: Character, scores: Record<AbilityName, number>, foe: Monster, chapter: number): AbilityOffer[] {
  const now = measure(character, foe, chapter);
  const offers = ABILITY_NAMES.map((ability): AbilityOffer => {
    for (let points = 1; scores[ability] + points <= ABILITY_SCORE_CAP; points++) {
      const gains = compare(now, measure(raised(character, ability, points), foe, chapter));
      if (gains.length) return { ability, points, gains };
    }
    return { ability, points: 0, gains: [] };
  });
  const rank = (o: AbilityOffer) => (o.gains.length ? Math.min(...o.gains.map(weight)) : 3);
  const own = getClass(character.classId).primaryAbility;
  const foreign = (o: AbilityOffer) => Number(!own.includes(o.ability));
  return [...offers].sort((a, b) => rank(a) - rank(b) || foreign(a) - foreign(b));
}
