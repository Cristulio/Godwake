import { create } from 'zustand';
import type { Character } from '../types/character';
import type { BlessingId } from '../content/blessings';
import type { GiftId } from '../content/gifts';
import type { DelveState, EventPick, RoomSpec, SurvivorChoice } from '../types/delve';
import type { ItemRef } from '../schemas/item';
import type { RelicPower } from '../content/relics';
import { getActiveRoller } from '../engine/dice';
import { rollRoomGoldDrops } from '../engine/combat/goldDrop';
import {
  buyPrice, canRaise, canSkipRoom, canSteal, chestGold, freeUpgradesAtCamp, hasChest, itemsToChooseFrom, merchantPrice, offerItems,
  relicForSale, relicPrice, robbed, rollPotionDrop, rollRelicDrop, skipRoom, takeItem,
} from '../engine/items';
import { setPiecesWorn } from '../engine/items/worn';
import { POWER_GEAR } from '../content/items/powers';
import { classStartingResources } from '../engine/character/initialize';
import { buildPlayerCharacter, presetCreationInput } from '../engine/character/defaultCharacter';
import { effectiveAbilityScores } from '../engine/character/derived';
import { abilityModifier } from '../types/abilities';
import { getClass } from '../content/classes';
import { longRest, withResetActionEconomy } from '../engine/character/actions';
import { restAtCamp, restHeals, stakePiece, type CampDeed, type CampState } from '../engine/delve/camp';
import { altarSize, giveBlessing, offerBlessings } from '../engine/character/blessings';
import { choosesGift, CURSED_COIN, firstItems, NOTHING_GAINED, offerGifts, takeGift } from '../engine/character/gifts';
import { carry, potionRoom } from '../engine/character/potions';
import { applyDelveStartUpgrades } from '../engine/character/upgrades';
import { hasPendingLevelUp } from '../engine/character/leveling';
import {
  getAscensionLevel,
} from '../engine/delve/ascension';
import { potionPrice } from '../engine/delve/eventGoldScale';
import { computeDelveRenown, renownForLeaving, roomRenownReward } from '../engine/delve/renown';
import { earned, eliteToll, fightGold } from '../engine/delve/roomPay';
import { TOTAL_CHAPTERS, BASE_GAME_CHAPTERS } from '../engine/delve/constants';
import { normalFightReward } from '../engine/delve/createDelve';
import { arrive, grudgeIn, lastOneBreathing, priceFactor, rememberOutcome, roomFoes, settleGrudge, spendFavours, survivorPay } from '../engine/delve/bonds';
import { survivorBond } from '../content/bonds';
import { getItem } from '../content/items';
import { chapterBeats, nextLoreBeat, type LoreBeat } from '../content/loreBeats';
import { raise, type EquipSlot } from '../engine/character/equip';
import { t } from '../i18n';
import { newlyUnlocked, newlyUnlockedByChapter } from '../engine/progression';
import { useCharacterStore } from './characterStore';
import { useCombatStore } from './combatStore';
import { useScreenStore, type Heard } from './screenStore';
import { useMetaStore } from './metaStore';
import { isFeatureUnlocked } from '../engine/progression/unlocks';
import { runAchievementCheck } from '../engine/achievements/check';

/**
 * Queue the one-time unlock tutorial for every FEATURE whose delve-count threshold
 * the descent just crossed AND that this soul hasn't been taught yet. Kept its own
 * function so the feature-gating and lore lanes can hang their own delve-transition
 * hooks alongside it without entangling. Migrated veterans (delveCount floored to
 * 999) never cross a threshold, so they see nothing. The per-class "a new soul
 * surfaced" cards no longer ride a descent — they fire on the RENOWN-SPENT axis off
 * a Grove purchase (gameStore.purchaseUpgrade).
 */
function queueUnlockTutorials(prevDelveCount: number, nextDelveCount: number) {
  const seen = useMetaStore.getState().seenTutorials;
  const fresh = newlyUnlocked(prevDelveCount, nextDelveCount).filter((id) => !seen.includes(id));
  // Hub-surfaced (not in-delve): these onboarding reveals show at the hub before
  // the descent, never over the delve. startDelve holds the screen flip while any
  // are queued; App gates this queue to the hub. The in-delve chapter/first-gear
  // reveals stay on the separate tutorialQueue.
  if (fresh.length > 0) useScreenStore.getState().enqueueHubUnlocks(fresh);
}

/**
 * Reveal-on-unlock for the PROGRESSION axis: any power feature whose chapter
 * threshold the soul just crossed by clearing a new deepest chapter. Fires in
 * finishDelve when the chaptersCleared high-water mark advances.
 */
function queueChapterUnlockTutorials(prevChapters: number, nextChapters: number) {
  if (nextChapters <= prevChapters) return;
  const seen = useMetaStore.getState().seenTutorials;
  // Power-feature reveals only — the per-class "a new soul surfaced" cards now
  // fire on the delve-count axis (see queueUnlockTutorials), not on depth.
  const fresh = newlyUnlockedByChapter(prevChapters, nextChapters).filter(
    (id) => !seen.includes(id),
  );
  if (fresh.length > 0) useScreenStore.getState().enqueueTutorials(fresh);
}

export {
  RENOWN_PER_DELVE_CLEAR, RENOWN_PER_DELVE_FAILURE, RENOWN_PER_MOB_KILLED, RENOWN_PER_CHAPTER_BOSS, RENOWN_PER_ROOM_REACHED,
  roomRenownReward, computeDelveRenown,
} from '../engine/delve/renown';
export type { RenownBreakdown } from '../types/delve';

/** Renown threshold that reveals the Druid Grove on the hub. */
export const GROVE_UNLOCK_THRESHOLD = 30;

/**
 * The level-1 HP ceiling a soul descends with: class hit die + CON mod +
 * the HP per level it was born with + the wizard's +1 baseline + any permanent Grove HP
 * (Mantle of the Wakened, Iron Will). `startDelve` rebuilds this on every
 * descent; `reincarnateSoul` refills to it so the between-lives screen shows
 * the SAME number the soul will descend with — not the dead life's leveled
 * max. effectiveAbilityScores reads only what the hero was born with, so run-scoped blessings
 * still on the dead character don't skew the result.
 */
function level1HpMax(ch: Character): number {
  const cls = getClass(ch.classId);
  const conMod = abilityModifier(effectiveAbilityScores(ch).con);
  const raceBonusHp = ch.born?.hpPerLevel ?? 0;
  const classBonusHp = ch.classId === 'wizard' ? 1 : 0;
  const permanentHp = ch.permanentBonuses?.hp ?? 0;
  return cls.hitDie + conMod + raceBonusHp + classBonusHp + permanentHp;
}

/**
 * Gear belongs to one life: going down and being reborn both put the class's starting kit
 * back on. Returns only the gear fields, because gold and HP are up to the callers.
 */
function gearResetToKit(
  character: Character,
): Pick<Character, 'inventory' | 'equipped'> {
  try {
    const fresh = buildPlayerCharacter(presetCreationInput(character.classId));
    return { inventory: fresh.inventory, equipped: fresh.equipped };
  } catch {
    // Non-playable class with no preset — leave gear untouched rather than
    // strip the soul bare.
    return { inventory: character.inventory, equipped: character.equipped };
  }
}

