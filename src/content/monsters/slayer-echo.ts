import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SLAYER_ECHO: Monster = MonsterSchema.parse({
  id: 'slayer-echo',
  name: 'Slayer-Echo',
  cr: '14',
  size: 'large',
  creatureType: 'fiend (slain-god avatar)',
  ac: 21,
  maxHp: 258,
  speed: 40,
  abilityScores: { str: 21, dex: 18, con: 20, int: 10, wis: 12, cha: 10 },
  passivePerception: 13,
  resistances: ['necrotic', 'poison', 'psychic'],
  actions: [
    {
      kind: 'debuff',
      name: "Slayer's Stare",
      condition: 'frightened',
      saveDC: 20,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'multiattack',
      name: 'Murderous Frenzy',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: "Slayer's Claws",
      attackBonus: 15,
      damage: '2d10+9',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  flavorText:
    'The Slayer in your blood, fully grown and standing in front of you. First it scares you, then it claws you twice a turn.',
});
