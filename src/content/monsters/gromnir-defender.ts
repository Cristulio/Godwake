import { MonsterSchema, type Monster } from '../../schemas/monster';

export const GROMNIR_DEFENDER: Monster = MonsterSchema.parse({
  id: 'gromnir-defender',
  name: "Brogmar's Defender",
  cr: '12',
  size: 'medium',
  creatureType: 'humanoid (slain-god scion)',
  ac: 20,
  maxHp: 230,
  speed: 30,
  abilityScores: { str: 18, dex: 16, con: 18, int: 11, wis: 12, cha: 13 },
  passivePerception: 12,
  resistances: ['necrotic'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Cornered Fury',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Longsword',
      attackBonus: 13,
      damage: '2d8+8',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  flavorText:
    "He carries the Slain God's blood, same as you. You'd be on the same side if Brogmar hadn't told him that everyone outside is the enemy.",
});
