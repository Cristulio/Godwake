import { RaceSchema, type Race } from '../../schemas/race';

export const TIEFLING: Race = RaceSchema.parse({
  id: 'tiefling',
  name: 'Tiefling',
  abilityScoreBonuses: {
    str: 0,
    dex: 0,
    con: 0,
    int: 1,
    wis: 0,
    cha: 2,
  },
  speed: 30,
  validClasses: ['fighter', 'wizard', 'rogue', 'barbarian', 'ranger', 'monk', 'bard', 'paladin'],
  damageResistances: ['fire', 'poison'],
  bonusHpPerLevel: 1,
  features: [
    {
      id: 'tiefling-hellish-resistance',
      name: 'Infernal Blood',
      description: 'Fire and poison do half damage to you. +1 max HP per level.',
    },
  ],
});
