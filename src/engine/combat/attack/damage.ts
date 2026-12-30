import type { Character } from '../../../types/character';
import type {
  Combatant,
  CombatState,
  DamageTrait,
  DamageTraitEvent,
  MonsterCombatant,
  MonsterInstance,
} from '../../../types/combat';
import type { DamageType } from '../../../types/damage';
import { characterBlessingMods } from '../../character/blessings';
import { characterHasMechanic } from '../../character/derived';
import { getMonster } from '../../../content/monsters';
import { playSfx } from '../../audio';
import { isRehearsal } from '../rehearsal';
import { OFF_BALANCE_MULT } from '../guard';
import { appendLog } from '../log';
import { patchActionEconomy, patchDelveBudgets, patchHp } from '../types';
import { useMetaStore } from '../../../stores/metaStore';
import { wearsHeavierThanLight } from '../../character/equip';
import { paladinAuraDamageReduction, reconcileVow } from '../paladin';
import { bardSteelReduction, dreadTerrorBonus } from '../bard';
import { characterCampBoonMods } from '../../character/campBoons';
import { afterHit, afterKill, finishes, raise, sizeUp, type Blow } from '../powers/damage';
import { afterFight, comeBack, countLost, payLater, refuseDeath, rememberHurt } from '../powers/health';
import { nameOf, recall, worked } from '../powers/memory';
import { getLocalized, t } from '../../../i18n';

const UNCANNY_DODGE_LEVEL = 5;

export function nextLogId(state: CombatState): number {
  return state.log.length + 1;
}

const MAX_TRAIT_EVENTS = 20;

export interface TypedDamage {
  amount: number;
  type: DamageType;
}

export interface DamageResult {
  state: CombatState;
  character: Character;
  /** Damage left after traits, wards and guards, before temp HP and overkill. */
  landed: number;
  /** What the target's traits did, ready to follow the damage line. Empty when they did nothing. */
  note: string;
}

/** What a paladin's aura and the padding camp boons take off every blow. */
export function silentGuard(character: Readonly<Character>): number {
  return paladinAuraDamageReduction(character) + (characterCampBoonMods(character).damageReduction ?? 0);
}

export function damageTrait(defId: string, type: DamageType): DamageTrait | undefined {
  const def = getMonster(defId);
  if (def.immunities?.includes(type)) return 'immune';
  if (def.resistances?.includes(type)) return 'resisted';
  if (def.vulnerabilities?.includes(type)) return 'weak';
  return undefined;
}

export function damageAfterTrait(amount: number, trait: DamageTrait | undefined): number {
  if (trait === 'immune') return 0;
  if (trait === undefined || amount <= 0) return amount;
  return Math.max(1, Math.floor(trait === 'weak' ? amount * 1.5 : amount / 2));
}

/** For blows whose damage line was written before they landed. */
export function logTraitNote(
  state: CombatState,
  name: string,
  type: DamageType,
  damaged: DamageResult,
): CombatState {
  if (damaged.note === '') return state;
  return appendLog(state, {
    id: nextLogId(state),
    kind: 'damage',
    text:
      t('combat.log.takesDamage', { name, dmg: damaged.landed, type: t(`combat.dmgOf.${type}`) }) +
      damaged.note,
  });
}

/** What keeps the monster warded right now, in the player's language; undefined once that add is dead. */
export function wardLabel(state: CombatState, instance: MonsterInstance): string | undefined {
  const gate = getMonster(instance.defId).gate;
  const held =
    gate &&
    state.combatants.some(
      (c) =>
        c.kind === 'monster' &&
        c.instance.hp.current > 0 &&
        c.instance.defId === gate.whileAddAlive,
    );
  return held ? getLocalized('monsters', instance.defId, 'wardLabel', gate.wardLabel) : undefined;
}

