import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MASK_CHAMBERLAIN: Monster = MonsterSchema.parse({
  id: 'mask-chamberlain',
  name: 'The Mask-Chamberlain',
  cr: '12',
  size: 'large',
  creatureType: 'undead',
  ac: 19,
  maxHp: 188,
  speed: 30,
  abilityScores: { str: 19, dex: 13, con: 19, int: 16, wis: 17, cha: 18 },
  passivePerception: 15,
  resistances: ['psychic', 'bludgeoning', 'necrotic'],
  actions: [
    {
      kind: 'summon',
      name: 'Fill the Hall',
      summonDefId: 'mirror-double',
      count: 1,
      maxActive: 2,
      cooldownRounds: 3,
    },
    {
      kind: 'sustain',
      name: 'Fresh Mask',
      target: 'ally',
      heal: '3d6',
      wardTempHp: 20,
      cooldownRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Staff of Office',
      attackBonus: 11,
      damage: '2d10+7',
      damageType: 'bludgeoning',
      reach: 10,
    },
  ],
  flavorText:
    "The servant who chose everyone's mask. He fills the hall with mirror doubles and hands them a new face when the old one cracks.",
});
