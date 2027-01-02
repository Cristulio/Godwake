import { getSpell } from '../../../content/spells';
import type { Spell, SpellEffectKey } from '../../../schemas/spell';
import { t } from '../../../i18n';
import type { Character, SpellSlotLevel } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import type { DiceRoller } from '../../dice';
import { hasPower, wearsPowers } from '../../items/worn';
import { isPlayerParalyzed } from '../holdPerson';
import { spellSaveDC, type CastResult, type CastSpellContext } from '../spells/helpers';
import { patchActionEconomy, patchSpellSlots } from '../types';
import { critHit, spendFirstHit } from './damage';
import { hurtByOwnDie } from './luck';
import { healedSelf } from './healing';
import { foeOf, isSpent, livingFoes, nameOf, recall, recallTurn, remember, rememberTurn, spend, tell, worked } from './memory';
import { pay, type Price } from './pay';

/** Spells whose d20s are all rolled by the enemies, to save. */
const SAVES: ReadonlySet<SpellEffectKey> = new Set<SpellEffectKey>([
  'fire-bolt', 'burning-hands', 'fireball', 'lightning-bolt', 'rime-blast', 'glacial-cone', 'sunfire-burst', 'dissolution', 'stormcrash',
  'cataclysm', 'thunder-wave', 'vicious-mockery', 'hold-person', 'soul-snare', 'entangle', 'unmake', 'power-word-kill',
]);

const takesAction = (spell: Spell): boolean => spell.castTime !== 'bonus' && spell.effectKey !== 'shield';

export const slotOf = (spell: Spell): Price => ({ move: spell.id, purse: spell.level as SpellSlotLevel, cost: 1 });

/** Arcanist's Study: once a fight, another spell after the one that took the action. */
export function mayCastTwice(state: CombatState, character: Readonly<Character>): boolean {
  return recallTurn(state).spells === 1 && !isPlayerParalyzed(character) && hasPower(character, 'arcanists-study-3') && !isSpent(state, 'arcanists-study-3');
}

export interface ReadySpell extends CastSpellContext {
  /** The slot it took, if it took one. */
  slot?: SpellSlotLevel;
  /** Enemies that have passed their save. */
  passed: () => boolean;
  /** The worst d20 of the spell, as if the hero had rolled all of them. */
  worst: () => number;
}

/** Everything worn has its say before the spell is cast: who pays for it, and what it carries. */
export function readySpell(ctx: CastSpellContext): ReadySpell | null {
  if (!wearsPowers(ctx.character)) return null;
  const spell = getSpell(ctx.spellId);
  let { state, character } = ctx;
  if (takesAction(spell) && character.actionEconomy.actionUsed && mayCastTwice(state, character)) {
    state = tell(spend(worked(state, 'arcanists-study-3'), 'arcanists-study-3'), t('combat.log.secondSpell', { item: nameOf('arcanists-study-3') }));
    character = patchActionEconomy(character, { actionUsed: false });
  }
  let slot: SpellSlotLevel | undefined, embers = 0;
  if (spell.level > 0) {
    const price = slotOf(spell), paid = pay(state, character, price), level = spell.level as SpellSlotLevel;
    if (paid.spent > 0) slot = level;
    embers = paid.embers;
    state = paid.state;
    // The spell itself takes a slot when it is cast. This one is already settled, so it gets it on loan.
    character = patchSpellSlots(paid.character, { [level]: (paid.character.resources.spellSlots?.[level] ?? 0) + 1 });
  }
  const atEnemies = spell.damageType !== undefined || SAVES.has(spell.effectKey);
  const first = atEnemies && hasPower(character, 'new-moon') && !isSpent(state, 'new-moon');
  if (first) state = spend(worked(state, 'new-moon'), 'new-moon');
  const careless = recall(state).noSaves === true && SAVES.has(spell.effectKey);
  if (careless) state = tell(worked(state, 'index-of-small-mistakes'), t('combat.log.nobodySaves', { item: nameOf('index-of-small-mistakes') }));
  const dice = saveDice(ctx.roller, spellSaveDC(character), { nobody: careless || (first && SAVES.has(spell.effectKey)), theirs: SAVES.has(spell.effectKey) });
  return {
    ...ctx,
    ...dice,
    character,
    slot,
    state: {
      ...state,
      spellInFlight: {
        spellId: spell.id, type: spell.damageType, free: spell.level === 0, embers, shared: goesToAll(spell, character), first,
        echo: spell.level === 0 && spell.damageType !== undefined && hasPower(character, 'hecate-echo'),
      },
    },
  };
}

/** Crowd Pleaser: a spell that needs no slot goes to every enemy. */
const goesToAll = (spell: Spell, character: Readonly<Character>): boolean =>
  spell.level === 0 && spell.target === 'single' && hasPower(character, 'crowd-pleaser');

