import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SLAVER_OVERSEER: Monster = MonsterSchema.parse({
  id: 'slaver-overseer',
  name: 'Slaver Overseer',
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 16,
  maxHp: 56,
  speed: 30,
  abilityScores: { str: 16, dex: 12, con: 15, int: 10, wis: 13, cha: 12 },
  passivePerception: 11,
  actions: [
    {
      kind: 'debuff',
      name: 'Crack the Lash',
      condition: 'frightened',
      saveDC: 12,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Barbed Whip',
      attackBonus: 6,
      damage: '2d8+4',
      damageType: 'slashing',
      reach: 10,
    },
  ],
  flavorText:
    "He runs the slave pits and hardly speaks, because the whip talks for him. Once you're scared of it, you start to miss.",
});
