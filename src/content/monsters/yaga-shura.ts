import { MonsterSchema, type Monster } from '../../schemas/monster';

export const YAGA_SHURA: Monster = MonsterSchema.parse({
  id: 'yaga-shura',
  name: 'Hargan-Vor',
  cr: '16',
  size: 'huge',
  creatureType: 'giant (slain-god scion)',
  ac: 22,
  maxHp: 390,
  speed: 40,
  abilityScores: { str: 27, dex: 13, con: 23, int: 14, wis: 17, cha: 18 },
  passivePerception: 17,
  resistances: ['bludgeoning', 'slashing'],
  immunities: ['fire'],
  bossMechanic: 'battle-rage',
  actionsPerTurn: 2,
  gate: {
    whileAddAlive: 'heart-ember',
    damageTakenPct: 0.1,
    wardLabel: 'Destroy the heart-ember first',
  },
  phases: [
    {
      atHpPctBelow: 50,
      name: 'No Heart',
      enterText:
        'Hargan-Vor looks at the hole in his chest and laughs. "There\'s nothing in there! Keep digging!"',
      acDelta: -2,
      transform: true,
    },
  ],
  actions: [
    {
      kind: 'summon',
      name: 'Bare the Heart',
      summonDefId: 'heart-ember',
      count: 1,
      maxActive: 1,
      once: true,
      minRound: 1,
    },
    {
      kind: 'attack',
      name: 'Burning Boulder',
      attackBonus: 15,
      damage: '3d12+10',
      damageType: 'bludgeoning',
      range: [60, 240],
      telegraph: {
        chargeText:
          'Hargan-Vor pulls a block out of the city wall, and it catches fire in his hands. He throws it next turn.',
      },
    },
    {
      kind: 'attack',
      name: 'Burning Hammer',
      attackBonus: 15,
      damage: '2d12+10',
      damageType: 'fire',
      reach: 15,
    },
  ],
  flavorText:
    "He had his heart cut out so that nothing could kill him. It's burning in this room: put it out, or your blows do next to nothing.",
});
