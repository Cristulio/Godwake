import { MonsterSchema, type Monster } from '../../schemas/monster';

export const NIZIDRAMANIIYT: Monster = MonsterSchema.parse({
  id: 'nizidramaniiyt',
  name: 'Nethrazyl',
  cr: '14',
  size: 'huge',
  creatureType: 'dragon',
  ac: 21,
  maxHp: 310,
  speed: 40,
  abilityScores: { str: 23, dex: 14, con: 21, int: 16, wis: 15, cha: 18 },
  passivePerception: 18,
  immunities: ['poison'],
  resistances: ['acid'],
  actionsPerTurn: 2,
  actions: [
    {
      kind: 'debuff',
      name: 'Poison Breath',
      condition: 'poisoned',
      damage: '8d8+12',
      damageType: 'poison',
      saveDC: 20,
      saveAbility: 'con',
      durationRounds: 2,
      telegraph: {
        chargeText: 'Nethrazyl rears back and its throat glows green. The poison comes next turn.',
      },
    },
    {
      kind: 'debuff',
      name: 'Wing Buffet',
      condition: 'weakened',
      amount: 4,
      saveDC: 18,
      saveAbility: 'str',
      durationRounds: 2,
    },
    {
      kind: 'multiattack',
      name: 'Rend',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Long Bite',
      attackBonus: 15,
      damage: '2d12+10',
      damageType: 'piercing',
      reach: 10,
    },
  ],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'Cornered',
      enterText:
        'Nethrazyl gets up off the altar and shakes the rubble from its wings. "You woke me. Nobody does that twice."',
      bonusDamage: 3,
      acDelta: -1,
    },
  ],
  flavorText:
    "A dragon that moved into the elves' temple and uses the altar as a pillow. It takes a deep breath before the poison comes. Use that turn.",
});
