import { describe, expect, it } from 'vitest';
import { isBlessing } from '../content/blessings';
import { createCharacter } from '../engine/character/initialize';
import { presetCreationInput } from '../engine/character/defaultCharacter';
import { effectiveAbilityScores } from '../engine/character/derived';
import { createGodwakeDelve } from '../engine/delve';
import type { ClassId } from '../schemas/ids';
import type { Character } from '../types/character';
import type { DelveState } from '../types/delve';
import { migrateV1ToV2, SAVE_VERSION } from './persistMigration';

type Loose = Record<string, unknown>;

/** A hero as version 22 kept them: what the race gives was worked out every time. */
function oldHero(classId: ClassId, patch: Loose = {}): Loose {
  const input = presetCreationInput(classId);
  const { born: _, giftOffer: _offer, ...now } = createCharacter({ id: 'old', ...input });
  return {
    ...now, baseAbilityScores: input.baseAbilityScores, quirks: ['glass-jaw', 'tymoras-eye'], blessings: [], campBoons: [],
    permanentRenownBonusPerBane: 0.1, delveStabiliseBonus: 2, renown: 50, ...patch,
  };
}
/** With the new items already in it, as 0.11 saved it: then the run goes on. */
const load = (state: Loose) => migrateV1ToV2(structuredClone({ unlockedUpgrades: {}, ownedRelics: [], ...state }));
const hero = (state: Loose) => load(state).character as Character;

describe('a save from before gifts and blessings', () => {
  it('is version 24 now', () => expect(SAVE_VERSION).toBe(24));

  it('keeps the hero as strong as the race made them', () => {
    for (const classId of ['barbarian', 'wizard', 'fighter'] as const) {
      const now = createCharacter({ id: 'old', ...presetCreationInput(classId) });
      const converted = hero({ character: oldHero(classId) });
      expect([effectiveAbilityScores(converted), converted.born, converted.hp]).toEqual([effectiveAbilityScores(now), now.born, now.hp]);
    }
  });

  it('can be loaded again without changing a thing', () => {
    const once = load({ character: oldHero('wizard', { blessings: ['mystras-surge'] }) });
    expect(migrateV1ToV2(structuredClone(once))).toEqual(once);
  });

  it('forgets quirks, camp boons and the two free saves', () => {
    const converted = hero({ character: oldHero('fighter', { campBoons: ['steel-of-the-brave'], delveBudgets: { stabilisesUsed: 1, quirkRerollMissesRemaining: 2, cameBack: true } }) }) as unknown as Loose;
    for (const field of ['quirks', 'campBoons', 'permanentRenownBonusPerBane', 'delveStabiliseBonus']) expect(converted).not.toHaveProperty(field);
    expect(converted.delveBudgets).toEqual({ rerollsLeft: 2, cameBack: true });
  });

  it('gives a new blessing for each old one, the one with the same name when there is one', () => {
    const wizard = hero({ character: oldHero('wizard', { blessings: ['lathanders-dawn', 'mystras-surge', 'selunes-beacon'] }) });
    expect(wizard.blessings).toEqual(['eos-dawn', 'hecate-surge', 'selene-beacon']);
    const many = ['mystras-whisper', 'mystras-ward', 'mystras-veil', 'helms-bulwark', 'silvanus-root', 'tempus-edge', 'ilmaters-solace'];
    const fighter = hero({ character: oldHero('fighter', { blessings: many }) });
    expect([fighter.blessings.length, new Set(fighter.blessings).size, fighter.blessings.every(isBlessing)]).toEqual([many.length, many.length, true]);
    // No blessing of spells for a hero who casts none.
    expect(fighter.blessings).not.toContain('hecate-surge');
  });

  it("Atlas's Crown gives its max HP at once", () => {
    const { max } = hero({ character: oldHero('fighter') }).hp;
    expect(hero({ character: oldHero('fighter', { blessings: ['ilmaters-crown'] }) }).hp.max).toBe(Math.round(max * 1.15));
  });

  it('turns every old potion into a new one, in the pack and in a reward', () => {
    const refs = ['potion-of-vigor', 'antitoxin', 'elixir-of-iron', 'oil-of-sharpness', 'longsword'].map((itemId) => ({ itemId }));
    const now = ['potion-of-healing', 'potion-of-healing', 'potion-of-stone', 'potion-of-strength', 'longsword'].map((itemId) => ({ itemId }));
    const state = load({ character: oldHero('fighter', { inventory: refs }), lastLoot: { potions: refs.map((ref) => ref.itemId) } });
    expect([(state.character as Character).inventory, state.lastLoot]).toEqual([now, { potions: now.map((ref) => ref.itemId) }]);
  });

  it('pays back the two Grove nodes that are gone, once', () => {
    const state = load({ character: oldHero('fighter'), unlockedUpgrades: { 'hardier-soul': 2, 'soul-marrow': 1, 'tymoras-wager': 1 } });
    expect(state.unlockedUpgrades).toEqual({ 'tymoras-wager': 1 });
    const back = state.character!.renown - 50;
    expect(back).toBeGreaterThan(80 * 2 + 200 - 1);
    expect(migrateV1ToV2(structuredClone(state)).character!.renown).toBe(50 + back);
  });

  it('pays them back at the price of the ascension the soul has reached', () => {
    const back = (ascensionUnlocked: number) => load({ character: oldHero('fighter', { renown: 0 }), ascensionUnlocked, unlockedUpgrades: { 'hardier-soul': 3, 'soul-marrow': 3 } }).character!.renown;
    expect([back(0), back(1), back(4)]).toEqual([2137, 2564, 3953]);
  });

  describe('in the middle of a run', () => {
    const run = (kind: string, patch: Loose) => {
      const delve = createGodwakeDelve(1), currentRoomIdx = delve.rooms.findIndex((r) => r.kind === kind), roomId = delve.rooms[currentRoomIdx].id;
      const old = { ...delve, currentRoomIdx, phase: 'in-room', ...patch, ...(patch.altar ? { altar: { roomId, ...(patch.altar as Loose) } } : {}) };
      return load({ character: oldHero('fighter', { blessings: ['tempus-fury'] }), delve: old }).delve as DelveState;
    };

    it('a camp that was used stays used, and one that was not is open', () => {
      expect(run('camp', { campChoice: 'rest', campBoons: [{ tier: 1, boonId: 'pot-of-coals' }] })).toMatchObject({ camp: { did: 'rest' } });
      expect(run('rest', { restChoice: 'hone' })).toMatchObject({ camp: { did: 'smith' } });
      const open = run('camp', { campBoons: [] });
      expect(open.camp).toBeUndefined();
      expect(open).not.toHaveProperty('campBoons');
    });

    it('an altar that gave its blessing gives no other, and an open one makes a new offer', () => {
      expect(run('shrine', { altar: { options: ['helms-aegis', 'tempus-fury'], chosen: 'tempus-fury' } }).altar).toMatchObject({ options: [], taken: ['ares-fury'] });
      expect(run('shrine', { altar: { options: ['helms-aegis'], chosen: null } }).altar).toBeUndefined();
    });
  });
});
