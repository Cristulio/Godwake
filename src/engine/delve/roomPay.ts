import type { Character } from '../../types/character';
import type { DelveState, RoomSpec } from '../../types/delve';
import { characterQuirkMods, soulMarkMultiplier } from '../character/quirks';
import { rollRoomGoldDrops } from '../combat/goldDrop';
import { fixedRoller, type DiceRoller } from '../dice';
import { rollGearDrop, rollLegendaryDrop, rollPotionDrop, rollSetPieceDrop } from '../items/drops';
import { ascensionGoldFindMult } from './ascension';
import { grudgeIn, roomFoes } from './bonds';

/** What gold and experience come to once quirks, banes and ascension have had their say. */
export function earned(character: Character | null, ascension: number, gold: number, xp: number): { gold: number; xp: number } {
  const mark = character ? soulMarkMultiplier(character) : 1;
  const quirks = character ? (characterQuirkMods(character).goldMultiplier ?? 1) : 1;
  return { gold: Math.floor(gold * (quirks * mark * ascensionGoldFindMult(ascension))), xp: Math.floor(xp * mark) };
}

/** Gold a won fight leaves: the room's, what the enemies had on them, and what a grudge carries. */
export function fightGold(character: Character, fight: RoomSpec, found: number, purse = 0): number {
  const gold = (fight.goldReward ?? 0) + found + purse;
  const boss = fight.kind === 'boss' ? fight.monsters?.[0]?.defId : undefined;
  return boss && character.boldApproachBosses?.includes(boss) ? Math.floor(gold * 1.1) : gold;
}

export interface Prize {
  gold: [low: number, high: number];
  xp: number;
  /** In percent, each on its own roll. */
  chance: Record<'item' | 'potion' | 'relic' | 'set', number>;
  /** Somebody waits here with a rare item, besides whatever drops. */
  grudge: boolean;
}

/** Faces of a d100 for which a roll gives something. */
const percent = (drops: (roller: DiceRoller) => unknown) => Array.from({ length: 100 }, (_, i) => drops(fixedRoller((die) => Math.min(die, i + 1)))).filter(Boolean).length;

/** What winning the fight in this room pays, from the rules that pay it. */
export function prizeOf(delve: DelveState, character: Character, room: RoomSpec, open: { relics: boolean; sets: boolean }): Prize {
  const foes = roomFoes(delve, room).flatMap((m) => Array<string>(m.count).fill(m.defId));
  const purse = grudgeIn(delve, room)?.debt ?? 0;
  const pay = (roller: DiceRoller) => earned(character, delve.ascensionLevel ?? 0, fightGold(character, room, rollRoomGoldDrops(roller, foes), purse), room.xpReward ?? 0);
  const low = pay(fixedRoller(() => 1));
  return {
    gold: [low.gold, pay(fixedRoller((die) => die)).gold],
    xp: low.xp,
    chance: {
      item: percent((r) => rollGearDrop(r, room.kind, room.chapter)),
      potion: percent((r) => rollPotionDrop(r, room.kind, room.chapter)),
      relic: open.relics ? percent((r) => rollLegendaryDrop(r, room.kind)) : 0,
      set: open.sets ? percent((r) => rollSetPieceDrop(r, room.kind)) : 0,
    },
    grudge: purse > 0,
  };
}

/** Slipping past an elite: half of its purse, for a blow that never kills. `spared`: it would have, and leaves 1 HP. */
export function eliteToll(character: Character, room: RoomSpec): { gold: number; blow: number; spared: boolean } {
  const blow = Math.max(1, Math.round(character.hp.max * 0.3));
  const spared = blow >= character.hp.current;
  return { gold: Math.round((room.goldReward ?? 0) * 0.5), blow: spared ? character.hp.current - 1 : blow, spared };
}

/** What resting in an alcove heals. */
export function restHeal(character: Character): number {
  return Math.min(Math.floor(character.hp.max * 0.7), character.hp.max - character.hp.current);
}
