import { MonsterSchema, type Monster } from '../../schemas/monster';

export const KUO_TOA_DEEPGUARD: Monster = MonsterSchema.parse({
  id: 'kuo-toa-deepguard',
  name: 'Drownfolk Deepguard',
  cr: '11',
  size: 'medium',
  creatureType: 'humanoid (drownfolk)',
  ac: 19,
  maxHp: 150,
  speed: 30,
  abilityScores: { str: 16, dex: 15, con: 16, int: 9, wis: 14, cha: 8 },
  passivePerception: 14,
  resistances: ['cold'],
  actions: [
    {
      kind: 'attack',
      name: 'Harpoon',
      attackBonus: 12,
      damage: '3d8+18',
      damageType: 'piercing',
      reach: 10,
      telegraph: {
        chargeText:
          'The deepguard plants its feet and pulls the harpoon back. It throws next turn.',
      },
    },
    {
      kind: 'debuff',
      name: 'Sticky Net',
      condition: 'restrained',
      saveDC: 18,
      saveAbility: 'dex',
      durationRounds: 2,
    },
  ],
  flavorText:
    'The drownfolk prayed to the dark water for a god and got Korvazel. This one throws a sticky net first, then the harpoon.',
});
