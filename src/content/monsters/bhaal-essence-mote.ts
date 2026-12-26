import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BHAAL_ESSENCE_MOTE: Monster = MonsterSchema.parse({
  id: 'bhaal-essence-mote',
  name: 'God-Essence Mote',
  cr: '12',
  size: 'medium',
  creatureType: 'fiend (slain-god essence)',
  ac: 19,
  maxHp: 180,
  speed: 30,
  abilityScores: { str: 16, dex: 16, con: 18, int: 6, wis: 10, cha: 12 },
  passivePerception: 10,
  resistances: ['necrotic', 'poison'],
  actions: [
    {
      kind: 'attack',
      name: 'Clotting Touch',
      attackBonus: 13,
      damage: '2d10+8',
      damageType: 'necrotic',
      reach: 5,
      lifeDrain: 0.5,
    },
  ],
  flavorText:
    "A clot of a dead god's blood that grew a face. It heals on whatever it touches, so don't let it touch you much.",
});
