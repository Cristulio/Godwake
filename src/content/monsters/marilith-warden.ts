import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MARILITH_WARDEN: Monster = MonsterSchema.parse({
  id: 'marilith-warden',
  name: 'Marilith of the Throne',
  cr: '16',
  size: 'large',
  creatureType: 'fiend (demon)',
  ac: 22,
  maxHp: 330,
  speed: 40,
  abilityScores: { str: 20, dex: 19, con: 20, int: 18, wis: 16, cha: 20 },
  passivePerception: 17,
  resistances: ['fire', 'cold', 'lightning', 'poison'],
  actions: [
    {
      kind: 'paralyze',
      name: 'Crushing Coils',
      saveDC: 21,
      saveAbility: 'str',
      durationRounds: 2,
    },
    {
      kind: 'multiattack',
      name: 'Storm of Blades',
      attacks: 3,
    },
    {
      kind: 'attack',
      name: 'Abyssal Sword',
      attackBonus: 16,
      damage: '2d12+10',
      damageType: 'slashing',
      reach: 10,
    },
  ],
  flavorText:
    "A demon captain with a snake's tail, six arms and a sword in each hand. She wraps the tail around you first, so you'll hold still for the swords.",
});
