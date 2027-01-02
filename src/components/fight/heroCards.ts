import type { useT } from '../../i18n/useT';
import { getMonster } from '../../content/monsters';
import { abilityModifier } from '../../types/abilities';
import { rageRoundsFor } from '../../engine/character/actions';
import { characterHasMechanic } from '../../engine/character/derived';
import { healSize } from '../../engine/character/heal';
import { bardInspirationDieSize, bardSongPower } from '../../engine/combat/bard';
import { huntersMarkDice } from '../../engine/combat/huntersMark';
import { martialOffenseAttackBonus, martialOffenseDamage } from '../../engine/combat/martialResource';
import { ELEMENTAL_BURN_TURNS, flurryStrikeCount, monkElementalBurnPerTurn, monkElementalBurstDice, monkKiSaveDC } from '../../engine/combat/monk';
import { divineSmiteDice, layOnHandsChunk, layOnHandsLeft } from '../../engine/combat/paladin';
import { WILD_SHAPE_ROUNDS, wildShapeTempHp } from '../../engine/combat/wildShape';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { attackDamage } from './cardDamage';

type T = ReturnType<typeof useT>['t'];

/** How likely the enemy is to fail the save against Stunning Strike, in percent. */
function stunChance(character: Character, state: CombatState, target: string | undefined): number {
  const foe = state.combatants.find((c) => c.id === target);
  if (foe?.kind !== 'monster') return 0;
  const fail = Math.min(1, Math.max(0, (monkKiSaveDC(character) - abilityModifier(getMonster(foe.instance.defId).abilityScores.con ?? 10) - 1) / 20));
  return Math.round(((foe.instance.legendaryResistances ?? 0) > 0 ? fail * fail : fail) * 100);
}

/** The slot a smite would take: the lowest one left, or the first when there are none. */
const smiteSlot = (c: Character) => ([1, 2, 3, 4, 5] as const).find((l) => (c.resources.spellSlots?.[l] ?? 0) > 0) ?? 1;

/** What each hero's own moves do, with today's numbers. `more` is what only fits in the note. */
export function heroMove(id: string, character: Character, state: CombatState, target: string | undefined, t: T): { says: string; more?: string } | null {
  const say = (key: string, params?: Record<string, string | number>) => ({ says: t(`fight.card.${key}`, params) });
  switch (id) {
    case 'second-wind': return say('secondWind', { a: healSize(character, 2 + character.level), b: healSize(character, 20 + character.level) });
    case 'surge': return say('surge');
    case 'offense': {
      const hit = martialOffenseAttackBonus(character);
      return say(character.classId === 'barbarian' ? 'offenseCleave' : hit ? 'offenseHit' : 'offense', { dmg: martialOffenseDamage(character), acc: hit * 5 });
    }
    case 'disrupt': return say('disrupt');
    case 'mark': return say('mark', { a: huntersMarkDice(character), b: huntersMarkDice(character) * 6 });
    case 'spells': return say('spells');
    case 'rage': {
      // Read off the real blow: a two-handed weapon adds more than the rule's own number.
      const n = rageRoundsFor(character), hit = (rageRoundsRemaining: number) => (target && attackDamage({ ...character, resources: { ...character.resources, rageRoundsRemaining } }, state, target)?.[0]) || 0;
      return { ...say('rage', { dmg: hit(n) - hit(0), n }), more: t(characterHasMechanic(character, 'reckless-attack') ? 'fight.more.rageReckless' : 'fight.more.rage') };
    }
    case 'cunning': return say('cunning');
    case 'flurry': return say('flurry', { n: flurryStrikeCount(character) });
    case 'patient': return say('patient');
    case 'stunning': return say('stunning', { n: stunChance(character, state, target) });
    case 'burst': {
      const dice = monkElementalBurstDice(character);
      return { ...say('burst', { a: dice, b: dice * 6 }), more: t('fight.more.burst', { burn: monkElementalBurnPerTurn(character), n: ELEMENTAL_BURN_TURNS }) };
    }
    case 'song-of-spite': case 'song-of-steel': return say(id, { n: bardSongPower(character) });
    case 'leaden-dirge': return say(id, { n: (bardInspirationDieSize(character) >= 10 ? 3 : 2) * 5 });
    case 'quickstep-reel': return say(id);
    case 'wild-shape': {
      const claws = target && attackDamage({ ...character, resources: { ...character.resources, wildShapeRoundsRemaining: WILD_SHAPE_ROUNDS } }, state, target);
      return say('wildShape', { hp: wildShapeTempHp(character), n: WILD_SHAPE_ROUNDS, dmg: claws ? t('combat.aim.range', { a: claws[0], b: claws[1] }) : '' });
    }
    case 'lay-on-hands': return say('layOnHands', { n: healSize(character, Math.min(layOnHandsLeft(character), layOnHandsChunk(character))) });
    case 'smite': {
      const dice = divineSmiteDice(character, smiteSlot(character));
      return say('smite', { a: dice, b: dice * 8 });
    }
    default: return null;
  }
}
