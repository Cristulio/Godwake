import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DEFILED_DRYAD: Monster = MonsterSchema.parse({
  id: 'defiled-dryad',
  name: 'Defiled Dryad',
  cr: '10',
  size: 'medium',
  creatureType: 'fey',
  ac: 17,
  maxHp: 136,
  speed: 30,
  abilityScores: { str: 13, dex: 17, con: 16, int: 14, wis: 18, cha: 19 },
  passivePerception: 15,
  resistances: ['poison'],
  actions: [
    {
      kind: 'debuff',
      name: 'Sour Charm',
      condition: 'frightened',
      saveDC: 17,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Bramble Lash',
      attackBonus: 11,
      damage: '2d8+6',
      damageType: 'slashing',
      reach: 10,
    },
  ],
  flavorText:
    'Dryads used to lead lost travelers home. This one still waves you closer, and every step makes you more afraid.',
});
