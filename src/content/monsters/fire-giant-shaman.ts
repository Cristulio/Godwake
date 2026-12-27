import { MonsterSchema, type Monster } from '../../schemas/monster';

export const FIRE_GIANT_SHAMAN: Monster = MonsterSchema.parse({
  id: 'fire-giant-shaman',
  name: 'Fire-Giant Shaman',
  cr: '11',
  size: 'large',
  creatureType: 'giant',
  ac: 19,
  maxHp: 160,
  speed: 30,
  abilityScores: { str: 19, dex: 12, con: 18, int: 13, wis: 17, cha: 14 },
  passivePerception: 14,
  resistances: ['fire'],
  actions: [
    {
      kind: 'attack',
      name: 'Thrown Coal',
      attackBonus: 11,
      damage: '3d8+16',
      damageType: 'fire',
      range: [40, 120],
      telegraph: {
        chargeText:
          'The shaman reaches into the fire and feels around for a bigger coal. He throws it next turn.',
      },
    },
    {
      kind: 'summon',
      name: 'Light a Corpse',
      summonDefId: 'burning-dead',
      count: 1,
      maxActive: 2,
      cooldownRounds: 4,
    },
    {
      kind: 'debuff',
      name: 'Hot Cinders',
      condition: 'blinded',
      saveDC: 18,
      saveAbility: 'con',
      durationRounds: 2,
    },
  ],
  flavorText:
    'He keeps the dead of Karthen burning and on their feet. Ignore him and there will soon be two more in the room.',
});
