import { describe, it, expect } from 'vitest';
import { createGodwakeDelve } from '../delve';

// ── elite-nodes: elite slots greyed (locked), not hidden, when locked ─────────

describe('elite-nodes gate (createGodwakeDelve)', () => {
  it('keeps elite nodes present but locked when elitesEnabled=false', () => {
    const delve = createGodwakeDelve({ seed: 42, elitesEnabled: false });
    const elites = delve.rooms.filter((r) => r.kind === 'elite');
    expect(elites.length).toBeGreaterThan(0);
    expect(elites.every((r) => r.locked === true)).toBe(true);
  });

  it('produces selectable (unlocked) elite rooms when elitesEnabled=true (default)', () => {
    const delve = createGodwakeDelve({ seed: 42, elitesEnabled: true });
    const elites = delve.rooms.filter((r) => r.kind === 'elite');
    expect(elites.length).toBeGreaterThan(0);
    expect(elites.some((r) => r.locked)).toBe(false);
  });

  it('lays out the identical map either way — only the locked flag differs', () => {
    const open = createGodwakeDelve({ seed: 42, elitesEnabled: true });
    const gated = createGodwakeDelve({ seed: 42, elitesEnabled: false });
    expect(gated.rooms.map((r) => r.id)).toEqual(open.rooms.map((r) => r.id));
    expect(gated.rooms.map((r) => r.kind)).toEqual(open.rooms.map((r) => r.kind));
    expect(gated.rooms.map((r) => r.next)).toEqual(open.rooms.map((r) => r.next));
  });

  it('defaults to selectable elites with no flag — the production contract (elites always available)', () => {
    // Both live descent paths (gameStore.selectCharacterAndDescend, HubScreen) now
    // hardcode elitesEnabled=true, mirroring this factory default. A fresh soul never
    // gets a locked elite.
    const delve = createGodwakeDelve({ seed: 42 });
    const elites = delve.rooms.filter((r) => r.kind === 'elite');
    expect(elites.length).toBeGreaterThan(0);
    expect(elites.every((r) => r.locked)).toBe(false);
  });
});
