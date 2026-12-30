import { describe, it, expect } from 'vitest';
import { combatShouldSpawn, type CombatSpawnGate } from './combatSpawn';

/** A combat room sitting ready to fight. */
const READY: CombatSpawnGate = {
  phase: 'in-room',
  hasCombat: false,
  roomKind: 'combat',
  hasMonsters: true,
  eliteEngaged: false,
  grudgeWaits: false,
};

describe('combatShouldSpawn — spawn gate', () => {
  it('builds combat for a ready combat/boss room', () => {
    expect(combatShouldSpawn(READY)).toBe(true);
    expect(combatShouldSpawn({ ...READY, roomKind: 'boss' })).toBe(true);
  });

  it('never rebuilds a fight that is already live', () => {
    expect(combatShouldSpawn({ ...READY, hasCombat: true })).toBe(false);
  });

  it('ignores non-combat rooms and empty encounters', () => {
    expect(combatShouldSpawn({ ...READY, roomKind: 'rest' })).toBe(false);
    expect(combatShouldSpawn({ ...READY, roomKind: 'event' })).toBe(false);
    expect(combatShouldSpawn({ ...READY, hasMonsters: false })).toBe(false);
  });

  it('holds an elite fight until the player engages', () => {
    expect(combatShouldSpawn({ ...READY, roomKind: 'elite', eliteEngaged: false })).toBe(false);
    expect(combatShouldSpawn({ ...READY, roomKind: 'elite', eliteEngaged: true })).toBe(true);
  });

  it('only spawns in the in-room phase', () => {
    expect(combatShouldSpawn({ ...READY, phase: 'between-rooms' })).toBe(false);
    expect(combatShouldSpawn({ ...READY, phase: 'completed' })).toBe(false);
  });
});

describe('combatShouldSpawn: a grudge comes first', () => {
  it('waits for the answer, then builds the fight', () => {
    expect(combatShouldSpawn({ ...READY, grudgeWaits: true })).toBe(false);
    expect(combatShouldSpawn({ ...READY, grudgeWaits: false })).toBe(true);
  });
});