/**
 * Step the run into the node with id `nextId`: sync currentRoomIdx/Id, light it
 * up on the map's visited trail, and return to the in-room phase. `roomsCleared`
 * is passed only by the auto-step path (the node just left was cleared); a map
 * pick leaves it alone because `advanceRoom` already credited the clear.
 */
function enterRoom(
  delve: DelveState,
  nextId: string,
  roomsCleared?: number,
): DelveState {
  const idx = delve.rooms.findIndex((r) => r.id === nextId);
  if (idx < 0) return delve;
  const visited = delve.visitedRoomIds ?? [];
  return arrive({
    ...delve,
    currentRoomIdx: idx,
    currentRoomId: nextId,
    visitedRoomIds: visited.includes(nextId) ? visited : [...visited, nextId],
    phase: 'in-room',
    chest: undefined,
    stall: undefined,
    // The elite fight/gold gate is per-node: reset so each elite re-prompts.
    eliteEngaged: undefined,
    ...(roomsCleared !== undefined ? { roomsCleared } : {}),
  });
}

/**
 * Turn the wheel: the soul reincarnates into a fresh life. Level/xp reset to the
 * baseline, and everything that belonged to the life just ended (its gift,
 * blessings, conditions, delve buffs, boss intel) is left behind. The next life
 * picks its gift when it starts its run.
 *
 * This is the single reincarnation routine shared by BOTH death (`failDelve`)
 * and clear (`finishDelve`): winning and dying differ only in the renown tier
 * and lore beat, never in whether the soul turns the wheel. A future endless
 * mode would simply skip this call to keep a build across clears.
 *
 * Returns the reincarnated character; also fires the one-time meta side effects
 * (reincarnation flag + first-life NPC reveal).
 */
function reincarnateSoul(character: Character): Character {
  const meta = useMetaStore.getState();
  const firstReincarnation = !meta.hasReincarnated;
  meta.setHasReincarnated(true);
  // The Druid Grove opens the first time the wheel hauls the soul back: Renown
  // only means something once there's a life-after to spend it on. Fire its
  // one-time reveal here, on that first return — not on an early delve step (it
  // is no longer delve-gated, see engine/progression/unlocks.ts). Seen-once via
  // seenTutorials; the `firstReincarnation` guard keeps veterans (already past
  // their first death) from ever re-triggering it.
  // Onto the HUB-gated queue, not the in-delve one: this fires inside failDelve,
  // a step BEFORE the reincarnation reveal renders. The in-delve queue paints
  // over any screen, so the grove card would stomp the rebirth.
  // hubUnlockQueue holds until screen === 'hub', so the card waits for the hub —
  // exactly where its "Past the hub, on older ground..." copy reads right.
  if (firstReincarnation && !meta.seenTutorials.includes('grove')) {
    useScreenStore.getState().enqueueHubUnlocks(['grove']);
  }
  // The soul-bond name reveals are no longer wired to the wheel — they now ride
  // the progressive lore arc (content/loreBeats.ts): Inara introduces herself in
  // an early beat, the antagonist stays "The Voice" until the soul reaches
  // Tor Maladin (cleared Chapter 10), one step before the Chapter 11
  // confrontation. A reincarnation alone reveals nothing.

  return { ...withoutTheRun(character), giftOffer: undefined };
}

/** The hero as the run found them: what it gave is gone, and only what belongs to the soul is left. */
function withoutTheRun(character: Character): Character {
  // Refill the body to the LEVEL-1 ceiling the soul will actually descend with,
  // not the life's leveled max. This is the same number startDelve rebuilds
  // on descent, so the town no longer shows e.g. 46/46 and then
  // snaps to 16 on Descend. runAsiGains is cleared so in-run ASI gains do not
  // compound into the next life.
  const hpMax = level1HpMax({ ...character, runAsiGains: undefined });
  return {
    ...character,
    ...gearResetToKit(character),
    runAsiGains: undefined,
    level: 1,
    xp: 0,
    // The school/archetype is a per-run choice re-made at the subclass level;
    // clear it so the next life re-picks rather than inheriting the dead life's.
    subclassId: null,
    ...NOTHING_GAINED,
    conditions: [],
    hp: { current: hpMax, max: hpMax, temp: 0 },
  };
}

/** The post-fight reward tally shown by the spoils screen after a combat clear. */
export interface LootSummary {
  gold: number;
  xp: number;
  /** Potions that were lying around, by item id. */
  potions: string[];
  /** A relic found here. `worn`: it went on at once, because nothing of its kind was. */
  relic?: { id: RelicPower; worn: boolean };
  /**
   * Renown this fight earned toward the run total (mobs felled + boss bonus,
   * pre run-end multipliers). Surfaced on the spoils screen so the player sees
   * progress accrue; the full multiplied total settles on DelveSummary.
   */
  renown: number;
}

/**
 * The active run: delve state + the cross-cutting orchestrators that mutate
 * delve, character, combat, screen, and meta together. gameStore saves
 * the run, so a reload resumes it.
 */
interface DelveStoreState {
  delve: DelveState | null;
  /**
   * What the last fight left, shown on the spoils screen before the player may go on.
   * Set when a fight is won, cleared by acceptSpoils. The chest of an elite or a boss is on the delve.
   */
  lastLoot: LootSummary | null;
  /**
   * The room just cleared, held until the player accepts the spoils. Used by
   * acceptSpoils to fire boss taunts and chapter bookkeeping after advancing.
   */
  pendingSpoilsRoom: RoomSpec | null;
  /**
   * What each merchant has sold, by room id: `item-N`, a potion's id or `relic`. It keeps the
   * shelf empty when the player looks at their gear and comes back. Room ids repeat in every
   * run, so it is cleared on each descent.
   */
  purchasedShopKeys: Record<string, string[]>;