export function applyDamage(
  state: CombatState,
  targetId: string,
  /** A plain number is damage without a type: no trait changes it. */
  damage: number | readonly TypedDamage[],
  character: Readonly<Character>,
  /** For damage on an enemy: how it gets there. */
  blow: Blow = {},
): DamageResult {
  const parts = typeof damage === 'number' ? [] : damage;
  let amount = typeof damage === 'number' ? damage : damage.reduce((sum, p) => sum + p.amount, 0);
  let note = '';
  let nextCharacter: Character = character;
  let next: CombatState = { ...state, combatants: state.combatants.map((c) => ({ ...c })) };
  const target = next.combatants.find((c) => c.id === targetId);
  if (!target) return { state, character: nextCharacter, landed: 0, note };

  if (target.kind === 'monster') {
    const mc = target as MonsterCombatant;
    const wasAlive = mc.instance.hp.current > 0;
    const show = (change: Omit<DamageTraitEvent, 'id' | 'targetId'>) => {
      const events = next.damageTraitEvents ?? [];
      next.damageTraitEvents = [
        ...events,
        { id: (events.at(-1)?.id ?? 0) + 1, targetId, ...change },
      ].slice(-MAX_TRAIT_EVENTS);
    };
    for (const part of parts) {
      const trait = damageTrait(mc.instance.defId, part.type);
      if (trait === undefined || part.amount <= 0) continue;
      const to = damageAfterTrait(part.amount, trait);
      amount += to - part.amount;
      note += ` ${t(`combat.log.trait.${trait}`, { type: t(`combat.dmg.${part.type}`), from: part.amount, to })}`;
      show({ trait, damageType: part.type, from: part.amount, to });
    }
    // boss-framework: a condition gate negates / heavily reduces incoming damage
    // while its linked add (a hidden heart, a statue, a weak-point) still lives.
    // The ward line tells the player WHY the blow glanced off — kill the add to
    // drop the gate, then damage lands in full. Single chokepoint, so it covers
    // weapon hits, spell damage and splash alike.
    let effectiveAmount = amount;
    const label = wardLabel(next, mc.instance);
    if (label !== undefined && amount > 0) {
      const taken = getMonster(mc.instance.defId).gate?.damageTakenPct ?? 0;
      effectiveAmount = Math.floor(amount * taken);
      next = appendLog(next, {
        id: next.log.length + 1,
        kind: 'system',
        text:
          effectiveAmount <= 0
            ? t('combat.log.wardHold', { name: mc.instance.displayName, label })
            : t('combat.log.wardPartial', {
                name: mc.instance.displayName,
                eff: effectiveAmount,
                amount,
                label,
              }),
      });
    }
    // College of Whispers — Words of Terror (L3): the bard's blows + workings
    // bite a frightened foe deeper. At the single damage chokepoint, so it rides
    // spells, Vicious Mockery and the Spite pulse alike — only when damage is
    // already landing, so a full boss ward-hold stays held. No-op for any build
    // without it or against an unfrightened foe.
    if (effectiveAmount > 0) {
      const terror = dreadTerrorBonus(nextCharacter);
      if (terror > 0 && mc.instance.conditions.some((c) => c.name === 'frightened')) {
        effectiveAmount += terror;
      }
    }
    const before = mc.instance;
    const raised = raise(next, nextCharacter, before, effectiveAmount, blow);
    next = sizeUp(raised.state, nextCharacter, before, blow);
    effectiveAmount = raised.amount;
    note += raised.note;
    // Its charged blow met the hero's guard: this is the opening that buys.
    const opening = mc.instance.offBalance ? effectiveAmount * (OFF_BALANCE_MULT - 1) : 0;
    if (opening > 0) {
      const from = effectiveAmount;
      effectiveAmount += opening;
      note += ` ${t('combat.log.offBalanceHit', { from, to: effectiveAmount })}`;
      show({ trait: 'offBalance', from, to: effectiveAmount });
    }
    const remainingTemp = Math.max(0, mc.instance.hp.temp - effectiveAmount);
    const overflow = Math.max(0, effectiveAmount - mc.instance.hp.temp);
    mc.instance = {
      ...mc.instance,
      hp: {
        ...mc.instance.hp,
        temp: remainingTemp,
        current: Math.max(0, mc.instance.hp.current - overflow),
      },
    };
    if (effectiveAmount > 0 && finishes(next, nextCharacter, mc.instance.hp.current, mc.instance.hp.max, blow)) {
      mc.instance = { ...mc.instance, hp: { ...mc.instance.hp, current: 0 } };
      note += ` ${t('combat.log.finishes', { item: nameOf('reavers-chain'), target: mc.instance.displayName })}`;
      next = worked(next, 'reavers-chain');
    }
    next = afterHit(next, nextCharacter, targetId, blow);
    if (wasAlive && mc.instance.hp.current === 0) {
      playSfx('monster_death');
      // Codex: count one defeat per monster instance felled. Wrapped in
      // try/catch so engine tests that don't instantiate the meta store
      // (none today, but future ones may) don't fall over.
      try {
        if (!isRehearsal()) useMetaStore.getState().recordMonsterDefeat(mc.instance.defId);
      } catch {
        /* meta store unavailable — non-fatal */
      }
      // Paladin Oath of Vengeance — Relentless Avenger (L10): the single death
      // chokepoint for player-dealt damage, so a kill by any source (weapon,
      // smite, splash/cleave, spell) leaps the vow the same turn to the next-
      // deadliest living foe. The just-felled monster is at 0 HP, so the scan
      // skips it; no-op for any build without the L10 mechanic.
      next = reconcileVow(next, nextCharacter);
      const spare = Math.max(0, effectiveAmount - before.hp.temp - before.hp.current);
      ({ state: next, character: nextCharacter } = afterKill(next, nextCharacter, targetId, spare, blow));
    }
    return { state: next, character: nextCharacter, landed: effectiveAmount, note };
  }

  // Player target.
  // Disengage: one-shot incoming damage reduction. Consumes on first hit
  // received, even if that hit was already going to be 0 — the rogue paid
  // a bonus action for it.
  const reduction = nextCharacter.incomingDamageReduction ?? 0;
  let workingAmount = amount;
  // Guard halves the blow as it comes in, so whatever else the hero has up
  // (Brace, an aura, a song) still takes its full bite out of what is left.
  if (nextCharacter.guarding && workingAmount > 0) {
    const whole = recall(next).fullGuard === true;
    const halved = whole ? 0 : Math.floor(workingAmount / 2);
    next = appendLog(next, {
      id: next.log.length + 1,
      kind: 'system',
      text: whole ? t('combat.log.guardWhole', { from: workingAmount }) : t('combat.log.guardHalf', { from: workingAmount, to: halved }),
    });
    workingAmount = halved;
  }
  if (reduction > 0) {
    workingAmount = Math.max(0, workingAmount - reduction);
    nextCharacter = { ...nextCharacter, incomingDamageReduction: 0 };
    next = appendLog(next, {
      id: next.log.length + 1,
      kind: 'system',
      text: t('combat.log.disengage', { name: nextCharacter.name, reduction }),
    });
  }
  // Paladin Oath of the Bulwark — Unbreakable Aura, and the padding camp boons:
  // a flat cushion shaves every incoming hit (a persistent passive, so it gets
  // no line of its own, only a few words on the damage line). Never below zero.
  const auraReduction = silentGuard(nextCharacter);
  if (auraReduction > 0 && workingAmount > 0) {
    workingAmount = Math.max(0, workingAmount - auraReduction);
  }
  // Bard — Song of Steel: while the fortifying march plays, every incoming blow
  // is dulled by a flat amount (the answer to "mobs destroy me", L1, both
  // colleges). Logged per blow, unlike the silent paladin aura — hearing the
  // music work IS the redesign's point. Never below zero.
  const steelReduction = bardSteelReduction(nextCharacter);
  if (steelReduction > 0 && workingAmount > 0) {
    const dulled = Math.max(0, workingAmount - steelReduction);
    next = appendLog(next, {
      id: next.log.length + 1,
      kind: 'system',
      text: t('combat.log.songSteelDull', { n: workingAmount - dulled }),
    });
    workingAmount = dulled;
  }
  // Elixir of Iron: iron-tempered skin shaves every blow for the rest of this
  // combat. Logged per blow like the Song of Steel — the player paid gold for
  // this fight's hide and should see it hold. Stacks with the shaves above;
  // never below zero. Cleared in combat resolution (evaluateCombatEnd).
  const ironReduction = nextCharacter.damageReductionEncounter ?? 0;
  if (ironReduction > 0 && workingAmount > 0) {
    const blunted = Math.max(0, workingAmount - ironReduction);
    next = appendLog(next, {
      id: next.log.length + 1,
      kind: 'system',
      text: t('combat.log.elixirIronDull', { n: workingAmount - blunted }),
    });
    workingAmount = blunted;
  }
  // Rogue Evasion (L10+): a boss's CHARGED special is telegraphed a full turn
  // ahead — the rogue reads the wind-up and rolls clear, taking only half. Fires
  // only inside the charged-special window (set in monsterAttack) and does NOT
  // spend the reaction, so it stacks with Uncanny Dodge answering an ordinary hit
  // the same round. When it fires it stands in for Uncanny Dodge on this blow (no
  // double-halving to a quarter).
  const evasionApplies =
    state.evasionWindowActive === true &&
    nextCharacter.classId === 'rogue' &&
    characterHasMechanic(nextCharacter, 'evasion') &&
    !wearsHeavierThanLight(nextCharacter) &&
    workingAmount > 0;
  if (evasionApplies) {
    const evaded = Math.floor(workingAmount / 2);
    next = appendLog(next, {
      id: next.log.length + 1,
      kind: 'system',
      text: t('combat.log.evasion', { name: nextCharacter.name, from: workingAmount, to: evaded }),
    });
    workingAmount = evaded;
  }
  if (
    !evasionApplies &&
    nextCharacter.classId === 'rogue' &&
    nextCharacter.level >= UNCANNY_DODGE_LEVEL &&
    !nextCharacter.actionEconomy.reactionUsed &&
    !wearsHeavierThanLight(nextCharacter) &&
    workingAmount > 0
  ) {
    const halved = Math.floor(workingAmount / 2);
    next = appendLog(next, {
      id: next.log.length + 1,
      kind: 'system',
      text: t('combat.log.uncannyDodge', { name: nextCharacter.name, from: workingAmount, to: halved }),
    });
    workingAmount = halved;
    nextCharacter = patchActionEconomy(nextCharacter, { reactionUsed: true });
  }
  const split = payLater(next, nextCharacter, workingAmount);
  const taken = loseHealth(split.state, nextCharacter, split.now);
  return { ...taken, state: rememberHurt(taken.state, taken.character, workingAmount), landed: workingAmount, note };
}

