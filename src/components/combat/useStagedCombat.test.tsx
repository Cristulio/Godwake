import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { useStagedCombat } from './useStagedCombat';

const hero = (hp: number) => ({ hp: { current: hp } }) as unknown as Character;
const fight = (attackId?: number) => ({ lastAttack: attackId ? { id: attackId } : undefined }) as unknown as CombatState;

describe('useStagedCombat', () => {
  it('shows the moment before a swing until the die settles', () => {
    const { result, rerender } = renderHook(({ c, s }) => useStagedCombat(c, s), {
      initialProps: { c: hero(12), s: fight() },
    });
    rerender({ c: hero(5), s: fight(1) });
    expect(result.current.rolling).toBe(true);
    expect(result.current.shown.character.hp.current).toBe(12);
    act(() => result.current.settle());
    expect(result.current.rolling).toBe(false);
    expect(result.current.shown.character.hp.current).toBe(5);
  });

  it('passes changes without a die straight through', () => {
    const { result, rerender } = renderHook(({ c, s }) => useStagedCombat(c, s), {
      initialProps: { c: hero(12), s: fight() },
    });
    rerender({ c: hero(9), s: fight() });
    expect(result.current.rolling).toBe(false);
    expect(result.current.shown.character.hp.current).toBe(9);
  });
});
