import { kindleMending } from '../mending';
import { getSpell } from '../../../content/spells';
import { appendLog, markPlayerLog } from '../log';
import { characterAffixMods } from '../../items/affixMods';
import { t } from '../../../i18n';
import { clawsAfter } from '../powers/claws';
import { moveMade } from '../powers/moves';
import { coinFalls, coinFell } from '../powers/luck';
import { castOften, readySpell, settleSpell } from '../powers/spells';
import { heal } from '../../character/heal';
import { patchActionEconomy, patchSpellSlots } from '../types';
import type { SpellSlotLevel } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import { type CastResult, type CastSpellContext, attachSpellEffects, canCastSpell, findMonster, nextLogId, necromancyLifestealPct } from './helpers';
import { castFireBolt } from './fireBolt';
import { castMagicMissile } from './magicMissile';
import { castBurningHands } from './burningHands';
import { castShield } from './shield';
import { castMageArmor } from './mageArmor';
import { castHoldPerson } from './holdPerson';
import { castMistyStep } from './mistyStep';
import { castScorchingRay } from './scorchingRay';
import { castBlur } from './blur';
import { castMirrorImage } from './mirrorImage';
import { castFireball } from './fireball';
import { castLightningBolt } from './lightningBolt';
import {
  castCataclysm,
  castGlacialCone,
  castRimeBlast,
  castStormcrash,
  castSunfireBurst,
  castThunderwave,
} from './highLevelBlasts';
import {
  castDissolution,
  castForceLance,
  castSoulSnare,
  castVoidRay,
  castWither,
} from './highLevelStrikes';
import { castExsanguinate, castVampiricTouch } from './lifeDrain';
import {
  castApotheosis,
  castGreatBear,
  castShapeChange,
  castTimeStop,
  castUnmake,
} from './ninthLevel';
import { castPowerWordKill } from './powerWordKill';
import { castRegrowth } from './regrowth';
import { castEntangle } from './entangle';
import { castSpiritBeast } from './spiritBeast';
import { castViciousMockery } from './viciousMockery';

/**
 * Cast a known spell. Stamps every roll/damage line the cast produced as the
 * player's own (markPlayerLog) so the combat log renders the hero's spell hits
 * and the damage they deal dominant over the enemy's lines — the choke point
 * that covers every spell at once, the new ones included. The same choke point
 * applies the Soulthirst spell vamp, so no handler carries heal plumbing.
 */
export function castSpell(ctx: CastSpellContext): CastResult {
  const spell = castAlone(ctx);
  return spell.cast ? moveMade(ctx, clawsAfter(ctx, castAgain(ctx, spell)), ctx.spellId) : spell;
}

/** Tyche's Coin: a spell that everybody resisted may be thrown again at once, for nothing. */
function castAgain(ctx: CastSpellContext, spell: CastResult): CastResult {
  const { state, character } = spell;
  if (!spell.missed || !coinFalls(state, character)) return spell;
  const { level, castTime } = getSpell(ctx.spellId), spent = character.actionEconomy, slots = character.resources.spellSlots;
  const at = level as SpellSlotLevel;
  const lent = patchActionEconomy(level > 0 ? patchSpellSlots(character, { [at]: (slots?.[at] ?? 0) + 1 }) : character, castTime === 'bonus' ? { bonusActionUsed: false } : { actionUsed: false });
  const again = castAlone({ ...ctx, state: coinFell(state, character), character: lent });
  if (!again.cast) return spell;
  const settled = { ...again.character, actionEconomy: spent };
  return { ...again, character: level > 0 ? patchSpellSlots(settled, { [at]: slots?.[at] ?? 0 }) : settled };
}

/** The spell by itself, without the attack that some gear adds to it. */
export function castAlone(ctx: CastSpellContext): CastResult {
  const refused: CastResult = { state: ctx.state, character: ctx.character, cast: false };
  if (!canCastSpell(ctx.character, ctx.spellId, ctx.state).ok) return refused;
  const beforeLog = new Set(ctx.state.log);
  const hpBefore = monsterHpById(ctx.state);
  const ready = readySpell(ctx);
  const often = ready?.state.spellInFlight?.shared || ready?.state.spellInFlight?.echo;
  let result = ready && often ? castOften(ready, runCast) : runCast(ready ?? ctx);
  // A handler may give up after spending the slot; a spell that did not happen
  // must hand back exactly what came in.
  if (!result.cast) return refused;
  if (ready) result = settleSpell(ctx, ready, result);
  const dealt = damageDealt(result.state, hpBefore);
  if (dealt > 0 && characterAffixMods(result.character).regenPerTurn > 0) {
    result = { ...result, state: kindleMending(result.state, result.character) };
  }
  const drunk = applySpellLifesteal(result, dealt);
  return { ...drunk, verdict: result.verdict, missed: result.missed, crit: result.crit, state: markPlayerLog(drunk.state, beforeLog) };
}

function isLiveFoe(state: CombatState, id: string): boolean {
  return (findMonster(state, id)?.instance.hp.current ?? 0) > 0;
}

/** Live monster HP keyed by combatant id — the pre-cast baseline the vamp diff reads. */
function monsterHpById(state: CombatState): Map<string, number> {
  const hp = new Map<string, number>();
  for (const c of state.combatants) {
    if (c.kind === 'monster') hp.set(c.id, Math.max(0, c.instance.hp.current));
  }
  return hp;
}

