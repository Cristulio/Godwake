import { MonsterSchema, type Monster } from '../../schemas/monster';

export const HOBGOBLIN_DRILLMASTER: Monster = MonsterSchema.parse({
  id: 'hobgoblin-drillmaster',
  name: 'Hobgoblin Drillmaster',
  cr: '2',
  size: 'medium',
  creatureType: 'humanoid (goblinoid)',
  ac: 18,
  maxHp: 40,
  speed: 30,
  abilityScores: { str: 15, dex: 14, con: 13, int: 12, wis: 12, cha: 11 },
  passivePerception: 11,
  actions: [
    {
      kind: 'debuff',
      name: 'Barked Order',
      condition: 'frightened',
      saveDC: 11,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Drill Spear',
      attackBonus: 6,
      damage: '1d10+4',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  flavorText:
    "He has yelled at recruits all his life. One shout from him and your hands won't stop shaking.",
});
