import { MonsterSchema, type Monster } from '../../schemas/monster';

export const LASH_CAPTAIN: Monster = MonsterSchema.parse({
  id: 'lash-captain',
  name: 'Lash-Captain',
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 16,
  maxHp: 58,
  speed: 30,
  abilityScores: { str: 15, dex: 14, con: 14, int: 10, wis: 13, cha: 14 },
  passivePerception: 11,
  actions: [
    {
      kind: 'attack',
      name: 'Spiked Whip',
      attackBonus: 7,
      damage: '2d8+4',
      damageType: 'slashing',
      reach: 10,
    },
    {
      kind: 'debuff',
      name: 'Crack the Whip',
      condition: 'frightened',
      saveDC: 13,
      saveAbility: 'wis',
      durationRounds: 2,
    },
  ],
  flavorText:
    'Twenty years on the slave road taught him that the crack of the whip does most of the work. He hates having to actually hit people.',
});
