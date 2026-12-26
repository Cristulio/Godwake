import { MonsterSchema, type Monster } from '../../schemas/monster';

export const COWLED_MAGUS: Monster = MonsterSchema.parse({
  id: 'cowled-magus',
  name: 'Veiled Magus',
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 15,
  maxHp: 52,
  speed: 30,
  abilityScores: { str: 9, dex: 15, con: 13, int: 17, wis: 13, cha: 12 },
  passivePerception: 12,
  actions: [
    {
      kind: 'attack',
      name: 'Arcane Bolt',
      attackBonus: 6,
      damage: '2d6+5',
      damageType: 'force',
      range: [60, 120],
    },
  ],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'No More Rules',
      enterText:
        'The magus looks at his own blood on his glove. "This will have to go in the report."',
      replaceActions: true,
      addActions: [
        {
          kind: 'attack',
          name: 'Shatter Blast',
          attackBonus: 6,
          damage: '3d6+5',
          damageType: 'force',
          range: [60, 120],
          telegraph: {
            chargeText:
              'The magus pulls his hands apart and a ball of force swells between them. He throws it next turn.',
          },
        },
      ],
      acDelta: -1,
    },
  ],
  resistances: ['psychic'],
  flavorText:
    "He would rather have arrested you, there's less paperwork. Below half health he stops being careful and starts charging bigger blasts.",
});
