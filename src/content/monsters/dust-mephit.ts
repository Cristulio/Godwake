import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DUST_MEPHIT: Monster = MonsterSchema.parse({
  id: 'dust-mephit',
  name: 'Dust Mephit',
  cr: '1/8',
  size: 'small',
  creatureType: 'elemental',
  ac: 12,
  maxHp: 16,
  speed: 30,
  abilityScores: { str: 5, dex: 14, con: 10, int: 9, wis: 11, cha: 10 },
  passivePerception: 10,
  actions: [
    {
      kind: 'attack',
      name: 'Dive',
      attackBonus: 4,
      damage: '2d4+3',
      damageType: 'slashing',
      reach: 5,
      telegraph: {
        chargeText: 'The mephit flaps up to the ceiling and aims at you. It dives next turn.',
      },
    },
  ],
  immunities: ['poison'],
  flavorText:
    "A winged pest made of dust. The mage's lab is thick with them, and sweeping has never helped.",
});
