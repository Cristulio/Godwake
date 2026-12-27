import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DROW_CROSSBOWMAN: Monster = MonsterSchema.parse({
  id: 'drow-crossbowman',
  name: 'Drow Crossbowman',
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (elf)',
  ac: 16,
  maxHp: 64,
  speed: 30,
  abilityScores: { str: 10, dex: 17, con: 12, int: 11, wis: 12, cha: 11 },
  passivePerception: 13,
  actions: [
    {
      kind: 'attack',
      name: 'Venomed Bolt',
      attackBonus: 8,
      damage: '3d8+13',
      damageType: 'poison',
      range: [80, 320],
      telegraph: {
        chargeText: 'The crossbowman kneels and takes his time aiming. He shoots next turn.',
      },
    },
  ],
  resistances: ['poison'],
  flavorText:
    "He dips each bolt in venom, lets it dry and dips it again. Ask him about it and he'll explain while you choke.",
});
