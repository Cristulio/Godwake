import { MonsterSchema, type Monster } from '../../schemas/monster';

export const CULT_FANATIC: Monster = MonsterSchema.parse({
  id: 'cult-fanatic',
  name: 'Cult Fanatic',
  cr: '2',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 15,
  maxHp: 40,
  speed: 30,
  abilityScores: { str: 11, dex: 14, con: 12, int: 10, wis: 13, cha: 14 },
  passivePerception: 11,
  actions: [
    {
      kind: 'attack',
      name: 'Sacrificial Dagger',
      attackBonus: 6,
      damage: '2d6+4',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  flavorText:
    "He hasn't slept since he joined the cult. He scratched another god's name off the dagger to make room for the new one.",
});
