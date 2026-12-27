import { MonsterSchema, type Monster } from '../../schemas/monster';

export const ANIMATED_ARMOR: Monster = MonsterSchema.parse({
  id: 'animated-armor',
  name: 'Animated Armor',
  cr: '1',
  size: 'medium',
  creatureType: 'construct',
  ac: 15,
  maxHp: 26,
  speed: 25,
  abilityScores: { str: 14, dex: 11, con: 13, int: 1, wis: 3, cha: 1 },
  passivePerception: 6,
  actions: [
    {
      kind: 'attack',
      name: 'Iron Slam',
      attackBonus: 6,
      damage: '2d8+8',
      damageType: 'bludgeoning',
      reach: 5,
      telegraph: {
        chargeText: 'The armor lifts both fists above its helmet. They come down next turn.',
      },
    },
  ],
  immunities: ['poison', 'psychic'],
  flavorText:
    'A suit of armor with nobody inside. The mage has dozens guarding his vaults, because empty armor never steals.',
});