/** Damage that nothing takes anything off any more: temporary HP first, then the hero's own. */
export function loseHealth(state: CombatState, character: Character, amount: number): CombatEndResult {
  let next = countLost(state, character, amount);
  let nextCharacter = character;
  const remainingTemp = Math.max(0, nextCharacter.hp.temp - amount);
  const overflow = Math.max(0, amount - nextCharacter.hp.temp);
  const wouldFall =
    nextCharacter.hp.current - overflow <= 0 && nextCharacter.hp.current > 0;

  if (wouldFall) {
    const spared = refuseDeath(next, nextCharacter);
    if (spared) return { state: spared.state, character: patchHp(spared.character, { temp: remainingTemp, current: 1 }) };
    const stabilise = tryConsumeStabilise(nextCharacter);
    if (stabilise.spent) {
      nextCharacter = patchHp(stabilise.character, { temp: remainingTemp, current: 1 });
      next = appendLog(next, {
        id: next.log.length + 1,
        kind: 'system',
        text: t('combat.log.stabilise', { name: nextCharacter.name }),
      });
      return { state: next, character: nextCharacter };
    }
    const back = comeBack(next, nextCharacter);
    if (back) return back;
  }
  nextCharacter = patchHp(nextCharacter, {
    temp: remainingTemp,
    current: Math.max(0, nextCharacter.hp.current - overflow),
  });

  // Defender Hold the Wall (L10): the first time this fight the fighter is driven
  // below half HP (and is still standing), a second wind of grit girds them with
  // temp HP equal to their level. One-shot per combat (CombatState flag). Temp HP
  // doesn't stack — take the larger of any pool already up.
  const halfMax = nextCharacter.hp.max / 2;
  const droppedBelowHalf =
    character.hp.current > halfMax &&
    nextCharacter.hp.current > 0 &&
    nextCharacter.hp.current <= halfMax;
  if (
    droppedBelowHalf &&
    !next.holdTheWallUsed &&
    characterHasMechanic(nextCharacter, 'hold-the-wall')
  ) {
    const grant = nextCharacter.level;
    if (grant > nextCharacter.hp.temp) {
      nextCharacter = patchHp(nextCharacter, { temp: grant });
    }
    next = { ...next, holdTheWallUsed: true };
    next = appendLog(next, {
      id: next.log.length + 1,
      kind: 'system',
      text: t('combat.log.holdTheWall', { name: nextCharacter.name, n: grant }),
    });
  }
  return { state: next, character: nextCharacter };
}

