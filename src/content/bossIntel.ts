import {
  EventTemplateSchema,
  type EventTemplate,
} from '../schemas/event';
import type { Character } from '../types/character';
import { combatLean } from '../engine/character/combatLean';
import { getLocalized } from '../i18n';
import { getMonster } from './monsters';
import { CHAPTER10_BOSS_INTEL } from '../engine/delve/chapter10Pools';
import { CHAPTER11_BOSS_INTEL } from '../engine/delve/chapter11Pools';
import { CHAPTER12_BOSS_INTEL } from '../engine/delve/chapter12Pools';
import { CHAPTER13_BOSS_INTEL } from '../engine/delve/chapter13Pools';
import { CHAPTER14_BOSS_INTEL } from '../engine/delve/chapter14Pools';

/**
 * Boss intel cards: the room right before each chapter boss, where the player
 * can prepare for it. Three choices:
 *   1. Look for a weak spot (free): one small edge in the fight, `weak-spot`.
 *   2. Study how it fights (gold): both edges and temporary HP, `battle-plan`.
 *   3. Go straight in (free): no edge, and 10% more gold from that boss.
 *
 * The texts state what the boss does, with its real save DCs, so they have to
 * change when the monster does (bossIntel.test.ts compares them).
 */
export interface BossIntelCard {
  /** Monster def id this card foreshadows. Matches the boss room's monster. */
  bossDefId: string;
  /** Chapter index (1-14, the full chain through the Throne of the Slain God finale). Scales the `battle-plan` temp-HP gird. */
  chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;
  /** Title shown on the intel event room. */
  roomTitle: string;
  /** Seen before choosing: what the boss is about to do, in somebody else's words. */
  roomFlavor: string;
  /** Resolution text for the free "find the weak spot" choice. */
  weakSpotResolution: string;
  /** Resolution text for the paid "study the approach" choice: the whole fight, with numbers. */
  battlePlanResolution: string;
  /** Resolution text for the free "walk past" choice. */
  walkPastResolution: string;
  /** Coin cost of the paid edge. Set via {@link bossIntelCoinCost}: 25 / 60 / 105 / 160. */
  coinCost: number;
}

/**
 * Paid-edge price for a chapter's intel. Scales super-linearly (5·ch² + 20·ch)
 * so it tracks the rising purse a player carries deeper in — boss drops and
 * elite/combat gold both climb by chapter, so a flat fee would be pocket change
 * by the endgame. This keeps "study the approach" a real gold sink and a genuine
 * trade against a potion or a piece of gear. Ch1-5: 25 / 60 / 105 / 160 / 225.
 */
export function bossIntelCoinCost(chapter: BossIntelCard['chapter']): number {
  return 5 * chapter * chapter + 20 * chapter;
}

