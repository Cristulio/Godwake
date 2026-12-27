import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BONEBOUND_TEST_SUBJECT: Monster = MonsterSchema.parse({
  id: 'bonebound-test-subject',
  name: 'Bonebound Test-Subject',
  cr: '2',
  size: 'medium',
  creatureType: 'undead',
  ac: 15,
  maxHp: 60,
  speed: 25,
  abilityScores: { str: 14, dex: 10, con: 14, int: 4, wis: 8, cha: 5 },
  passivePerception: 9,
  actions: [
    {
      kind: 'attack',
      name: 'Stitched Claw',
      attackBonus: 7,
      damage: '3d8+13',
      damageType: 'slashing',
      reach: 5,
      telegraph: {
        chargeText: 'The dead man winds his arm back until the stitches pop. He swings next turn.',
      },
    },
  ],
  resistances: ['necrotic'],
  vulnerabilities: ['bludgeoning'],
  immunities: ['poison'],
  flavorText:
    "The Veiled Court stitched extra bones into a dead man to see what he'd do. His mouth is sewn shut, so he couldn't complain.",
});
