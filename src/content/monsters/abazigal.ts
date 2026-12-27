import { MonsterSchema, type Monster } from '../../schemas/monster';

export const ABAZIGAL: Monster = MonsterSchema.parse({
  id: 'abazigal',
  name: 'Korvazel',
  cr: '17',
  size: 'huge',
  creatureType: 'dragon (Slainkin)',
  ac: 23,
  maxHp: 430,
  speed: 40,
  abilityScores: { str: 24, dex: 12, con: 22, int: 16, wis: 15, cha: 19 },
  passivePerception: 17,
  immunities: ['lightning'],
  resistances: ['thunder', 'acid'],
  bossMechanic: 'battle-rage',
  actionsPerTurn: 2,
  phases: [
    {
      atHpPctBelow: 50,
      name: 'All Dragon',
      enterText:
        'Korvazel stops talking like a man halfway through a word. The rest of it is a roar.',
      acDelta: -2,
      transform: true,
    },
  ],
  actions: [
    {
      kind: 'debuff',
      name: 'Thunderous Roar',
      condition: 'frightened',
      saveDC: 21,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Lightning Breath',
      attackBonus: 15,
      damage: '5d10+12',
      damageType: 'lightning',
      reach: 15,
      telegraph: {
        chargeText:
          'Korvazel breathes in and his chest lights up blue. The lightning comes next turn.',
      },
    },
    {
      kind: 'attack',
      name: 'Bite and Claws',
      attackBonus: 16,
      damage: '2d12+12',
      damageType: 'piercing',
      reach: 10,
    },
  ],
  flavorText:
    "He took a dragon's shape and liked it too much to change back. When his chest glows, you have one turn before the lightning.",
});
