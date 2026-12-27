import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SKELETON: Monster = MonsterSchema.parse({
  id: 'skeleton',
  name: 'Skeleton',
  cr: '1/4',
  size: 'medium',
  creatureType: 'undead',
  ac: 13,
  maxHp: 18,
  speed: 30,
  abilityScores: { str: 10, dex: 14, con: 15, int: 6, wis: 8, cha: 5 },
  passivePerception: 9,
  actions: [
    {
      kind: 'attack',
      name: 'Rusty Shortsword',
      attackBonus: 5,
      damage: '1d8+2',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  vulnerabilities: ['bludgeoning'],
  immunities: ['poison'],
  flavorText:
    "The mage digs up his guards because the dead don't ask for wages. This one brought its own sword, rust and all.",
});