export const BOSS_INTEL_CARDS: BossIntelCard[] = [
  {
    bossDefId: 'duergar-ilyich',
    chapter: 1,
    roomTitle: "Karzok's Bunk",
    roomFlavor:
      'This is where Karzok sleeps. He carved some advice to himself over the bed: "Two hands on the hammer. When it hurts, stop blocking and swing from the top."',
    weakSpotResolution:
      'The mattress is worn on one side only. He always turns the same way, and it leaves his ribs open.',
    battlePlanResolution:
      "No tricks and nothing to save against, he just hits. Below half health he hits for 2 more and loses 2 AC, and he holds the hammer over his head for a whole turn before every swing. You'll always see it coming.",
    walkPastResolution:
      "You leave his things alone. Beat him with no help and he'll drop 10% more gold.",
    coinCost: bossIntelCoinCost(1),
  },
  {
    bossDefId: 'athkatla-magistrate',
    chapter: 2,
    roomTitle: "The Clerk's Desk",
    roomFlavor:
      'The Magistrate\'s clerk hid a letter of complaint under the blotter: "He freezes them first, every time. Then he calls the bailiffs and makes them do the work."',
    weakSpotResolution:
      "The letter says he clears his throat before the word that freezes people. You'll be moving by then.",
    battlePlanResolution:
      'He opens with Hold Person: a DC 11 Wisdom save, or you lose up to 2 turns. From round 2 he calls bailiffs, one at a time. Below half health he spends a turn reading your sentence, and it lands on the next one.',
    walkPastResolution:
      "You leave the letter where it was. Beat him with no help and he'll drop 10% more gold.",
    coinCost: bossIntelCoinCost(2),
  },
  {
    bossDefId: 'asylum-director',
    chapter: 3,
    roomTitle: "The Surgeon's Tray",
    roomFlavor:
      'The Director labels everything. One tray says "to keep them still". The other says "for the mind", and it\'s cleaner, because he saves it for last.',
    weakSpotResolution:
      "There's a cold cup of tea by the trays. His hands shake until he's had it, so he'll be slow to start.",
    battlePlanResolution:
      'He opens with Hold Person: a DC 13 Wisdom save, or you lose up to 3 turns. Below half health he hits for 3 more. He breaks your will (DC 13 Wisdom save, or your hits do 3 less damage), and he takes a whole turn to line up a cut into your mind.',
    walkPastResolution:
      "You don't touch the trays. Beat him with no help and he'll drop 10% more gold.",
    coinCost: bossIntelCoinCost(3),
  },
  {
    bossDefId: 'drow-matron-mother',
    chapter: 4,
    roomTitle: "The Matron's Prayer Room",
    roomFlavor:
      'Two names are painted on the altar, hers and her driderling\'s. A servant scratched a note underneath, very small: "Kill the little one first."',
    weakSpotResolution:
      "She starts every fight with a prayer, and she shuts her eyes for it. That's when you'll move.",
    battlePlanResolution:
      'Her prayer paralyzes you: a DC 16 Wisdom save, or you lose up to 3 turns. Then she calls a driderling. While it lives she takes a quarter of the damage, so kill it first. Her venom spoils your aim (DC 14 Constitution save). Below half health she hits for 2 more.',
    walkPastResolution:
      "You leave the altar alone. Beat her with no help and she'll drop 10% more gold.",
    coinCost: bossIntelCoinCost(4),
  },
  {
    bossDefId: 'hollow-dawn',
    chapter: 5,
    roomTitle: "The Last Priest's Diary",
    roomFlavor:
      'The last priest up here kept a diary: "He tells me to kneel and I can\'t move. He shows me the end of the world and I can\'t aim. Then he hits me twice."',
    weakSpotResolution:
      "The diary says he always gives the order first, looking at the horizon. He won't be looking at you.",
    battlePlanResolution:
      'His order paralyzes you: a DC 15 Wisdom save, or you lose up to 2 turns. He calls one seraph to help him. His false mornings frighten you (DC 15 Wisdom save) and spoil your aim. He strikes twice a turn, and for 2 more below half health.',
    walkPastResolution:
      "You close the diary. Beat him with no help and he'll drop 10% more gold.",
    coinCost: bossIntelCoinCost(5),
  },
  {
    bossDefId: 'the-unmade',
    chapter: 6,
    roomTitle: 'A Warning on the Rim',
    roomFlavor:
      'Somebody who got this far scratched a warning into the wheel: "First it freezes you. Then it puts down a little mote. BREAK THE MOTE."',
    weakSpotResolution:
      'It spends its whole first turn reaching for you. That turn is yours.',
    battlePlanResolution:
      'It takes a turn to wind up, then tries to paralyze you: a DC 18 Wisdom save, or you lose up to 2 turns. It hurts too, for half if you pass. Next it sets down a witness-mote, and while the mote lives the Unmade takes a fifth of the damage. It strikes twice a turn, and for 2 more below half health.',
    walkPastResolution:
      "You step over the warning. Beat it with no help and it'll drop 10% more gold.",
    coinCost: bossIntelCoinCost(6),
  },
  {
    bossDefId: 'drowned-custodian',
    chapter: 7,
    roomTitle: "A Librarian's Note",
    roomFlavor:
      'A librarian left this note before the water reached the shelf: "He\'ll read your name and you won\'t be able to move. When the water pulls back, hold on. If you hurt him, he drinks."',
    weakSpotResolution:
      "He always starts by looking for your name in his book. It's a long book.",
    battlePlanResolution:
      'Hearing your name paralyzes you: a DC 19 Wisdom save, or you lose up to 2 turns. From round 2 he calls drowned acolytes, one at a time. When the water pulls back, a wave lands on his next turn: cold damage, and it pins you (DC 17 Strength save for half and no pin). Below half health he heals himself and hits for 2 more.',
    walkPastResolution:
      "You leave the note on its shelf. Beat him with no help and he'll drop 10% more gold.",
    coinCost: bossIntelCoinCost(7),
  },
  {
    bossDefId: 'ashen-marshal',
    chapter: 8,
    roomTitle: "The Marshal's Map",
    roomFlavor:
      'An officer wrote on this map before he burned: "When he shouts \'Halt!\', you will. When he lifts the horn you\'ve got one turn. And he always keeps two men in reserve."',
    weakSpotResolution:
      'He starts every battle by shouting an order. The sword comes after. You plan to get there before the sword.',
    battlePlanResolution:
      'He acts twice a turn. "Halt!" paralyzes you: a DC 18 Wisdom save, or you lose up to 2 turns. A turn after he lifts the horn, the blast hurts and frightens you (DC 18 Wisdom save for half and no fear). Below half health he calls two legionaries, his brand weakens you (DC 18 Constitution save), he hits for 2 more and he loses 2 AC.',
    walkPastResolution:
      "You leave the map pinned to its table. Beat him with no help and he'll drop 10% more gold.",
    coinCost: bossIntelCoinCost(8),
  },
  {
    bossDefId: 'the-hollow-pretender',
    chapter: 9,
    roomTitle: 'The Crossed-Out Portraits',
    roomFlavor:
      'Every portrait in this hall has been crossed out. Someone wrote on the wall between them: "Don\'t look at his real face. Then kill your reflection. He hides behind it."',
    weakSpotResolution:
      'He always starts by lifting his mask, because he wants you to look. You plan to be busy.',
    battlePlanResolution:
      'He acts twice a turn. His real face paralyzes you: a DC 20 Wisdom save, or you lose up to 2 turns. Then he calls a mirror double, and while it stands he takes 40% of the damage. A turn after he grabs the edge of his mask, the sight hurts and frightens you (DC 17 Wisdom save for half and no fear). Below half health he hits for 2 more and calls another double.',
    walkPastResolution:
      "You leave the wall unread. Beat him with no help and he'll drop 10% more gold.",
    coinCost: bossIntelCoinCost(9),
  },
  CHAPTER10_BOSS_INTEL,
  CHAPTER11_BOSS_INTEL,
  CHAPTER12_BOSS_INTEL,
  CHAPTER13_BOSS_INTEL,
  CHAPTER14_BOSS_INTEL,
];

