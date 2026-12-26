import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BUGBEAR_HEADSMAN: Monster = MonsterSchema.parse({
  id: 'bugbear-headsman',
  name: 'Bugbear Headsman',
  cr: '2',
  size: 'medium',
  creatureType: 'humanoid (goblinoid)',
  ac: 14,
  maxHp: 44,
  speed: 30,
  abilityScores: { str: 17, dex: 13, con: 14, int: 8, wis: 11, cha: 9 },
  passivePerception: 10,
  actions: [
    {
      kind: 'attack',
      name: "Headsman's Axe",
      attackBonus: 6,
      damage: '2d6+4',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'Blood-Mad',
      enterText:
        'The headsman looks at the blood on his hand. "Huh. That\'s mine." He lifts the axe.',
      replaceActions: true,
      addActions: [
        {
          kind: 'attack',
          name: 'Overhead Chop',
          attackBonus: 6,
          damage: '2d8+3',
          damageType: 'slashing',
          reach: 5,
          telegraph: {
            chargeText: 'The headsman raises the axe as high as it goes. It comes down next turn.',
          },
        },
      ],
      acDelta: -2,
    },
  ],
  flavorText:
    "The mage's executioner, bored of his own job. Below half health he wakes up and lifts the axe for one slow, heavy chop.",
});