/** Default auto-stabilise charges granted per delve before bonuses stack. */
export const BASE_STABILISE_CHARGES = 2;

/**
 * Spend a stabilise charge if any are available. Available =
 * BASE_STABILISE_CHARGES (free per delve) + extraStabiliseCharges (from
 * Atlas's Patience stacks) + delveStabiliseBonus (Hardier Soul) -
 * stabilisesUsed. Returns the (possibly patched) character and a flag.
 */
function tryConsumeStabilise(
  character: Readonly<Character>,
): { spent: boolean; character: Character } {
  const blessingExtra = characterBlessingMods(character).extraStabiliseCharges ?? 0;
  const upgradeExtra = character.delveStabiliseBonus ?? 0;
  const used = character.delveBudgets?.stabilisesUsed ?? 0;
  const available = BASE_STABILISE_CHARGES + blessingExtra + upgradeExtra - used;
  if (available <= 0) return { spent: false, character };
  return {
    spent: true,
    character: patchDelveBudgets(character, { stabilisesUsed: used + 1 }),
  };
}

function isDead(c: Combatant, character: Readonly<Character>): boolean {
  if (c.kind === 'player') return character.hp.current <= 0;
  return c.instance.hp.current <= 0;
}

export interface CombatEndResult {
  state: CombatState;
  character: Character;
}

