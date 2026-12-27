import { MonsterSchema, type Monster } from '../../schemas/monster';

export const FAMISHED_GHAST: Monster = MonsterSchema.parse({
  id: 'famished-ghast',
  name: 'Famished Ghast',
  cr: '1',
  size: 'medium',
  creatureType: 'undead',
  ac: 13,
  maxHp: 20,
  speed: 30,
  abilityScores: { str: 14, dex: 15, con: 12, int: 7, wis: 10, cha: 6 },
  passivePerception: 10,
  immunities: ['poison'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Frenzied Rake',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Hungry Claws',
      attackBonus: 5,
      damage: '1d6+3',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  flavorText:
    "A ghoul that hasn't eaten in months. It's thin and falls easily, but it claws twice a turn.",
});
