import { MonsterSchema, type Monster } from '../../schemas/monster';

export const ASYLUM_FLESHWRIGHT: Monster = MonsterSchema.parse({
  id: 'asylum-fleshwright',
  name: 'Asylum Fleshwright',
  cr: '4',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 15,
  maxHp: 76,
  speed: 30,
  abilityScores: { str: 12, dex: 14, con: 14, int: 16, wis: 13, cha: 10 },
  passivePerception: 12,
  actions: [
    {
      kind: 'attack',
      name: 'Bone Saw',
      attackBonus: 8,
      damage: '2d8+4',
      damageType: 'slashing',
      reach: 5,
    },
    {
      kind: 'summon',
      name: 'Wake a Patient',
      summonDefId: 'bonebound-test-subject',
      count: 1,
      maxActive: 2,
      cooldownRounds: 3,
    },
  ],
  flavorText:
    "The asylum's surgeon has never lost a patient. The ones who die on the table just get up and fight for him.",
});