const BY_BOSS_DEF: Map<string, BossIntelCard> = new Map(
  BOSS_INTEL_CARDS.map((c) => [c.bossDefId, c]),
);

export function getBossIntelCard(bossDefId: string): BossIntelCard | null {
  return BY_BOSS_DEF.get(bossDefId) ?? null;
}

export type BossIntelBuffTier = 'weak-spot' | 'battle-plan';

/**
 * The mechanical edge a readied intel choice grants at the boss fight. All
 * levers are combat-scoped (consumed in/by the fight), so the buff never leaks
 * into later chapters of the same delve.
 */
export interface BossIntelBuff {
  tier: BossIntelBuffTier;
  /** Short label for the resolution / rewards line. */
  label: string;
  /** Player-facing one-liner describing the edge. */
  description: string;
  /** Temporary HP at the start of the fight (doesn't stack with blessings). */
  tempHp: number;
  /** Advantage on the first attack roll of the fight. */
  firstStrikeAdvantage: boolean;
  /** Advantage on the first save of the fight. */
  bracedSave: boolean;
}

/** Battle-plan temporary HP by chapter: 6 / 9 / 12 / 15 / 18. */
function battlePlanTempHp(chapter: BossIntelCard['chapter']): number {
  return 3 * (chapter + 1);
}

