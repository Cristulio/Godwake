import { MonsterSchema, type Monster } from '../../schemas/monster';

export const WITNESS_MOTE: Monster = MonsterSchema.parse({
  id: 'witness-mote',
  name: 'Witness-Mote',
  cr: '1',
  size: 'small',
  creatureType: 'aberration',
  ac: 15,
  maxHp: 28,
  speed: 0,
  abilityScores: { str: 6, dex: 15, con: 12, int: 6, wis: 12, cha: 7 },
  passivePerception: 11,
  actions: [
    {
      kind: 'attack',
      name: 'Glimmer Ray',
      attackBonus: 5,
      damage: '1d8+3',
      damageType: 'psychic',
      range: [30, 60],
    },
  ],
  flavorText:
    'A flying eye the size of a fist. It barely hurts, but whatever sent it is watching you through it.',
});