  setDelve: (delve: DelveState | null) => void;
  startDelve: (delve: DelveState) => void;
  /**
   * Finish the current node: reveal the route map at a branch, walk straight
   * through a forced step, or complete the run at the final boss.
   */
  advanceRoom: () => void;
  /** Step the run into a chosen reachable next node from the route map. */
  chooseRoom: (nextId: string) => void;
  /**
   * Credit gold/xp from a combat or non-combat source. Pass `skipLevelUpRoute`
   * when the caller will gate progression behind the spoils screen — the level-up
   * check should fire from acceptSpoils after the room has advanced, not here.
   */
  addDelveReward: (gold: number, xp: number, skipLevelUpRoute?: boolean) => void;
  /** Credit gold from a non-combat source (e.g. Shrine Tithe) to purse + ledger. */
  grantTitheGold: (amount: number) => void;
  /**
   * Settle a cleared combat/boss room: gold drops, room advance, first-blood /
   * boss taunts, chapter-boss + NPC-reveal bookkeeping. The view just dispatches.
   */
  resolveRoomVictory: (room: RoomSpec) => void;
  finishDelve: () => void;
  failDelve: () => void;
  abandonDelve: () => void;
  markChapter1BossKilled: () => void;
  creditChapterClearGold: (clearedChapter?: number) => void;
  /** The gift this life starts with, from the ones on offer. */
  chooseGift: (gift: GiftId) => void;
  /** The item or the blessing that the gift lets the hero start with. */
  takeFirstPick: (id: string) => void;
  /** The one thing a camp has time for: rest, have a worn piece raised, or stake it and take one of the others. */
  restAtCamp: () => void;
  visitSmith: (slot: EquipSlot) => void;
  stakeAtCamp: (slot: EquipSlot) => void;
  takeStake: (index: number) => void;
  /** Lays out the blessings of this room's altar, once. */
  openAltar: () => void;
  /** One of the blessings the altar of this room has on offer. */
  takeBlessing: (id: BlessingId) => void;
  /**
   * Resolve the elite node's risk/reward decision. 'fight' engages the encounter
   * (the spawn-on-enter effect builds it; a win may yield a relic);
   * 'gold' takes the safe purse and advances past the node with no fight, no loot,
   * and no relic.
   */
  pickEliteChoice: (choice: 'fight' | 'gold') => void;
  /** Whoever is waiting in this room: fight them, or give them what you owe. */
  answerGrudge: (choice: 'fight' | 'pay') => void;
  /** Decide about the enemy that's still breathing on the spoils screen. */
  answerSurvivor: (choice: SurvivorChoice) => void;
  purchaseFromMerchant: (itemId: string) => { ok: boolean; reason?: string };
  /** Puts items to choose one from in this room. */
  leaveChest: (room: RoomSpec, find: NonNullable<EventPick['find']>) => void;
  /** Keeps one thing from the chest, worn at once, or leaves everything for the gold (null). */
  takeFromChest: (index: number | null) => void;
  /** Buys an item from this merchant, or steals it. It goes on at once. */
  takeFromMerchant: (index: number, steal?: boolean) => boolean;
  buyRelic: () => boolean;
  /** Walks through a room on the map without stopping (Cloak of the Nightwind). */
  skipRoom: (id: string) => void;
  /** Record a shop stock key as bought so the rack disables/hides it on re-entry. */
  recordShopPurchase: (roomId: string, key: string) => void;
  /**
   * Accept the spoils screen: advance the room, fire boss taunts/bookkeeping,
   * then route to level-up (if the fight leveled up the character) or back to
   * the delve. This is the ONLY way to proceed past a combat victory.
   */
  acceptSpoils: () => void;
  /** Clear the loot summary without advancing (internal / legacy). */
  clearLastLoot: () => void;
}

/** What a room has for the hero depends on the run and the room, never on when they look. */
export const offerSeed = (delve: DelveState, roomId: string): string => `${delve.seed ?? ''}${roomId}`;

/** The items a merchant has out: the same ones for the whole visit. */
export const stallOf = (delve: DelveState, character: Character, room: RoomSpec): ItemRef[] =>
  delve.stall?.roomId === room.id ? delve.stall.items : offerItems(character, { seed: offerSeed(delve, room.id), chapter: room.chapter ?? 1, count: 3 });

/** The relic this merchant sells, once relics are open. What was bought here stays on the shelf, marked as sold. */
export function relicOffer(delve: DelveState, character: Character, room: RoomSpec): { id: RelicPower; cost: number } | null {
  const meta = useMetaStore.getState();
  if (!isFeatureUnlocked('relics', meta)) return null;
  const id = relicForSale(offerSeed(delve, room.id), room.chapter ?? 1, meta.ownedRelics);
  return id && { id, cost: relicPrice(character, meta.ownedRelics.length, room.chapter ?? 1, priceFactor(delve, room.id)) };
}

/** The Cloak goes past any room but the boss's. */
export const mayWalkThrough = (character: Character, room: RoomSpec): boolean => room.kind !== 'boss' && !room.locked && canSkipRoom(character, room.chapter ?? 1);

/** The third piece of a set has gone on. */
function noteWholeSet(ref: ItemRef): void {
  const set = POWER_GEAR.get(ref.itemId)?.set;
  const { character } = useCharacterStore.getState();
  if (set && character && setPiecesWorn(character, set) === 3) useMetaStore.getState().recordSetWorn(set);
}

/** The camp the hero is at, if it still has time for this. */
function campNow(delve: DelveState | null, deed: CampDeed): { delve: DelveState; camp: CampState; character: Character; chapter: number } | null {
  const { character } = useCharacterStore.getState();
  const room = delve?.rooms[delve.currentRoomIdx];
  if (!delve || !character || (room?.kind !== 'camp' && room?.kind !== 'rest')) return null;
  const camp = delve.camp?.roomId === room.id ? delve.camp : { roomId: room.id };
  const smithIsFree = deed === 'smith' && !camp.freeSmith && freeUpgradesAtCamp(character) > 0;
  return camp.did && !smithIsFree ? null : { delve, camp, character, chapter: room.chapter ?? 1 };
}

/** Play a story beat once: queue it, remember it, and name the speaker if it does. */
function playBeat(beat: LoreBeat, at: Heard): void {
  const meta = useMetaStore.getState();
  useScreenStore.getState().playLoreBeat(beat.speaker, 'story', beat.text, at);
  meta.markDialogueBeatSeen(beat.id);
  if (beat.reveals) meta.markNpcKnown(beat.reveals);
}

/**
 * A chapter just fell: its unheard story beats play, and whoever comments on
 * every clear (Velnaris up to his own death, Maevra after it) says a repeating
 * line if none of those beats was theirs. The last boss of a run gets no Maevra,
 * because there's no road left for her to point down.
 */
function speakAtChapterFall(chapter: number, roadGoesOn: boolean, at: Heard): void {
  const beats = chapterBeats(chapter, roadGoesOn, useMetaStore.getState().seenDialogueBeats);
  const { showTaunt } = useScreenStore.getState();
  if (chapter <= BASE_GAME_CHAPTERS && !beats.some((b) => b.speaker === 'irenicus')) {
    showTaunt('irenicus', 'chapter-clear', chapter, at);
  }
  beats.forEach((b) => playBeat(b, at));
  if (chapter >= BASE_GAME_CHAPTERS && roadGoesOn && !beats.some((b) => b.speaker === 'melissan')) {
    showTaunt('melissan', 'chapter-clear', chapter, at);
  }
}

/** Spoils and sold racks belong to one run: every start and end of a run clears them. */
export const NOTHING_CARRIED: Pick<DelveStoreState, 'lastLoot' | 'pendingSpoilsRoom' | 'purchasedShopKeys'> = {
  lastLoot: null,
  pendingSpoilsRoom: null,
  purchasedShopKeys: {},
};

