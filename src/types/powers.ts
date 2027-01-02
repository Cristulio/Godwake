import type { DamageType } from './damage';

/** What powers count during one turn of the hero. */
export interface TurnMemory {
  /** Enemies killed. */
  kills?: number;
  /** Attack rolls made, and whether the first one missed. */
  swings?: number;
  firstMissed?: boolean;
  /** Attacks that hit. */
  hits?: number;
  /** Enemies attacked, hit or not. */
  attacked?: string[];
  /** Enemies that were at full HP when the hero first hurt them. */
  fromFull?: string[];
  /** Enemies already Sneak Attacked. */
  sneaked?: string[];
  /** Ki spent and not given back. */
  kiSpent?: number;
  /** A spell slot, Ki or Inspiration was spent. */
  spentOne?: boolean;
  /** Attacks given by powers and not made yet. */
  moreSwings?: number;
  /** Powers that work once a turn and have. */
  done?: string[];
  /** A second action waits behind the first. */
  secondAction?: boolean;
  /** Spells cast with the action. */
  spells?: number;
}

/** What powers remember during a fight. It is saved with the fight, so all of it is plain data. */
export interface PowerMemory {
  turn?: TurnMemory;
  /** Powers that work once a fight and have. */
  spent?: string[];
  /** Powers that work all the time and have been announced already. */
  said?: string[];
  /** The one extra turn a round that items can give: its round, and whether it is still to be played. */
  extraTurn?: { round: number; waiting: boolean };
  /** Weapon hits taken by each enemy. */
  hits?: Record<string, number>;
  /** The Patient Man: the next hit does double damage. */
  afterGuard?: boolean;
  /** Old Grudge: the last enemy that hurt the hero. */
  grudge?: string;
  /** Long Goodbye: the next hit is a crit, and whether this enemies' turn has hurt. */
  nextCrits?: boolean;
  hurt?: boolean;
  /** Cinderwick: the element of the last spell that hit each enemy. */
  element?: Record<string, DamageType>;
  /** Arcanist's Study: the enemies the last spell hurt. */
  spellHurt?: string[];
  /** Low Door: enemies that missed the guard and take double until the hero's turn ends. */
  open?: string[];
  /** Crow's Foot: enemies delayed once already. */
  delayed?: string[];
  /** Ember Jar: turns saved up, and the move that is spending them. */
  embers?: number;
  emberMove?: { move: 'flurry-of-blows' | 'stunning-strike'; embers: number };
  /** Index of Small Mistakes: nobody passes the next save. */
  noSaves?: boolean;
  /** Jack's Cap: the different moves used. */
  moves?: string[];
  /** Fool's Motley: the move that costs nothing this turn. */
  freeMove?: string;
  /** A Divine Smite that is already paid for and takes no slot when it lands. */
  freeSmite?: boolean;
  /** Slow Debt: damage still to come at the start of the next turn and of the one after. */
  debt?: [next: number, last: number];
  /** Fencer's Coat: the round whose first attack has missed. */
  fencedRound?: number;
  /** Scar Coat: damage taken since the last hit. */
  scars?: number;
  /** Band of Renewal: HP lost to enemies. */
  lost?: number;
  /** Hunter's Eye: the chosen enemy, and whether it can still be changed. */
  prey?: string;
  preySettled?: boolean;
  /** Duelist's Whetstone: the enemy being hit, and how many times in a row. */
  streak?: { id: string; hits: number };
  /** Wandering Soles: who was attacked on the last turn with an attack. */
  lastAttacked?: string[];
  /** Road Worn: the first hit does triple damage. */
  tripleHit?: boolean;
  /** Waiting Shoes: the last turn ended with its action unused. */
  waited?: boolean;
  /** Ironheart Brooch: this Guard blocks everything. */
  fullGuard?: boolean;
  /** Bloodrage Wrath: turns of the hero that still have to end before anything can kill him. */
  deathless?: number;
  /** Wolfpack Kit: the second marked enemy. */
  secondMark?: string;
  /** Ares's Fury: the hero has already hit somebody in this fight. */
  hasHit?: boolean;
  /** Selene's Tide: the last round in which the hero hit somebody. */
  hitInRound?: number;
  /** Ares's March: enemies killed. Winning Streak: crits. */
  marched?: number;
  streaked?: number;
  /** Atlas's Shoulders: the last round in which somebody hit the hero. */
  struckInRound?: number;
  /** Argus's Rampart: the guard that is up goes on for one more turn. */
  guardAgain?: boolean;
}

/** A spell on its way, with what powers do to its damage. */
export interface SpellInFlight {
  spellId: string;
  type?: DamageType;
  /** It needs no slot. */
  free: boolean;
  /** Ember Jar: turns saved up behind it. */
  embers: number;
  /** Crowd Pleaser: it goes to every enemy at half damage. */
  shared: boolean;
  /** Hecate's Echo: it hits twice. */
  echo: boolean;
  /** New Moon: the first one of the fight. */
  first: boolean;
  /** Somebody has felt it in full, and how many crits it has made. */
  landed?: boolean;
  crits?: number;
}
