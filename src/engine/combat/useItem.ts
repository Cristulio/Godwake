import type { DiceRoller } from '../dice';
import type { Character } from '../../types/character';
import type { CombatState, CombatLogEntry } from '../../types/combat';
import { getItem } from '../../content/items';
import { ragedHealAmount } from '../character/derived';
import {
  combatResult,
  patchActionEconomy,
  patchHp,
  patchResources,
  type CombatActionResult,
} from './types';
import { hasPower } from '../items/worn';
import { isPlayerParalyzed } from './holdPerson';
import { appendLog } from './log';
import { healedSelf } from './powers/healing';
import { isSpent, nameOf, spend, worked } from './powers/memory';
import { moveMade } from './powers/moves';
import { t, getLocalized } from '../../i18n';

export interface UseItemContext {
  roller: DiceRoller;
  character: Character;
  state: CombatState;
}

/**
 * Consume an item from inventory. Heal potions roll dice and restore HP;
 * Antitoxin grants per-combat poison immunity. The matching ItemRef is
 * removed from inventory and the appropriate action cost is spent.
 */
export function useConsumable(
  ctx: UseItemContext,
  inventoryIndex: number,
): CombatActionResult {
  const { roller, character, state } = ctx;
  let nextCharacter: Character = character;
  let healed = 0;
  const ref = nextCharacter.inventory[inventoryIndex];
  if (!ref) return combatResult(state, nextCharacter);
  const item = getItem(ref.itemId);
  if (item.kind !== 'consumable') return combatResult(state, nextCharacter);

  // Action economy check
  const doubled = firstPotionIsDouble(state, nextCharacter);
  const times = doubled ? 2 : 1;
  if (!doubled && item.actionCost === 'action' && nextCharacter.actionEconomy.actionUsed) {
    return combatResult(state, nextCharacter);
  }
  if (!doubled && item.actionCost === 'bonus' && nextCharacter.actionEconomy.bonusActionUsed) {
    return combatResult(state, nextCharacter);
  }

  const itemName = getLocalized('items', item.id, 'name', item.name);
  let logText = t('combat.log.useItem', { name: nextCharacter.name, item: itemName });

  if (item.effect === 'heal' && (item.healDice || item.healPercent)) {
    let rolled = 0;
    if (item.healDice) rolled = roller.roll(item.healDice).total;
    // Percentage rung (Superior/Vigor): half of max scales with the drinker
    // forever — no level-band dice to mistune. Additive with any flat dice.
    const pctHeal = item.healPercent
      ? Math.ceil((nextCharacter.hp.max * item.healPercent) / 100)
      : 0;
    // Rage halves what a draught restores (rounded up), it no longer locks it out.
    const restored = ragedHealAmount(nextCharacter, (rolled + pctHeal) * times);
    const before = nextCharacter.hp.current;
    const after = Math.min(nextCharacter.hp.max, before + restored);
    healed = after - before;
    nextCharacter = patchHp(nextCharacter, { current: after });
    logText += item.healDice
      ? t('combat.log.useItemHeal', {
          dice: item.healDice,
          roll: rolled,
          healed,
        })
      : t('combat.log.useItemHealPct', {
          pct: item.healPercent ?? 0,
          healed,
        });

    // Vigor's over-shield: temp HP as a fraction of max. Temp HP never stacks —
    // keep the larger of this grant and any pool already up (Hold-the-Wall rule).
    if (item.tempHpPercent) {
      const grant = Math.ceil((nextCharacter.hp.max * item.tempHpPercent) / 100) * times;
      if (grant > nextCharacter.hp.temp) {
        nextCharacter = patchHp(nextCharacter, { temp: grant });
        logText += t('combat.log.useItemTempHp', { n: grant });
      }
    }

    // Potion of Vitality regen tail: beyond the immediate knit above, bank a
    // slow restore for the next couple of player turns (ticked in turn.ts).
    // Rolled once here and applied flat each tick (mirrors Regrowth). Writes its
    // own resource fields — never Mending's stacks or Regrowth's counter — so
    // drinking it leaves any other active regen untouched.
    if (item.regenPerTurnDice && item.regenTurns) {
      const perTurn = roller.roll(item.regenPerTurnDice).total * times;
      nextCharacter = patchResources(nextCharacter, {
        vitalityRegenHealPerTurn: perTurn,
        vitalityRegenTurnsRemaining: item.regenTurns,
      });
      logText += t('combat.log.useItemVitality', { perTurn, turns: item.regenTurns });
    }
  } else if (ref.itemId === 'antitoxin') {
    // Per-combat poison immunity. Mirrors the Iron Stomach quirk's
    // poisonImmune path in applyDamage so the existing immune gate
    // handles both transparently. Cleared in combat resolution.
    nextCharacter = { ...nextCharacter, poisonImmuneEncounter: true };
    logText += t('combat.log.useItemAntitoxin');
  }

  // Encounter buffs (Elixir of Iron / Oil of Sharpness) — per-combat flat
  // effects on the antitoxin lifecycle (set here, cleared in combat
  // resolution). A re-drink keeps the stronger pour rather than stacking.
  if (item.encounterDamageReduction) {
    const hide = item.encounterDamageReduction * times;
    nextCharacter = {
      ...nextCharacter,
      damageReductionEncounter: Math.max(nextCharacter.damageReductionEncounter ?? 0, hide),
    };
    logText += t('combat.log.useItemIron', { n: hide });
  }
  if (item.encounterAttackBonus || item.encounterDamageBonus) {
    const hit = (item.encounterAttackBonus ?? 0) * times;
    const dmg = (item.encounterDamageBonus ?? 0) * times;
    nextCharacter = {
      ...nextCharacter,
      attackBonusEncounter: Math.max(nextCharacter.attackBonusEncounter ?? 0, hit),
      damageBonusEncounter: Math.max(nextCharacter.damageBonusEncounter ?? 0, dmg),
    };
    logText += t('combat.log.useItemOil', { hit, dmg });
  }

  // Spend action economy
  if (doubled) {
    logText += ` ${t('combat.log.twiceAsMuch', { item: nameOf('drunkards-hat') })}`;
  } else if (item.actionCost === 'action') {
    nextCharacter = patchActionEconomy(nextCharacter, { actionUsed: true });
  } else {
    nextCharacter = patchActionEconomy(nextCharacter, { bonusActionUsed: true });
  }

  // Remove one of this item from inventory (the specific index)
  nextCharacter = {
    ...nextCharacter,
    inventory: [
      ...nextCharacter.inventory.slice(0, inventoryIndex),
      ...nextCharacter.inventory.slice(inventoryIndex + 1),
    ],
  };

  const log: CombatLogEntry = {
    id: state.log.length + 1,
    kind: 'narration',
    text: logText,
  };

  const drunk = doubled ? spend(worked(state, 'drunkards-hat'), 'drunkards-hat') : state;
  return moveMade(ctx, healedSelf(appendLog(drunk, log), nextCharacter, healed), 'potion');
}

/** Drunkard's Hat: the first potion of the fight costs nothing and does twice as much. */
export function firstPotionIsDouble(state: CombatState, character: Readonly<Character>): boolean {
  return hasPower(character, 'drunkards-hat') && !isSpent(state, 'drunkards-hat') && !isPlayerParalyzed(character);
}
