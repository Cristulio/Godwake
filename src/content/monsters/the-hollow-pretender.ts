import { MonsterSchema, type Monster } from '../../schemas/monster';

export const THE_HOLLOW_PRETENDER: Monster = MonsterSchema.parse({
  id: 'the-hollow-pretender',
  name: 'The Hollow Pretender',
  cr: '13',
  size: 'medium',
  creatureType: 'undead (usurper)',
  ac: 21,
  maxHp: 260,
  speed: 30,
  abilityScores: { str: 18, dex: 20, con: 19, int: 17, wis: 16, cha: 22 },
  passivePerception: 16,
  resistances: ['psychic', 'necrotic'],
  bossMechanic: 'battle-rage',
  actionsPerTurn: 2,
  gate: {
    whileAddAlive: 'mirror-double',
    damageTakenPct: 0.4,
    wardLabel: 'Kill the mirror-double first',
  },
  actions: [
    {
      kind: 'paralyze',
      name: 'Face Beneath',
      saveDC: 20,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'summon',
      name: 'Call the Court',
      summonDefId: 'mirror-double',
      count: 1,
      maxActive: 1,
      once: true,
    },
    {
      kind: 'debuff',
      name: 'Unmasking',
      condition: 'frightened',
      damage: '4d10+10',
      damageType: 'psychic',
      saveDC: 17,
      saveAbility: 'wis',
      durationRounds: 2,
      telegraph: {
        chargeText:
          "The Pretender takes hold of the edge of his mask and starts to lift. You'll see what's under it next turn.",
      },
    },
    {
      kind: 'multiattack',
      name: 'Borrowed Hands',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Borrowed Sword',
      attackBonus: 13,
      damage: '2d12+10',
      damageType: 'psychic',
      reach: 10,
    },
  ],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'Second Act',
      enterText:
        "The Pretender's mask splits, and there's another one under it. \"Did you think I'd only brought one?\"",
      transform: true,
      addActions: [
        {
          kind: 'summon',
          name: 'Fresh Faces',
          summonDefId: 'mirror-double',
          count: 1,
          maxActive: 1,
          once: true,
          telegraph: {
            chargeText:
              'The Pretender waves at the broken mirrors, and your reflection walks toward you in every one. It steps out next turn.',
          },
        },
      ],
    },
  ],
  flavorText:
    'He has ruled the Court in a hundred stolen faces and has none of his own. While a mirror double stands, most of your damage is lost.',
});
