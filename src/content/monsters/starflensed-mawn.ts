import { MonsterSchema, type Monster } from '../../schemas/monster';

export const STARFLENSED_MAWN: Monster = MonsterSchema.parse({
  id: 'starflensed-mawn',
  name: 'Starflensed Mawn',
  cr: '6',
  size: 'large',
  creatureType: 'aberration',
  ac: 15,
  maxHp: 88,
  speed: 40,
  abilityScores: { str: 19, dex: 13, con: 18, int: 4, wis: 11, cha: 6 },
  passivePerception: 11,
  resistances: ['radiant', 'fire'],
  actions: [
    {
      kind: 'debuff',
      name: 'Blinding Flare',
      condition: 'blinded',
      saveDC: 15,
      saveAbility: 'con',
      durationRounds: 2,
    },
    {
      kind: 'multiattack',
      name: 'Devour',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Rending Jaws',
      attackBonus: 9,
      damage: '2d8+5',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  flavorText:
    'A star that fell down here and kept burning on the inside. It blinds you with a flash, then bites twice a turn.',
});
