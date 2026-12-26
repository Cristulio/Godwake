import { MonsterSchema, type Monster } from '../../schemas/monster';

export const GLOAMING_EYE: Monster = MonsterSchema.parse({
  id: 'gloaming-eye',
  name: 'Gloaming Eye',
  cr: '2',
  size: 'small',
  creatureType: 'aberration',
  ac: 15,
  maxHp: 52,
  speed: 0,
  abilityScores: { str: 8, dex: 14, con: 13, int: 7, wis: 13, cha: 9 },
  passivePerception: 12,
  resistances: ['psychic'],
  actions: [
    {
      kind: 'debuff',
      name: 'Cold Stare',
      condition: 'frightened',
      saveDC: 12,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Searing Glance',
      attackBonus: 6,
      damage: '2d8+4',
      damageType: 'psychic',
      range: [30, 60],
    },
  ],
  flavorText:
    "A witness-mote that kept growing and got ideas. It stares until you're frightened, then it burns you.",
});
