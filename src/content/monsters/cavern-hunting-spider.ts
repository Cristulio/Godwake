import { MonsterSchema, type Monster } from '../../schemas/monster';

export const CAVERN_HUNTING_SPIDER: Monster = MonsterSchema.parse({
  id: 'cavern-hunting-spider',
  name: 'Cavern Hunting-Spider',
  cr: '3',
  size: 'large',
  creatureType: 'beast',
  ac: 15,
  maxHp: 64,
  speed: 40,
  abilityScores: { str: 15, dex: 16, con: 13, int: 2, wis: 11, cha: 4 },
  passivePerception: 13,
  actions: [
    {
      kind: 'debuff',
      name: 'Web Spray',
      condition: 'restrained',
      saveDC: 13,
      saveAbility: 'dex',
      durationRounds: 2,
    },
    {
      kind: 'multiattack',
      name: 'Feeding Frenzy',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Fangs',
      attackBonus: 8,
      damage: '2d8+4',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  flavorText:
    'The drow avoid its corridor and never warn visitors. It webs you first, then bites twice a turn.',
});