/**
 * Strip every per-combat effect (Antitoxin's immunity, Elixir of Iron's hide,
 * Oil of Sharpness's edge, the seal on blessings) — called from both resolution paths AND
 * at combat start so a drink never leaks into the next fight. No-op when nothing
 * is active. Does NOT touch conditions: combat START must faithfully honor a
 * pre-applied condition on the character (see {@link clearEncounterEffects},
 * which clears conditions only at fight's END).
 */
export function clearEncounterConsumables(character: Readonly<Character>): Character {
  if (
    !character.poisonImmuneEncounter &&
    !character.blessingsSealed &&
    !character.damageReductionEncounter &&
    !character.attackBonusEncounter &&
    !character.damageBonusEncounter
  ) {
    return character;
  }
  return {
    ...character,
    poisonImmuneEncounter: false,
    blessingsSealed: false,
    damageReductionEncounter: 0,
    attackBonusEncounter: 0,
    damageBonusEncounter: 0,
  };
}

/**
 * Fight's-end cleanup: consumables PLUS any lingering combat conditions
 * (poison/blind/frighten/weaken/restrain). A debuff landed on the enemy's
 * killing-turn must not ride on the character into the next room's combat, so we
 * wipe conditions when the fight resolves — not at combat start, which must keep
 * a deliberately pre-applied condition intact.
 */
export function clearEncounterEffects(character: Readonly<Character>): Character {
  const cleared = clearEncounterConsumables(character);
  return cleared.conditions.length > 0 ? { ...cleared, conditions: [] } : cleared;
}

export function evaluateCombatEnd(
  state: CombatState,
  character: Readonly<Character>,
): CombatEndResult {
  if (state.status !== 'active') return { state, character };
  let nextCharacter: Character = character;
  const allMonstersDead = state.combatants
    .filter((c) => c.kind === 'monster')
    .every((c) => isDead(c, nextCharacter));
  if (allMonstersDead) {
    nextCharacter = clearEncounterEffects(nextCharacter);
    return afterFight(
      appendLog(
        { ...state, status: 'player-victory' },
        { id: nextLogId(state), kind: 'system', text: t('combat.log.victory') },
      ),
      nextCharacter,
    );
  }
  if (nextCharacter.hp.current <= 0) {
    nextCharacter = clearEncounterEffects(nextCharacter);
    return {
      state: appendLog(
        { ...state, status: 'player-defeat' },
        { id: nextLogId(state), kind: 'system', text: t('combat.log.defeat') },
      ),
      character: nextCharacter,
    };
  }
  return { state, character: nextCharacter };
}
