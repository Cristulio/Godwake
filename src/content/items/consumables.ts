import { ConsumableSchema, type Consumable } from '../../schemas/item';

const potion = (id: string, name: string, cost: number, rest: Pick<Consumable, 'effect' | 'description'> & Partial<Consumable>): Consumable =>
  ConsumableSchema.parse({ id, kind: 'consumable', name, cost, rarity: 'common', actionCost: 'bonus', ...rest });

/** The four potions there are. Healing is the first. */
export const ALL_CONSUMABLES: Consumable[] = [
  potion('potion-of-healing', 'Potion of Healing', 50, { effect: 'heal', healPercent: 35, description: 'Heals 35% of your max HP.' }),
  potion('potion-of-strength', 'Potion of Strength', 70, { effect: 'buff', lastsTurns: 2, description: 'You do 50% more damage for 2 turns, counting this one.' }),
  potion('potion-of-stone', 'Potion of Stone', 70, { effect: 'buff', lastsTurns: 2, description: "You take half damage in the enemies' next 2 turns." }),
  potion('potion-of-clarity', 'Potion of Clarity', 70, { effect: 'utility', description: 'You get back the highest spell slot you have used. A hero without slots gets all their points back.' }),
];

export const SPECIAL_POTIONS = ['potion-of-strength', 'potion-of-stone', 'potion-of-clarity'] as const;
