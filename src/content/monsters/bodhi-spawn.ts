import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BODHI_SPAWN: Monster = MonsterSchema.parse({
  id: 'bodhi-spawn',
  name: "Velora's Spawn",
  cr: '9',
  size: 'medium',
  creatureType: 'undead',
  ac: 17,
  maxHp: 130,
  speed: 35,
  abilityScores: { str: 16, dex: 18, con: 16, int: 11, wis: 12, cha: 15 },
  passivePerception: 13,
  resistances: ['necrotic'],
  actions: [
    {
      kind: 'attack',
      name: 'Rending Bite',
      attackBonus: 11,
      damage: '2d6+7',
      damageType: 'piercing',
      reach: 5,
      lifeDrain: 0.5,
    },
  ],
  flavorText:
    "A vampire so new that it's still in the clothes it was buried in. Every bite heals it.",
});