/** HP the foes who were there before the cast have lost to it. */
function damageDealt(state: CombatState, hpBefore: Map<string, number>): number {
  const after = monsterHpById(state);
  let dealt = 0;
  for (const [id, before] of hpBefore) dealt += Math.max(0, before - (after.get(id) ?? 0));
  return dealt;
}

/**
 * Soulthirst (spellLifestealPct gear): heal the caster for a fraction of the
 * damage the cast dealt, min 1 whenever any landed, capped at max HP — the
 * spell-side mirror of the Vampiric weapon drink in playerAttack. "Dealt" is
 * the summed HP the pre-cast monsters lost (AOE included; a monster the cast
 * summoned or that left the field can only shrink its own term to zero, never
 * pollute the sum). Life Drain's inherent half-damage heal raises the CASTER's
 * HP, not a monster's, so it stacks on top untouched.
 */
function applySpellLifesteal(result: CastResult, dealt: number): CastResult {
  // Soulthirst gear + the Necromancy school's Grim Harvest sum into one drink.
  const pct =
    characterAffixMods(result.character).spellLifestealPct +
    necromancyLifestealPct(result.character);
  if (pct <= 0) return result;
  const { character } = result;
  if (dealt <= 0) return result;

  const fed = heal(character, Math.max(1, Math.floor((dealt * pct) / 100)));
  const restored = fed.hp.current - character.hp.current;
  if (restored <= 0) return result;
  const logged = appendLog(result.state, {
    id: nextLogId(result.state),
    kind: 'system',
    text: t('combat.log.spellLifesteal', {
      name: character.name,
      amount: restored,
    }),
  });
  // The damage cast already set spellEffectEvent (its own number/look on the
  // foe), so the heal rides the additive batch channel rather than clobbering
  // it — the vamp heal's HP gain wouldn't otherwise float reliably (an AoE
  // commit can advance the player sprite's prevHp before the hpDelta path floats
  // it). One explicit green heal number on the player, the foe's float intact.
  const state = attachSpellEffects(logged, [
    { kind: 'sustain-heal', attackerId: 'player', targetId: 'player', heal: restored },
  ]);
  return {
    state,
    character: fed,
    cast: true,
  };
}

/**
 * Spell-by-spell switch — slot consumption and action marking handled inside
 * each branch so spells with unique cost shapes (e.g., Shield as a future
 * reaction) stay flexible. Returns updated combat state.
 */
function runCast(ctx: CastSpellContext): CastResult {
  const check = canCastSpell(ctx.character, ctx.spellId);
  if (!check.ok) return { state: ctx.state, character: ctx.character, cast: false };

  const { character, state, spellId, roller } = ctx;

  const spell = getSpell(spellId);
  if (spell.target === 'single' && ctx.targetId && !isLiveFoe(state, ctx.targetId)) {
    return { state, character, cast: false };
  }
  switch (spell.effectKey) {
    case 'fire-bolt':
      return castFireBolt(ctx);
    case 'magic-missile':
      return castMagicMissile(ctx);
    case 'burning-hands':
      return castBurningHands(ctx);
    case 'shield':
      return castShield(character, state);
    case 'mage-armor':
      return castMageArmor(character, state);
    case 'hold-person':
      return castHoldPerson(ctx);
    case 'misty-step':
      return castMistyStep(character, state);
    case 'scorching-ray':
      return castScorchingRay(ctx);
    case 'blur':
      return castBlur(character, state);
    case 'mirror-image':
      return castMirrorImage(character, state);
    case 'fireball':
      return castFireball(ctx);
    case 'lightning-bolt':
      return castLightningBolt(ctx);
    case 'rime-blast':
      return castRimeBlast(ctx);
    case 'force-lance':
      return castForceLance(ctx);
    case 'glacial-cone':
      return castGlacialCone(ctx);
    case 'void-ray':
      return castVoidRay(ctx);
    case 'sunfire-burst':
      return castSunfireBurst(ctx);
    case 'dissolution':
      return castDissolution(ctx);
    case 'stormcrash':
      return castStormcrash(ctx);
    case 'soul-snare':
      return castSoulSnare(ctx);
    case 'cataclysm':
      return castCataclysm(ctx);
    case 'wither':
      return castWither(ctx);
    case 'vampiric-touch':
      return castVampiricTouch(ctx);
    case 'exsanguinate':
      return castExsanguinate(ctx);
    case 'apotheosis':
      return castApotheosis(character, state);
    case 'unmake':
      return castUnmake(ctx);
    case 'power-word-kill':
      return castPowerWordKill(ctx);
    case 'time-stop':
      return castTimeStop(character, state);
    case 'shape-change':
      return castShapeChange(character, state);
    case 'great-bear':
      return castGreatBear(character, state);
    // Druid signature workings.
    case 'regrowth':
      return castRegrowth(ctx);
    case 'entangle':
      return castEntangle(ctx);
    case 'summon-beast':
      return castSpiritBeast(ctx);
    // Bard signature workings.
    case 'vicious-mockery':
      return castViciousMockery(ctx);
    case 'thunder-wave':
      return castThunderwave(ctx);
    default:
      // Exhaustive guard — if a new effectKey is added, this branch becomes
      // unreachable but keeps the switch honest.
      void roller;
      return { state, character, cast: false };
  }
}
