import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SENDAI_HANDMAIDEN: Monster = MonsterSchema.parse({
  id: 'sendai-handmaiden',
  name: "Szendra's Handmaiden",
  cr: '12',
  size: 'medium',
  creatureType: 'humanoid (drow)',
  ac: 20,
  maxHp: 172,
  speed: 30,
  abilityScores: { str: 12, dex: 16, con: 14, int: 13, wis: 17, cha: 15 },
  passivePerception: 16,
  resistances: ['poison'],
  actions: [
    {
      kind: 'attack',
      name: 'Venom Scourge',
      attackBonus: 12,
      damage: '2d8+6',
      damageType: 'poison',
      reach: 5,
    },
    {
      kind: 'debuff',
      name: 'Darkness',
      condition: 'blinded',
      saveDC: 18,
      saveAbility: 'con',
      durationRounds: 2,
    },
    {
      kind: 'sustain',
      name: "Spider's Favor",
      target: 'ally',
      heal: '3d8+6',
      cooldownRounds: 2,
    },
  ],
  flavorText:
    'She has bet her life on Szendra winning. She darkens the room, then heals whoever you were about to finish.',
});
