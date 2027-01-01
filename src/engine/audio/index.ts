import type { Weapon } from '../../schemas/item';
import { audioEngine } from './AudioEngine';
import { BOSS_MUSIC, COMBAT_MUSIC, type MusicId, type SfxId } from './ids';

export { audioEngine } from './AudioEngine';
export type { SfxId, MusicId } from './ids';

/** Sounds of a blow connecting. They wait for the die; the swing doesn't. */
const IMPACT_SFX: ReadonlySet<SfxId> = new Set<SfxId>(['monster_death', 'armor_clang', 'buff_surge', 'boss_phase']);
let heldQueue: SfxId[] | null = null;
let impactAt = 0;

/**
 * Resolve an attack while keeping its impact sounds back for `delayFor(result)`
 * milliseconds, so nothing is heard before the player sees the die stop. What a spell
 * does also waits `flightFor(result)`, until it arrives. The spell itself doesn't.
 */
export function withHeldSfx<T>(act: () => T, delayFor: (result: T) => number, flightFor: (result: T) => number = () => 0): T {
  const queue: SfxId[] = [];
  heldQueue = queue;
  let result: T;
  try {
    result = act();
  } finally {
    heldQueue = null;
  }
  const delay = delayFor(result);
  impactAt = delay > 0 ? Date.now() + delay : 0;
  const flight = flightFor(result);
  if (flight > 0) setTimeout(() => queue.forEach(playSfx), delay + flight);
  else queue.forEach(playImpactSfx);
  return result;
}

let opening: SfxId[] = [];
let keeping = false;

/** Resolve a blow struck while the fight is still being set up. It is heard when `playOpening` says that everyone is on screen. */
export function withOpeningSfx<T>(act: () => T): T {
  if (silent) return act();
  opening = [];
  keeping = true;
  try {
    return act();
  } finally {
    keeping = false;
  }
}

/** `settle`: how long the die of that blow takes to stop. */
export function playOpening(settle: number): void {
  const kept = opening;
  opening = [];
  impactAt = Date.now() + settle;
  for (const id of kept) (IMPACT_SFX.has(id) ? playImpactSfx : playSfx)(id);
}

let silent = false;

/** Resolve something only to see what it would do. */
export function withoutSfx<T>(act: () => T): T {
  silent = true;
  try {
    return act();
  } finally {
    silent = false;
  }
}

/** Play now, or with the impact of the attack still on the table. */
export function playImpactSfx(id: SfxId): void {
  const wait = impactAt - Date.now();
  if (wait > 0) setTimeout(() => playSfx(id), wait);
  else playSfx(id);
}

/** The wound each swing leaves. */
const LANDS_AS: Partial<Record<SfxId, SfxId>> = {
  swing_whoosh_blade: 'hit_blade',
  swing_whoosh_dagger: 'hit_pierce',
  swing_whoosh_bow: 'hit_pierce',
  swing_whoosh_blunt: 'hit_blunt',
  swing_claw_tear: 'hit_claw',
  swing_claw_tear_heavy: 'hit_claw',
};
/** Longer than any die takes to stop. */
const SWING_MS = 2500;
let swing: { lands: SfxId; at: number } | null = null;

export function playSfx(id: SfxId): void {
  if (silent) return;
  if (keeping) {
    opening.push(id);
    return;
  }
  if (heldQueue && IMPACT_SFX.has(id)) {
    heldQueue.push(id);
    return;
  }
  const lands = LANDS_AS[id];
  if (lands) swing = { lands, at: Date.now() };
  // The die only knows that something landed; the swing before it knows what.
  if (id === 'hit_thud' && swing && Date.now() - swing.at < SWING_MS) id = swing.lands;
  audioEngine.playSfx(id);
}

export function playMusic(id: MusicId): void {
  audioEngine.playMusic(id);
}

export function stopMusic(): void {
  audioEngine.stopMusic();
}

/** Bring in the next layer of the arrangement: a boss has turned. Flat themes ignore it. */
export function bumpMusicIntensity(): void {
  audioEngine.bumpMusicIntensity();
}

let lastCombatMusicId: MusicId | null = null;

function hashSignal(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * The music for a fight. `signal` (the lead monster's defId) ties a foe to a
 * theme, but two fights in a row never share one. Regular fights grow darker
 * with the chapter; elites, bosses and the Throne act have music of their own.
 */
export function pickCombatMusic(signal: string, opts: { chapter: number; boss?: boolean; elite?: boolean }): MusicId {
  const { chapter, boss, elite } = opts;
  let pool: readonly MusicId[];
  if (chapter >= 13) pool = [boss ? 'boss_throne' : 'combat_throne'];
  else if (boss) pool = BOSS_MUSIC;
  else if (elite) pool = ['combat_elite'];
  else pool = chapter <= 4 ? COMBAT_MUSIC.early : chapter <= 8 ? COMBAT_MUSIC.middle : COMBAT_MUSIC.late;
  const at = hashSignal(signal) % pool.length;
  const id = pool[at] === lastCombatMusicId ? pool[(at + 1) % pool.length] : pool[at];
  lastCombatMusicId = id;
  return id;
}

/**
 * Pick a swing SFX based on the weapon's shape. Falls back to the generic
 * `swing_whoosh` if no category applies.
 */
export function swingSfxForWeapon(weapon: Weapon): SfxId {
  const kind = weapon.countsAs ?? weapon.id;
  if (weapon.properties.includes('ammunition')) return 'swing_whoosh_bow';
  if (weapon.damageType === 'bludgeoning') return 'swing_whoosh_blunt';
  // Shapeshift claws — rending tear, never steel. Must stay ahead of the
  // light+finesse case or the light beast tiers flick like metal daggers.
  if (kind === 'dragon-claws') return 'swing_claw_tear_heavy';
  if (
    kind.startsWith('beast-claws') ||
    kind.startsWith('dire-claws')
  ) {
    return 'swing_claw_tear';
  }
  if (
    kind === 'dagger' ||
    (weapon.properties.includes('light') &&
      weapon.properties.includes('finesse'))
  ) {
    return 'swing_whoosh_dagger';
  }
  if (
    weapon.damageType === 'slashing' ||
    weapon.damageType === 'piercing'
  ) {
    return 'swing_whoosh_blade';
  }
  return 'swing_whoosh';
}
