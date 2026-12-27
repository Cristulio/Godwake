import type { FeatureId } from '../engine/progression/unlocks';
import type { ClassId } from '../schemas/ids';

/** The card shown the first time something opens: its name, and what it does for you. */
export interface TutorialContent {
  title: string;
  body: string;
}

export const TUTORIALS: Record<FeatureId, TutorialContent> = {
  grove: {
    title: 'The Grove is open',
    body: 'You kept your renown when you died. The druids at the Grove trade it for upgrades that last through every life.',
  },
  'elite-nodes': {
    title: 'Elites',
    body: "The horned mask on the map is an elite. They're the hardest fights on the road, and the only ones that drop relics.",
  },
  'boss-intel': {
    title: 'Boss secrets',
    body: "The last stop before a boss sells what's known about it: how it fights, and what it saves for the end. The price goes up with every chapter.",
  },
  legendaries: {
    title: 'The Reliquary is open',
    body: 'Elites can now drop relics. A relic stays with you when you die. Choose which ones to wear at the Reliquary in Wakeford, before you go down.',
  },
  sets: {
    title: 'Set gear',
    body: "Some gear now belongs to a set, and it's waiting in your pack at the start of every life. Wear two pieces of the same set and they give you an extra bonus. More pieces give more.",
  },
  'grove-deep': {
    title: 'The Grove goes deeper',
    body: "You've spent enough renown for the druids to show you the rest. The new upgrades cost more, and they're worth it.",
  },
};

/** The card for each hero that joins you, fired when enough renown has been spent. Keyed by ClassId. */
export const CLASS_TUTORIALS: Partial<Record<ClassId, TutorialContent>> = {
  fighter: {
    title: 'The Fighter joins you',
    body: 'Hard to kill and simple to play. Second Wind heals you, and Action Surge gives you one more action in the same turn. Pick a hero at the Inn.',
  },
  barbarian: {
    title: 'The Barbarian joins you',
    body: 'Rage halves the damage of every blow against you and makes yours harder. Later on, reckless attacks hit more often and leave you open. Pick a hero at the Inn.',
  },
  ranger: {
    title: 'The Ranger joins you',
    body: "Hunter's Mark adds damage to every shot at one target, and few heroes miss less. Pick a hero at the Inn.",
  },
  wizard: {
    title: 'The Wizard joins you',
    body: 'Magic Missile never misses, and Fireball at level 5 clears a room. Almost anything that reaches you will hurt. Pick a hero at the Inn.',
  },
  druid: {
    title: 'The Druid joins you',
    body: 'Throw fire from a distance, then turn into a bear when they get close. The bear has its own HP. Pick a hero at the Inn.',
  },
  monk: {
    title: 'The Monk joins you',
    body: 'Fists, and plenty of them. Spend Ki on Flurry of Blows for more hits, or on Stunning Strike to take away an enemy turn. Pick a hero at the Inn.',
  },
  rogue: {
    title: 'The Rogue joins you',
    body: 'Sneak Attack lands one huge hit a turn when you have the edge. Hide with Cunning Action to get it. Pick a hero at the Inn.',
  },
  bard: {
    title: 'The Bard joins you',
    body: 'A song is always playing. One hurts your enemies, another protects you, and you change it when the fight changes. Pick a hero at the Inn.',
  },
  paladin: {
    title: 'The Paladin joins you',
    body: 'Heavy armor, a healing touch, and Divine Smite: your next hit burns a spell slot and hurts a lot more. Pick a hero at the Inn.',
  },
};

/**
 * The seenTutorials key for the first-gear reveal : fired once, the first time
 * any weapon/armour/accessory enters the pack (a road drop or a shop buy), to
 * point a green soul at the Pack where gear is read and worn. Not on the feature
 * ladder (no FeatureId), so it lives in its own keyspace alongside the others.
 */
export const FIRST_GEAR_TUTORIAL_ID = 'first-gear';

/**
 * The seenTutorials key for the first-combat coach : the spotlight/coachmark
 * onboarding shown ONCE, on a brand-new soul's very first combat (see
 * CombatCoach). Shares the seenTutorials keyspace so a single markTutorialSeen
 * call makes it never repeat (across reincarnations and class swaps). It drives
 * an in-combat overlay, not a queued reveal card, so it has no TutorialContent
 * entry : the id is only ever used as the seen-once gate.
 */
export const COMBAT_INTRO_TUTORIAL_ID = 'combat-intro';

/**
 * The seenTutorials key for the first-elite coach : the spotlight/coachmark shown
 * ONCE, the first time a brand-new soul has a SELECTABLE elite node on the route
 * map (see EliteCoach). Like the combat coach it drives an overlay rather than a
 * queued reveal card, so it has no TutorialContent entry : the id is only ever
 * the seen-once gate, written the moment the coach activates so it is strictly
 * one-time and never reappears on a later map. Distinct from the 'elite-nodes'
 * ladder card (the now-sentinel feature unlock): this is the in-map onboarding.
 */
export const ELITE_INTRO_TUTORIAL_ID = 'elite-intro';

/** The seen-once gate of the hint that lights Guard the first time a charged blow is about to land. */
export const GUARD_INTRO_TUTORIAL_ID = 'guard-intro';

/**
 * One-off reveals not tied to the feature ladder or a soul unlock, keyed by a
 * bare seenTutorials id. Shares the same queue + seen-once machinery as the
 * ladder cards; resolved by getTutorial after the typed registries.
 */
export const STANDALONE_TUTORIALS: Record<string, TutorialContent> = {
  [FIRST_GEAR_TUTORIAL_ID]: {
    title: 'Your first find',
    body: "It's in your pack. Gear does nothing until you put it on, so open the pack and compare it with what you're wearing.",
  },
};

/**
 * Look up reveal copy by id : a FeatureId card (feature ladder), a ClassId card
 * (soul unlock), or a standalone one-off. All share the seenTutorials key
 * namespace; they never collide.
 */
export function getTutorial(id: string): TutorialContent | undefined {
  return (
    TUTORIALS[id as FeatureId] ??
    CLASS_TUTORIALS[id as ClassId] ??
    STANDALONE_TUTORIALS[id]
  );
}