/** Karzok and Hargan-Vor never ask for a save, so an edge on saves would do nothing against them. */
function forcesSaves(bossDefId: string): boolean {
  const { actions, phases = [] } = getMonster(bossDefId);
  return [...actions, ...phases.flatMap((p) => p.addActions ?? [])].some(
    (a) => a.kind === 'paralyze' || a.kind === 'debuff',
  );
}

/**
 * The combat edge for a boss and tier, or null for an unknown boss.
 *
 * Pass the character to get the weak spot that suits them (combatLean, by class
 * and subclass): martials get advantage on their first attack, casters on their
 * first save, because their spells rarely roll to hit. Against a boss that never
 * asks for a save, casters get the attack too.
 */
export function bossIntelBuffFor(
  bossDefId: string,
  tier: BossIntelBuffTier,
  c?: Pick<Character, 'classId' | 'subclassId'>,
): BossIntelBuff | null {
  const card = getBossIntelCard(bossDefId);
  if (!card) return null;
  if (tier === 'weak-spot') {
    const save = !!c && combatLean(c) === 'caster' && forcesSaves(bossDefId);
    return {
      tier,
      label: getLocalized('bossIntel', tier, 'label', 'Weak Spot'),
      description: save
        ? getLocalized('bossIntel', tier, 'save', 'Advantage on your first save.')
        : getLocalized('bossIntel', tier, 'attack', 'Advantage on your first attack.'),
      tempHp: 0,
      firstStrikeAdvantage: !save,
      bracedSave: save,
    };
  }
  const tempHp = battlePlanTempHp(card.chapter);
  return {
    tier,
    label: getLocalized('bossIntel', tier, 'label', 'Battle Plan'),
    description: getLocalized(
      'bossIntel',
      tier,
      'description',
      'Advantage on your first attack and your first save, and {n} temporary HP.',
    ).replace('{n}', String(tempHp)),
    tempHp,
    firstStrikeAdvantage: true,
    bracedSave: true,
  };
}

/**
 * Stable event template id for a given boss intel beat. Used both at room
 * placement time (so the chapter pool can deterministically slot the right
 * intel) and at lookup time (so the EventRoom UI can resolve the template).
 */
export function intelEventIdFor(bossDefId: string): string {
  return `boss-intel-${bossDefId}`;
}

/**
 * Build the EventTemplate for a boss intel card. Three choices: find the weak
 * spot (free, minor edge), study the approach (coin, bigger edge), walk past
 * (mark bold for +10% gold on that boss). Returned templates are registered
 * into the main event pool from `content/events/index.ts`.
 */
export function buildIntelEventTemplate(card: BossIntelCard): EventTemplate {
  const battlePlan = bossIntelBuffFor(card.bossDefId, 'battle-plan')!;
  return EventTemplateSchema.parse({
    id: intelEventIdFor(card.bossDefId),
    title: card.roomTitle,
    flavor: card.roomFlavor,
    choices: [
      {
        id: 'find-weak-spot',
        label: 'Find the weak spot',
        hint: 'Advantage on your first attack against the boss, or on your first save if you cast.',
        outcome: {
          resolution: card.weakSpotResolution,
          effects: [
            {
              kind: 'grant_boss_buff',
              bossDefId: card.bossDefId,
              tier: 'weak-spot',
            },
          ],
        },
      },
      {
        id: 'study-the-approach',
        label: 'Study the approach',
        hint: battlePlan.description,
        requiresGold: card.coinCost,
        outcome: {
          resolution: card.battlePlanResolution,
          effects: [
            { kind: 'gold_delta', amount: -card.coinCost },
            {
              kind: 'grant_boss_buff',
              bossDefId: card.bossDefId,
              tier: 'battle-plan',
            },
          ],
        },
      },
      {
        id: 'walk-past',
        label: 'Walk past',
        hint: '+10% gold from the boss.',
        outcome: {
          resolution: card.walkPastResolution,
          effects: [{ kind: 'mark_bold_approach', bossDefId: card.bossDefId }],
        },
      },
    ],
  });
}

export function buildAllIntelEventTemplates(): EventTemplate[] {
  return BOSS_INTEL_CARDS.map(buildIntelEventTemplate);
}
