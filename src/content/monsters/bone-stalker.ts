import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BONE_STALKER: Monster = MonsterSchema.parse({
  id: 'bone-stalker',
  name: 'Bone Stalker',
  cr: '1',
  size: 'medium',
  creatureType: 'undead',
  ac: 12,
  maxHp: 28,
  speed: 25,
  abilityScores: { str: 14, dex: 10, con: 13, int: 5, wis: 8, cha: 5 },
  passivePerception: 9,
  actions: [
    {
      kind: 'attack',
      name: 'Crushing Jaws',
      attackBonus: 5,
      damage: '1d10+3',
      damageType: 'bludgeoning',
      reach: 5,
    },
  ],
  vulnerabilities: ['bludgeoning'],
  immunities: ['poison'],
  flavorText:
    "A dog's skeleton that somebody wired together and sent out hunting. It has no nose left, so it listens for your heart.",
});