/** The same dice, listening to what they show. `theirs`: the enemies throw them, to resist. With `nobody`, none of them gets there. */
function saveDice(roller: DiceRoller, dc: number, { nobody, theirs }: { nobody: boolean; theirs: boolean }): Pick<ReadySpell, 'roller' | 'passed' | 'worst'> {
  let passed = false, worst = 20;
  return {
    passed: () => passed,
    worst: () => worst,
    roller: {
      ...roller,
      d20(advantage, modifier = 0) {
        const roll = roller.d20(advantage, modifier);
        worst = Math.min(worst, theirs ? 21 - roll.rolls[0] : roll.rolls[0]);
        if (nobody) return { ...roll, total: Math.min(roll.total, dc - 1) };
        passed ||= roll.total >= dc;
        return roll;
      },
    },
  };
}

/** Throws it as often as it has to: at every enemy in turn when it is shared, the chosen one first, and all of that twice with an echo. */
export function castOften(ready: ReadySpell, cast: (ctx: CastSpellContext) => CastResult): CastResult {
  const { spellId, roller } = ready;
  const first = livingFoes(ready.state).find((foe) => foe.id === ready.targetId) ?? livingFoes(ready.state)[0];
  if (!first) return { state: ready.state, character: ready.character, cast: false };
  let { state, character } = ready;
  let verdict: CastResult['verdict'];
  const shown = [];
  const flying = ready.state.spellInFlight;
  const round = flying?.shared ? [first, ...livingFoes(state).filter((foe) => foe.id !== first.id)] : [first];
  for (const aimed of flying?.echo ? [...round, ...round] : round) {
    if (state.status !== 'active') break;
    // The second hit goes on to the next enemy when the first one has killed its own.
    const id = livingFoes(state).find((foe) => foe.id === aimed.id)?.id ?? (flying?.shared ? undefined : livingFoes(state)[0]?.id);
    if (!id) continue;
    const thrown = cast({ roller, spellId, targetId: id, state, character: { ...character, actionEconomy: ready.character.actionEconomy } });
    if (!thrown.cast) continue;
    ({ state, character } = thrown);
    verdict ??= thrown.verdict;
    if (state.spellEffectEvent) shown.push(state.spellEffectEvent);
  }
  if (shown.length === 0) return { state, character, cast: false };
  // The chosen enemy's is the one the screens ask about, with an id nobody has seen yet.
  return { state: { ...state, spellEffectEvent: { ...shown[0], id: shown.at(-1)!.id }, spellEffectEvents: shown }, character, cast: true, verdict };
}

const healthOf = (state: CombatState, id: string): number => {
  const hp = foeOf(state, id)?.hp;
  return hp ? Math.max(0, hp.current) + hp.temp : 0;
};

/** The spell has done its work: what it leaves behind, and what it gives back. */
export function settleSpell(ctx: CastSpellContext, ready: ReadySpell, result: CastResult): CastResult {
  const spell = getSpell(ctx.spellId), flown = result.state.spellInFlight;
  const foes = livingFoes(ctx.state);
  const hurt = foes.filter((foe) => healthOf(result.state, foe.id) < healthOf(ctx.state, foe.id)).map((foe) => foe.id);
  let { character } = result;
  let state: CombatState = { ...result.state, spellInFlight: undefined };

  if (hurt.length > 0) state = spendFirstHit(state);
  if (hurt.length > 0 && spell.damageType && hasPower(character, 'cinderwick')) {
    state = remember(state, { element: { ...recall(state).element, ...Object.fromEntries(hurt.map((id) => [id, spell.damageType!])) } });
  }
  if (hasPower(character, 'arcanists-study-2')) state = remember(state, { spellHurt: hurt });
  if (hasPower(character, 'arcanists-study-3') && takesAction(spell)) state = rememberTurn(state, { spells: (recallTurn(state).spells ?? 0) + 1 });
  if (hasPower(character, 'index-of-small-mistakes') && SAVES.has(spell.effectKey)) state = remember(state, { noSaves: ready.passed() });
  if (ready.slot && hasPower(character, 'spent-candle') && foes.some((foe) => (foeOf(state, foe.id)?.hp.current ?? 0) <= 0)) {
    character = patchSpellSlots(character, { [ready.slot]: (character.resources.spellSlots?.[ready.slot] ?? 0) + 1 });
    state = tell(worked(state, 'spent-candle'), t('combat.log.slotBack', { name: character.name, level: ready.slot }));
  }
  for (let n = flown?.crits ?? 0; n > 0 && state.status === 'active'; n--) ({ state, character } = critHit(state, character));
  ({ state, character } = hurtByOwnDie(state, character, ready.worst()));
  if (spell.effectKey === 'regrowth') ({ state, character } = healedSelf(state, character, character.hp.current - ready.character.hp.current));
  return { ...result, state, character, missed: spell.damageType !== undefined && !flown?.landed, crit: (flown?.crits ?? 0) > 0 };
}