export const useDelveStore = create<DelveStoreState>()((set, get) => ({
  delve: null,
  ...NOTHING_CARRIED,

  setDelve: (delve) => set({ delve }),

  startDelve: (delve) => {
    const charSlice = useCharacterStore.getState();
    const ch = charSlice.character;
    if (!ch) return;
    const meta = useMetaStore.getState();
    // Hades-style fresh run: level, xp, gold all reset to baseline.
    // Renown + Grove upgrades survived the wheel.
    const cls = getClass(ch.classId);
    // Level-1 ceiling, rebuilt every descent (see level1HpMax): hit die + CON +
    // race HP + wizard's +1 baseline + permanent Grove HP. reincarnateSoul
    // refills to the same value so the wait-screen matches the descent.
    // runAsiGains is cleared so in-run ASI gains never carry into the next run.
    const baseHpMax = level1HpMax({ ...ch, runAsiGains: undefined });
    // Coin in the Pocket seeds gold from a permanent bonus on the soul, not
    // a delve-start mutation, so we add it after the run-scoped reset to 0.
    // Higher ascension levels tighten the purse (startingGoldMult < 1).
    const ascension = getAscensionLevel(delve.ascensionLevel ?? 0);
    const startingGold = Math.floor(
      (ch.permanentBonuses?.startingGold ?? 0) * ascension.startingGoldMult,
    );
    const freshlyDescended: Character = {
      ...ch,
      ...gearResetToKit(ch),
      runAsiGains: undefined,
      level: 1,
      xp: 0,
      // Every descent picks the school again at the subclass level.
      subclassId: null,
      goldInPocket: startingGold,
      hp: { current: baseHpMax, max: baseHpMax, temp: 0 },
      hitDice: { current: 1, max: 1, die: cls.hitDie },
      resources: classStartingResources(ch.classId),
      ...NOTHING_GAINED,
      // The offer belongs to the life: leaving a run half done doesn't draw another one.
      giftOffer: ch.giftOffer ?? offerGifts(getActiveRoller(), ch),
      delveBudgets: undefined,
      nextAttackAdvantage: false,
      blessingsSealed: false,
      conditions: [],
    };
    const unlocked = meta.unlockedUpgrades;
    let hero = applyDelveStartUpgrades(withResetActionEconomy(freshlyDescended), unlocked);

    // Pilgrim's Step: seed N random blessings at delve start. Done here
    // because the upgrade's apply() is pure and can't reach the active
    // dice roller — this is the natural seam.
    const pilgrimRank = unlocked['pilgrims-step'] ?? 0;
    if (pilgrimRank > 0) {
      hero = offerBlessings(getActiveRoller(), hero, pilgrimRank).reduce(giveBlessing, hero);
    }

    // Fresh rack on every descent: room ids repeat across delves, so a stale
    // sold-state would carry one run's purchases onto the next run's shops.
    set({ delve, ...NOTHING_CARRIED });
    useCombatStore.getState().setCombat(null);
    charSlice.setCharacter(hero);
    // Account-level: every descent is one delve started. Drives the
    // progressive-unlock ladder (engine/progression/unlocks.ts).
    const prevDelveCount = meta.delveCount;
    meta.incrementDelveCount();
    // Achievement bookkeeping: which class-souls have ever been carried down.
    meta.recordClassPlayed(ch.classId);
    // Reveal-on-unlock: fire a one-time tutorial for any feature this descent
    // just opened. Reads the post-increment count off the captured prev value.
    // These are hub-surfaced (delve-count axis): if this descent crossed a
    // threshold, hold at the hub so the card(s) show BEFORE the delve — the
    // descent resumes into the delve once the last one is dismissed.
    queueUnlockTutorials(prevDelveCount, prevDelveCount + 1);
    // Fire the next story beat BEFORE the screen flips to the delve, so it is
    // already up when DelveScreen mounts: its spawn-on-enter effect holds the
    // first fight (and the first-combat coach) until the beat is dismissed.
    const beat = nextLoreBeat('descent', useMetaStore.getState());
    if (beat) playBeat(beat, { chapter: 1 });
    const screenStore = useScreenStore.getState();
    if (screenStore.hubUnlockQueue.length > 0) {
      screenStore.holdForHubUnlock();
    } else {
      screenStore.setScreen('delve');
    }
  },

  advanceRoom: () =>
    set((s) => {
      if (s.delve?.phase !== 'in-room') return s;
      const d = s.delve;
      const cur = d.rooms[d.currentRoomIdx];
      useCombatStore.getState().setCombat(null);
      const roomsCleared = d.roomsCleared + 1;

      // Legacy linear delve (no graph edges): step the array index, as before.
      if (d.currentRoomId === undefined) {
        const wasLast = d.currentRoomIdx >= d.rooms.length - 1;
        return {
          delve: {
            ...d,
            currentRoomIdx: wasLast ? d.currentRoomIdx : d.currentRoomIdx + 1,
            phase: wasLast ? 'completed' : 'in-room',
            roomsCleared,
            eliteEngaged: undefined,
          },
        };
      }

      const nextIds = cur?.next ?? [];
      // Terminal node (the final boss) — the chain has fallen.
      if (nextIds.length === 0) {
        return { delve: { ...d, phase: 'completed', roomsCleared } };
      }
      // A forced single step (intel→boss, boss→camp, camp→next entry): walk
      // straight through. Only a real fork opens the route map.
      if (nextIds.length === 1) {
        return { delve: enterRoom(d, nextIds[0], roomsCleared) };
      }
      // A real fork opens the route map.
      return { delve: { ...d, phase: 'between-rooms', roomsCleared } };
    }),

  chooseRoom: (nextId) => {
    const s = get();
    if (!s.delve) return;
    // Backstop the level-up-before-fight invariant: you cannot step into the
    // next node — and never into a fight — while a level-up is owed. Route to
    // the level-up screen instead, regardless of how the player reached the map
    // (this also catches any path that slipped past the spoils screen). After
    // leveling, hasPendingLevelUp clears and the pick goes through normally.
    const character = useCharacterStore.getState().character;
    if (character && hasPendingLevelUp(character)) {
      useScreenStore.getState().setScreen('level-up');
      return;
    }
    const cur = s.delve.rooms[s.delve.currentRoomIdx];
    // Only step to a node actually reachable from where we stand.
    if (cur?.next && !cur.next.includes(nextId)) return;
    useCombatStore.getState().setCombat(null);
    set({ delve: enterRoom(s.delve, nextId) });
  },

  addDelveReward: (gold, xp, skipLevelUpRoute = false) => {
    const s = get();
    if (!s.delve) return;
    const charSlice = useCharacterStore.getState();
    const character = charSlice.character;
    const { gold: finalGold, xp: finalXp } = earned(character, s.delve.ascensionLevel ?? 0, gold, xp);
    set({
      delve: {
        ...s.delve,
        goldEarned: s.delve.goldEarned + finalGold,
        xpEarned: s.delve.xpEarned + finalXp,
      },
    });
    if (!character) return;
    // goldEarned is the run-aggregate ledger; goldInPocket is the spendable
    // purse the shop reads from. Both must update or boss/treasure gold never
    // reaches the player.
    const nextChar: Character = {
      ...character,
      goldInPocket: character.goldInPocket + finalGold,
      xp: (character.xp ?? 0) + finalXp,
    };
    charSlice.setCharacter(nextChar);
    if (!skipLevelUpRoute && hasPendingLevelUp(nextChar)) {
      useScreenStore.getState().setScreen('level-up');
    }
  },

  grantTitheGold: (amount) => {
    if (amount <= 0) return;
    const s = get();
    const charSlice = useCharacterStore.getState();
    const character = charSlice.character;
    if (!character) return;
    // Mirror the addDelveReward split: spendable purse + run-aggregate ledger.
    charSlice.setCharacter({
      ...character,
      goldInPocket: character.goldInPocket + amount,
    });
    if (s.delve) {
      set({ delve: { ...s.delve, goldEarned: s.delve.goldEarned + amount } });
    }
  },

  resolveRoomVictory: (room) => {
    const s = get();
    const charSlice = useCharacterStore.getState();
    const character = charSlice.character;
    // A room still waiting on its spoils has been paid already.
    if (!s.delve || !character || s.pendingSpoilsRoom) return;
    // Temporary HP lasts one fight. It goes now and not when the next one starts, because an event may give some in between.
    charSlice.setCharacter({ ...character, hp: { ...character.hp, temp: 0 } });
    const pick = s.delve.eventPick?.roomId === room.id ? s.delve.eventPick : undefined;
    // An event's ambush is one more fight of its chapter.
    const fight: RoomSpec = pick?.ambush
      ? {
          ...room,
          kind: 'combat',
          ...normalFightReward(room.chapter ?? 1),
          monsters: pick.ambush.monsterDefIds.map((defId) => ({ defId, count: 1 })),
        }
      : { ...room, monsters: roomFoes(s.delve, room) };
    const purse = grudgeIn(s.delve, room)?.debt ?? 0;
    const breathing = lastOneBreathing(s.delve, fight);
    set({ delve: spendFavours(settleGrudge(s.delve, room.id), useCombatStore.getState().combat?.favoursCalled ?? []) });
    const isBossRoom = fight.kind === 'boss';
    const isRegularCombat = fight.kind === 'combat' || fight.kind === 'elite' || isBossRoom;

    const goldBefore = character.goldInPocket;
    const xpBefore = character.xp ?? 0;
    const potions: string[] = [];
    let relic: LootSummary['relic'];

    if (isRegularCombat) {
      const xpDrop = fight.xpReward ?? 0;
      // Per-monster CR-scaled gold drops, on top of any fixed room-level goldReward.
      const monsterDefIds = (fight.monsters ?? []).flatMap((m) =>
        Array.from({ length: m.count }, () => m.defId),
      );
      const mobGold = rollRoomGoldDrops(getActiveRoller(), monsterDefIds);
      let goldDrop = fightGold(character, fight, mobGold, purse);
      // Gold the event handed over up front is part of this fight's pay.
      if (pick?.ambush) goldDrop = Math.max(0, goldDrop - pick.goldGained);
      // Skip level-up routing — acceptSpoils handles that after the room advances.
      if (goldDrop || xpDrop) get().addDelveReward(goldDrop, xpDrop, true);
      const meta = useMetaStore.getState();
      // Whoever came back for the hero came well armed.
      if (hasChest(fight.kind) || purse > 0) get().leaveChest(fight, { count: 3 });
      const potionId = rollPotionDrop(getActiveRoller(), fight.kind);
      const taker = useCharacterStore.getState().character;
      if (potionId && taker && potionRoom(taker) > 0) {
        useCharacterStore.getState().setCharacter(carry(taker, { itemId: potionId }));
        potions.push(potionId);
      }
      if (isFeatureUnlocked('relics', meta) && rollRelicDrop(getActiveRoller(), fight.kind)) {
        relic = meta.findNewRelic() ?? undefined;
      }
      // Achievement counters: a win ending on a single hit point, and elites
      // felled in open battle (the fight path — the toll path never reaches here).
      if (useCharacterStore.getState().character?.hp.current === 1) meta.recordLowHpWin();
      if (fight.kind === 'elite') meta.recordEliteFightWin();
    }
    // Tally actual deltas (addDelveReward has the last word on them).
    const after = useCharacterStore.getState().character ?? character;
    const goldGained = after.goldInPocket - goldBefore;
    const xpGained = (after.xp ?? xpBefore) - xpBefore;

    // Codex: monsters a boss called in never appear in the room's own list.
    for (const c of useCombatStore.getState().combat?.combatants ?? []) {
      const meta = useMetaStore.getState();
      if (c.kind === 'monster' && !meta.discoveredMonsters.includes(c.instance.defId)) meta.discoverMonster(c.instance.defId);
    }
    useCombatStore.getState().setCombat(null);
    // Progress-renown: every mob this room held is now dead. Tally them onto the
    // run ledger (computeDelveRenown reads delve.mobsKilled at finish) and surface
    // this fight's slice on the spoils screen.
    const mobsThisRoom = isRegularCombat
      ? (fight.monsters ?? []).reduce((n, m) => n + m.count, 0)
      : 0;
    const fightRenown = roomRenownReward(fight);
    // Store the cleared room so acceptSpoils can fire boss taunts / bookkeeping.
    // Always show the spoils screen — the rhythm beat fires even on a 0/0 drop.
    set((cur) => ({
      lastLoot: {
        gold: goldGained,
        xp: xpGained,
        potions,
        relic,
        renown: fightRenown,
      },
      pendingSpoilsRoom: room,
      delve: cur.delve
        ? { ...cur.delve, mobsKilled: (cur.delve.mobsKilled ?? 0) + mobsThisRoom, survivor: breathing ? { roomId: room.id, defId: breathing } : undefined }
        : cur.delve,
    }));
    useScreenStore.getState().setScreen('spoils');
  },

  acceptSpoils: () => {
    const s = get();
    const room = s.pendingSpoilsRoom;
    if (!room) return;
    set({ lastLoot: null, pendingSpoilsRoom: null });

    get().advanceRoom();

    // Inara whispers on the FIRST cleared room of the run. Fired synchronously
    // at the transition (not deferred), so it's the active dialogue before the
    // next room mounts — DelveScreen then holds that room's fight behind it.
    const d = get().delve;
    if (d?.roomsCleared === 1 && room.kind !== 'boss') {
      const beat = nextLoreBeat('first-win', useMetaStore.getState());
      if (beat) playBeat(beat, room);
      else useScreenStore.getState().showTaunt('imoen', 'first-blood', undefined, room);
    }
    if (room.kind === 'boss') {
      const bossIdx = s.delve?.rooms.findIndex((r) => r.id === room.id) ?? -1;
      const clearedChapter =
        bossIdx >= 0
          ? (s.delve?.rooms.slice(0, bossIdx + 1).filter((r) => r.kind === 'boss').length ?? 1)
          : 1;
      // Fire the chapter-unlock reveal the INSTANT this chapter falls — and advance
      // the chaptersCleared high-water now so whatever this clear just unlocked
      // goes live for the REST of this run, not
      // only the next one. recordChapterCleared is an idempotent Math.max and
      // seenTutorials dedupes, so finishDelve's run-end re-fire stays a no-op.
      const prevChapters = useMetaStore.getState().chaptersCleared;
      useMetaStore.getState().recordChapterCleared(clearedChapter);
      queueChapterUnlockTutorials(prevChapters, useMetaStore.getState().chaptersCleared);
      // Synchronous, so it holds the next room instead of landing on top of it.
      speakAtChapterFall(clearedChapter, clearedChapter < (s.delve?.chapterCount ?? TOTAL_CHAPTERS), room);
      get().creditChapterClearGold(clearedChapter);
    }
    // Chained Godwake delve: Karzok is the Ch1 boss. Flag the kill. The Voice is
    // NOT named here — the antagonist's name stays hidden until the Chapter-10 lore
    // beat (content/loreBeats.ts) reveals it; a Chapter-1 clear is far too early.
    if (
      room.kind === 'boss' &&
      room.monsters?.[0]?.defId === 'duergar-ilyich' &&
      s.delve?.chapterId === 'godwake'
    ) {
      get().markChapter1BossKilled();
    }

    // Achievement check: a cleared chapter, banked relic/set drops from the room
    // just resolved, and the low-HP / elite counters are all settled by now.
    runAchievementCheck();

    // Level up or return to the delve (room already advanced above).
    const updatedChar = useCharacterStore.getState().character;
    if (updatedChar && hasPendingLevelUp(updatedChar)) {
      useScreenStore.getState().setScreen('level-up');
    } else {
      useScreenStore.getState().setScreen('delve');
    }
  },

  finishDelve: () => {
    const s = get();
    const charSlice = useCharacterStore.getState();
    const character = charSlice.character;
    const meta = useMetaStore.getState();
    if (!character) return;
    if (!s.delve) {
      useScreenStore.getState().setScreen('hub');
      useCombatStore.getState().setCombat(null);
      return;
    }
    const wonBoss = s.delve.phase === 'completed';
    const bossLimitIdx = wonBoss
      ? s.delve.currentRoomIdx + 1
      : s.delve.currentRoomIdx;
    const bossesKilled = s.delve.rooms
      .slice(0, bossLimitIdx)
      .filter((r) => r.kind === 'boss').length;
    const ch1Killed = s.delve.chapter1BossKilled === true;
    // Beating the run's final boss = its chain fell. Mid-run deaths credit the
    // chapter bosses actually killed. The room-10 flag is a belt-and-braces
    // floor for chapter 1 (it's set the instant Karzok dies).
    const chaptersThisRun = wonBoss
      ? Math.max(bossesKilled, 1)
      : Math.max(bossesKilled, ch1Killed ? 1 : 0);
    // The win fires when the run beats ITS OWN final chapter — Velnaris at Ch11
    // for a base run, Maevra at Ch14 for New Game+ — read off the delve's own
    // chapterCount, not a global constant, so a base run can win before the
    // Throne chapters exist in the chain at all.
    const chapterCount = s.delve.chapterCount ?? TOTAL_CHAPTERS;
    const isFullChain = chapterCount >= TOTAL_CHAPTERS;
    const beatFinalChapter = wonBoss && chaptersThisRun >= chapterCount;
    // Beating the run's OWN final chapter (Velnaris at Ch11 for a base run,
    // Maevra at Ch14 for New Game+) detours to the narrative finale BEFORE the
    // soul settles: the ending screen reads the still-'completed' delve, then
    // re-enters finishDelve() on conclude to run the deferred settle below.
    // Completion is recorded HERE, at the win moment, not in the lazy-loaded
    // ending screen (#366): a stale chunk must never cost the player the clear
    // (or the New Game+ it unlocks).
    //
    // The Throne finale REPLAYS on every full-chain Maevra kill — it's the
    // true-clear payoff and must always play, like a proper ending. Gating the
    // DISPLAY on `throneCompleted` permanently hid it from anyone whose flag was
    // set without ever seeing the credits: the win-moment record above fires even
    // if the lazy ending chunk crashed, a refresh interrupted it, or the player
    // walked straight on to New Game+ — and gameStore hydration also recovers the
    // flag from `chaptersCleared >= 14`. So the flag is for UNLOCKS only; the
    // base Pit ending (Velnaris) stays first-time, but the Throne does not gate
    // on it. The re-entry breaker is the held delve's `renownSettled` (set below
    // when the ending fires): the conclude call comes back through here with it
    // set, so this block is skipped and the run falls through to the settle.
    const showFinale =
      beatFinalChapter &&
      !s.delve.renownSettled &&
      (isFullChain || !meta.gameCompleted);
    if (showFinale) {
      // Bank renown NOW, at the win moment — the deferral to the ending screen's
      // conclude lost the ENTIRE run's renown whenever the player left the finale
      // any other way (a refresh, or straight on to New Game+): the re-entry that
      // settled it simply never fired. computeDelveRenown reads the same delve
      // DelveSummary just displayed, so the banked amount matches what
      // the player was shown. `renownSettled` marks the held delve so the conclude
      // re-entry's fall-through settle pays the soul exactly once. Reincarnation
      // and the move to hub stay deferred to that re-entry (the soul is still
      // alive on the finale screen).
      const renownGain = computeDelveRenown(s.delve).total;
      charSlice.setCharacter({ ...character, renown: character.renown + renownGain });
      meta.markGameCompleted();
      if (isFullChain) meta.markThroneCompleted();
      set({ delve: { ...s.delve, renownSettled: true } });
      useScreenStore.getState().setScreen('ending');
      return;
    }
    // Renown pays for PROGRESS — mobs felled + bosses broken + depth reached —
    // on top of a tiny clear/fail floor, then scaled by ascension.
    // computeDelveRenown is the shared source of truth so DelveSummary's display
    // and this banked amount can never drift apart. A run that
    // already banked at its win moment (the ending re-entry, renownSettled) adds
    // nothing here so the soul is paid exactly once.
    const renownGain = s.delve.renownSettled
      ? 0
      : computeDelveRenown(s.delve).total;
    const withRenown: Character = {
      ...character,
      renown: character.renown + renownGain,
    };
    // A clear turns the wheel here; a death already reincarnated in failDelve,
    // so on the death path we only wipe run-scoped fields (this also covers
    // direct finishDelve() calls in tests that never went through failDelve).
    const settled: Character = wonBoss
      ? reincarnateSoul(withRenown)
      : {
          ...withRenown,
          ...NOTHING_GAINED,
        };
    charSlice.setCharacter(settled);
    set({ delve: null, ...NOTHING_CARRIED });
    useCombatStore.getState().setCombat(null);
    useScreenStore.getState().setScreen('hub');
    if (chaptersThisRun > 0) {
      const prevChapters = meta.chaptersCleared;
      meta.recordChapterCleared(chaptersThisRun);
      // Per-class depth high-water for the class-specific achievements (bard arc,
      // "every soul", "eight masters"). classId rides reincarnation unchanged.
      meta.recordClassChapterClear(character.classId, chaptersThisRun);
      // Reaching a new depth opens the next advantage — fire the reveal for any
      // power feature this clear just unlocked (boss-intel, relics).
      queueChapterUnlockTutorials(prevChapters, useMetaStore.getState().chaptersCleared);
    }
    // A clear of the full chain advances the world: clearing at the current
    // highest unlocked ascension opens the next rung. Replaying a lower level
    // unlocks nothing new (Spire-style).
    if (wonBoss) {
      meta.unlockNextAscension(s.delve.ascensionLevel ?? 0);
      // Achievement high-water: the deepest ascension a run was beaten at, and
      // separately the deepest ascension the FULL chain (Maevra) fell at.
      meta.recordClearAscension(s.delve.ascensionLevel ?? 0);
      if (isFullChain) meta.recordThroneAscension(s.delve.ascensionLevel ?? 0);
    }
    if (!meta.druidGroveUnlocked && settled.renown >= GROVE_UNLOCK_THRESHOLD) {
      meta.setDruidGroveUnlocked(true);
    }
    // Run's over (clear or death): evaluate every milestone it may have crossed.
    runAchievementCheck();
  },

  failDelve: () => {
    const s = get();
    const charSlice = useCharacterStore.getState();
    const character = charSlice.character;
    if (!s.delve || s.delve.phase === 'failed' || !character) return;
    // Death turns the wheel — but the run's renown belongs to the soul that
    // WALKED it: settle here with the DYING character, bank onto the
    // reincarnated soul, and
    // mark the delve settled so finishDelve's fall-through pays exactly once.
    const failed = { ...s.delve, phase: 'failed' as const };
    const breakdown = computeDelveRenown(failed);
    const reborn = reincarnateSoul(character);
    set({ delve: { ...failed, renownSettled: true, renownSettledBreakdown: breakdown } });
    charSlice.setCharacter({ ...reborn, renown: reborn.renown + breakdown.total });
  },

  abandonDelve: () => {
    const charSlice = useCharacterStore.getState();
    const character = charSlice.character;
    if (!character) return;
    const { delve } = get(), meta = useMetaStore.getState();
    const earned = delve ? renownForLeaving(delve) : 0, bosses = delve ? computeDelveRenown(delve).bossesKilled : 0;
    charSlice.setCharacter(longRest({ ...withoutTheRun(character), goldInPocket: 0, renown: character.renown + earned }));
    set({ delve: null, ...NOTHING_CARRIED });
    useCombatStore.getState().setCombat(null);
    useScreenStore.getState().setScreen('hub');
    // A first hero who comes home with renown has to be able to spend it, without having died.
    if (earned > 0 && !isFeatureUnlocked('grove', meta) && !meta.seenTutorials.includes('grove')) useScreenStore.getState().enqueueHubUnlocks(['grove']);
    if (earned > 0) meta.setDruidGroveUnlocked(true);
    if (bosses > 0) meta.recordClassChapterClear(character.classId, bosses);
    runAchievementCheck();
  },

  markChapter1BossKilled: () =>
    set((s) => (s.delve ? { delve: { ...s.delve, chapter1BossKilled: true } } : s)),

  creditChapterClearGold: (clearedChapter = 1) => {
    const s = get();
    const charSlice = useCharacterStore.getState();
    const character = charSlice.character;
    if (!s.delve || !character) return;
    // Two sources stack: Quartermaster's Stipend (delveStart, top-level) and
    // Coin in the Pocket's per-clear payout (permanent, permanentBonuses).
    // The Stipend SCALES with the chapter just cleared (owner: a flat +10 was
    // irrelevant by the late game) — Ch1 pays 1x, Ch14 pays 14x. Coin in the
    // Pocket's per-clear payout stays flat.
    const bonus =
      (character.chapterClearGoldBonus ?? 0) * Math.max(1, clearedChapter) +
      (character.permanentBonuses?.chapterClearGold ?? 0);
    if (bonus <= 0) return;
    charSlice.setCharacter({
      ...character,
      goldInPocket: character.goldInPocket + bonus,
    });
    set({ delve: { ...s.delve, goldEarned: s.delve.goldEarned + bonus } });
  },

  chooseGift: (gift) => {
    const { delve } = get();
    const { character, setCharacter } = useCharacterStore.getState();
    if (!delve || !character || !choosesGift(character) || !character.giftOffer!.includes(gift)) return;
    const hero = takeGift(character, gift), roller = getActiveRoller();
    const firstPick =
      gift === 'magpies-eye' ? { items: firstItems(hero, offerSeed(delve, '')) } : gift === 'empty-purse' ? { blessings: offerBlessings(roller, hero) } : undefined;
    setCharacter(hero);
    set({ delve: { ...delve, firstPick, dearer: gift === 'cursed-coin' ? CURSED_COIN.dearer : undefined } });
    if (!firstPick && hasPendingLevelUp(hero)) useScreenStore.getState().setScreen('level-up');
  },

  takeFirstPick: (id) => {
    const { delve } = get();
    const { character, setCharacter } = useCharacterStore.getState();
    const pick = delve?.firstPick;
    if (!delve || !character || !pick) return;
    if ('items' in pick) {
      const ref = pick.items.find((item) => item.itemId === id);
      if (!ref) return;
      setCharacter(takeItem(character, ref));
      noteWholeSet(ref);
    } else {
      const blessing = pick.blessings.find((b) => b === id);
      if (!blessing) return;
      setCharacter(giveBlessing(character, blessing));
    }
    set({ delve: { ...delve, firstPick: undefined } });
  },

  restAtCamp: () => {
    const at = campNow(get().delve, 'rest');
    if (!at) return;
    useCharacterStore.getState().setCharacter(restAtCamp(at.character));
    set({ delve: { ...at.delve, camp: { ...at.camp, did: 'rest', healed: restHeals(at.character) } } });
  },

  visitSmith: (slot) => {
    const at = campNow(get().delve, 'smith');
    if (!at) return;
    if (!canRaise(at.character, slot, at.chapter)) return;
    const raised = raise(at.character, slot, at.chapter);
    useCharacterStore.getState().setCharacter(raised);
    const free = !at.camp.freeSmith && freeUpgradesAtCamp(at.character) > 0;
    set({ delve: { ...at.delve, camp: { ...at.camp, raised: raised.equipped[slot]!, ...(free ? { freeSmith: true } : { did: 'smith' }) } } });
  },

  stakeAtCamp: (slot) => {
    const at = campNow(get().delve, 'gamble');
    const staked = at && stakePiece(at.character, slot, offerSeed(at.delve, at.camp.roomId));
    if (!at || !staked) return;
    useCharacterStore.getState().setCharacter(staked.character);
    set({ delve: { ...at.delve, camp: { ...at.camp, did: 'gamble', piece: at.character.equipped[slot]!, slot, offer: staked.offer } } });
    useMetaStore.getState().recordDarkGambleWin();
    runAchievementCheck();
  },

  takeStake: (index) => {
    const { delve } = get();
    const { character, setCharacter } = useCharacterStore.getState();
    const ref = delve?.camp?.offer?.[index];
    if (!delve?.camp || !character || !ref || delve.camp.taken) return;
    setCharacter(takeItem(character, ref));
    set({ delve: { ...delve, camp: { ...delve.camp, taken: ref, offer: undefined } } });
    noteWholeSet(ref);
  },

  openAltar: () => {
    const { delve } = get();
    const character = useCharacterStore.getState().character;
    const room = delve?.rooms[delve.currentRoomIdx];
    if (!delve || !character || room?.kind !== 'shrine' || delve.altar?.roomId === room.id) return;
    set({ delve: { ...delve, altar: { roomId: room.id, options: offerBlessings(getActiveRoller(), character, altarSize(character)), taken: [] } } });
    if (character.shrineTitheGold) get().grantTitheGold(character.shrineTitheGold);
  },

  takeBlessing: (id) => {
    const { delve } = get();
    const { character, setCharacter } = useCharacterStore.getState();
    const altar = delve?.altar;
    if (!delve || !character || !altar || !altar.options.includes(id) || altar.taken.includes(id)) return;
    setCharacter(giveBlessing(character, id));
    set({ delve: { ...delve, altar: { ...altar, taken: [...altar.taken, id] } } });
  },

  pickEliteChoice: (choice) => {
    const s = get();
    if (s.delve?.phase !== 'in-room' || s.delve.eliteEngaged) return;
    const room = s.delve.rooms[s.delve.currentRoomIdx];
    if (room.kind !== 'elite') return;
    if (choice === 'fight') {
      // Engage: the DelveScreen spawn-on-enter effect builds the encounter once
      // this flips. A win leaves a chest, and sometimes a relic, in resolveRoomVictory.
      set({ delve: { ...s.delve, eliteEngaged: true } });
      return;
    }
    // 'gold': slip past with the hush-money. No fight, no XP, no loot, no relic.
    const hero = useCharacterStore.getState().character;
    if (hero) {
      const { gold, blow } = eliteToll(hero, room);
      if (gold > 0) get().addDelveReward(gold, 0);
      const { character, setCharacter } = useCharacterStore.getState();
      setCharacter({ ...character!, hp: { ...character!.hp, current: character!.hp.current - blow } });
    }
    // Achievement: a toll paid to slip past an elite (the coward's tithe).
    useMetaStore.getState().recordEliteGoldTaken();
    runAchievementCheck();
    get().advanceRoom();
  },

  answerGrudge: (choice) => {
    const delve = get().delve;
    const { character, setCharacter } = useCharacterStore.getState();
    const room = delve?.rooms[delve.currentRoomIdx];
    const grudge = delve && room && grudgeIn(delve, room);
    if (!character || !grudge) return;
    if (choice === 'fight') {
      set({ delve: { ...delve, grudgeFaced: room.id } });
      return;
    }
    if (character.goldInPocket < grudge.debt) return;
    setCharacter({ ...character, goldInPocket: character.goldInPocket - grudge.debt });
    set({ delve: settleGrudge(delve, room.id) });
  },

  answerSurvivor: (choice) => {
    const { delve, pendingSpoilsRoom, lastLoot } = get();
    if (!delve?.survivor || delve.survivor.choice || !pendingSpoilsRoom || !lastLoot) return;
    const { defId } = delve.survivor;
    const chapter = pendingSpoilsRoom.chapter ?? 1;
    const { character } = useCharacterStore.getState();
    set({ delve: { ...delve, survivor: { ...delve.survivor, choice } } });
    if (choice !== 'finish') {
      const effect = { kind: 'bond' as const, who: survivorBond(defId), as: choice === 'spare' ? ('friend' as const) : ('foe' as const) };
      set((s) => ({ delve: s.delve && rememberOutcome(s.delve, [effect], chapter) }));
    }
    const { gold, xp } = survivorPay(pendingSpoilsRoom);
    if (choice === 'rob') get().addDelveReward(gold, 0, true);
    if (choice === 'finish') get().addDelveReward(0, xp, true);
    const after = useCharacterStore.getState().character;
    if (!character || !after) return;
    set({
      lastLoot: {
        ...lastLoot,
        gold: lastLoot.gold + after.goldInPocket - character.goldInPocket,
        xp: lastLoot.xp + (after.xp ?? 0) - (character.xp ?? 0),
      },
    });
  },

  purchaseFromMerchant: (itemId) => {
    const charSlice = useCharacterStore.getState();
    const character = charSlice.character;
    if (!character) return { ok: false, reason: 'No character.' };
    let item;
    try {
      item = getItem(itemId);
    } catch {
      return { ok: false, reason: 'Unknown item.' };
    }
    const delve = get().delve;
    if (item.kind !== 'consumable') return { ok: false, reason: 'Unknown item.' };
    const room = delve?.rooms[delve.currentRoomIdx];
    const cost = merchantPrice(character, Math.round(potionPrice(item, room?.chapter ?? 1) * priceFactor(delve, room?.id ?? '')));
    if (character.goldInPocket < cost) {
      return { ok: false, reason: 'Not enough gold.' };
    }
    if (potionRoom(character) < 1) return { ok: false, reason: t('ui.shop.noRoomForPotion') };
    charSlice.setCharacter({ ...carry(character, { itemId }), goldInPocket: character.goldInPocket - cost });
    return { ok: true };
  },

  leaveChest: (room, { count, place }) => {
    const { character } = useCharacterStore.getState();
    const { delve } = get();
    if (!character || !delve) return;
    const chapter = room.chapter ?? 1;
    const items = offerItems(character, {
      seed: offerSeed(delve, room.id), chapter, place, boss: room.kind === 'boss',
      count: room.kind === 'event' ? count : itemsToChooseFrom(character),
    });
    if (items.length > 0) set({ delve: { ...delve, chest: { roomId: room.id, items, gold: Math.round((chestGold(chapter) * count) / 3) } } });
  },

  takeFromChest: (index) => {
    const { delve } = get();
    const { character, setCharacter } = useCharacterStore.getState();
    if (!delve?.chest || delve.chest.taken !== undefined || !character) return;
    const ref = index === null ? undefined : delve.chest.items[index];
    set({ delve: { ...delve, chest: { ...delve.chest, taken: ref ? index : null } } });
    if (!ref) return get().grantTitheGold(delve.chest.gold);
    setCharacter(takeItem(character, ref));
    noteWholeSet(ref);
  },

  takeFromMerchant: (index, steal = false) => {
    const { delve, purchasedShopKeys } = get();
    const { character, setCharacter } = useCharacterStore.getState();
    const room = delve?.rooms[delve.currentRoomIdx];
    if (!delve || !character || !room) return false;
    const items = stallOf(delve, character, room);
    const ref = items[index], key = `item-${index}`;
    if (!ref || purchasedShopKeys[room.id]?.includes(key)) return false;
    const cost = steal ? 0 : buyPrice(character, ref, priceFactor(delve, room.id));
    if (steal ? !canSteal(character) : character.goldInPocket < cost) return false;
    const paid = steal ? robbed(character) : { ...character, goldInPocket: character.goldInPocket - cost };
    setCharacter(takeItem(paid, ref));
    set({ delve: { ...delve, stall: { roomId: room.id, items } } });
    get().recordShopPurchase(room.id, key);
    noteWholeSet(ref);
    return true;
  },

  buyRelic: () => {
    const { delve, purchasedShopKeys } = get();
    const { character, setCharacter } = useCharacterStore.getState();
    const room = delve?.rooms[delve.currentRoomIdx];
    if (!delve || !character || !room || purchasedShopKeys[room.id]?.includes('relic')) return false;
    const sale = relicOffer(delve, character, room);
    if (!sale || character.goldInPocket < sale.cost) return false;
    setCharacter({ ...character, goldInPocket: character.goldInPocket - sale.cost });
    useMetaStore.getState().keepRelic(sale.id);
    get().recordShopPurchase(room.id, 'relic');
    runAchievementCheck();
    return true;
  },

  skipRoom: (id) => {
    const { delve } = get();
    const { character, setCharacter } = useCharacterStore.getState();
    const room = delve?.rooms.find((r) => r.id === id);
    if (!character || !room || !mayWalkThrough(character, room)) return;
    get().chooseRoom(id);
    if (get().delve?.currentRoomId !== id) return;
    setCharacter(skipRoom(character, room.chapter ?? 1));
    get().advanceRoom();
  },

  recordShopPurchase: (roomId, key) =>
    set((s) => {
      const existing = s.purchasedShopKeys[roomId] ?? [];
      if (existing.includes(key)) return s;
      return {
        purchasedShopKeys: { ...s.purchasedShopKeys, [roomId]: [...existing, key] },
      };
    }),

  clearLastLoot: () => set({ lastLoot: null }),
}));
