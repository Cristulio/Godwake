import type { SpellEffectKind, SpellElement } from '../../types/combat';
import type { Figure, Frame } from './figures';
import type { Drawn, LightSpot, Picture, Rgb, SheetOnCard } from './painter';
import { FINE } from './places';
import type { RoomPlan } from './rooms';

const FPS = 16;
/** Of whoever is waiting, 12 if it isn't here. */
const FRAMES_A_SECOND: Record<string, number> = { charge: 18, stand: 5 };
/** The hero is dug out of a bigger drawing: their feet stand on this row of every frame. */
export const SOLE = 159;
const STEEL: Rgb = [0.86, 0.84, 0.8], SPARK: Rgb = [1, 0.78, 0.4], EMBER: Rgb = [0.9, 0.42, 0.14], DUST: Rgb = [0.42, 0.36, 0.29], BONE: Rgb = [0.8, 0.76, 0.62], BLOOD: Rgb = [0.5, 0.05, 0.05], SMOKE: Rgb = [0.2, 0.21, 0.26];

const HUES: Record<string, Rgb> = {
  fire: [1, 0.48, 0.16], cold: [0.5, 0.85, 1], lightning: [1, 0.9, 0.45], thunder: [0.7, 0.75, 1], acid: [0.68, 0.92, 0.25], poison: [0.6, 0.85, 0.2],
  necrotic: [0.62, 0.36, 0.85], radiant: [1, 0.88, 0.55], force: [0.4, 0.6, 1], psychic: [1, 0.5, 0.86],
};
const hueOf = (type?: string): Rgb => HUES[type ?? ''] ?? HUES.force;

/** How each spell crosses the room. What isn't here belongs to a weapon, and the swing already shows it. */
const FLIGHT: Partial<Record<SpellEffectKind, { how: 'bolt' | 'darts' | 'cone' | 'burst' | 'fork' | 'drain' | 'aura' | 'mark' | 'cloud'; hue?: Rgb }>> = {
  'magic-missile': { how: 'darts', hue: HUES.force }, 'burning-hands': { how: 'cone', hue: HUES.fire }, 'spell-bolt': { how: 'bolt' }, 'nature-flame': { how: 'bolt', hue: HUES.fire }, 'thorn-lash': { how: 'bolt', hue: HUES.poison },
  'hold-person': { how: 'mark', hue: HUES.radiant }, 'spell-burst': { how: 'burst' }, 'spell-fork': { how: 'fork', hue: HUES.lightning }, 'spell-drain': { how: 'drain', hue: HUES.necrotic }, 'sustain-drain': { how: 'drain', hue: BLOOD },
  shield: { how: 'aura', hue: HUES.force }, 'mage-armor': { how: 'aura', hue: HUES.force }, 'misty-step': { how: 'aura', hue: HUES.cold }, rage: { how: 'aura', hue: [1, 0.25, 0.15] }, reckless: { how: 'aura', hue: [1, 0.35, 0.2] },
  'cunning-action': { how: 'aura', hue: SMOKE }, 'second-wind': { how: 'aura', hue: [0.45, 0.95, 0.45] }, 'action-surge': { how: 'aura', hue: SPARK }, regrowth: { how: 'aura', hue: [0.45, 0.95, 0.45] }, 'ki-charge': { how: 'aura', hue: HUES.cold },
  'sustain-heal': { how: 'aura', hue: [0.45, 0.95, 0.45] }, 'sustain-ward': { how: 'aura', hue: SPARK }, 'enemy-frenzy': { how: 'aura', hue: [1, 0.25, 0.15] }, 'enemy-summon': { how: 'aura', hue: HUES.necrotic },
  'hunters-mark': { how: 'mark', hue: SPARK }, colossus: { how: 'mark', hue: SPARK }, 'debuff-poison': { how: 'cloud', hue: HUES.poison }, 'debuff-frighten': { how: 'cloud', hue: HUES.necrotic }, 'debuff-blind': { how: 'cloud', hue: SMOKE },
  'debuff-weaken': { how: 'cloud', hue: SMOKE }, 'debuff-restrain': { how: 'cloud', hue: BONE },
};

/** The frame of a cast where the hand lets go. */
const releaseOf = (frames: number) => Math.round(frames * 0.65);

interface Play {
  move: string;
  from: number;
  /** The frame where the blow lands, and how long after the start it should. */
  contact?: { frame: number; ms: number };
  travel: number;
  /** How much lower the target stands. */
  drop?: number;
  /** Stay on the last frame. */
  hold?: boolean;
  trail?: Rgb;
}

export interface Actor {
  id: string;
  figure: Figure;
  sheet: SheetOnCard;
  weapon: string;
  /** Where the feet rest, in steps. */
  x: number;
  ground: number;
  side: 1 | -1;
  /** Room the body takes, in steps. */
  wide: number;
  gain: number;
  black?: boolean;
  bones: boolean;
  idle: string;
  /** When it began to stand that way. */
  since: number;
  /** Its breathing starts here, so no two move together. */
  beat: number;
  play: Play | null;
  walk: { from: number; at: number; ms: number } | null;
  /** Out of the way of a blow meant for somebody else. */
  aside: { from: number; to: number; at: number; ms: number; until: number };
  /** How far from home it was when something cut its last move short, and how long it takes to walk that back. */
  carry: { x: number; y: number; at: number; ms: number };
  /** 0 to 1: how much of the extra light it has. */
  glow: number;
  dead: boolean;
  diedAt: number;
  flashUntil: number;
  dodge: number;
}

interface Dot { x: number; y: number; vx: number; vy: number; age: number; life: number; hue: Rgb; cool: Rgb; size: number; pull: number; drag: number; floor: number; kind: number; grow: number }
interface Flare { x: number; y: number; reach: number; hue: Rgb; power: number; at: number; ms: number }
interface Shot { from: [number, number]; to: [number, number]; at: number; ms: number; hue: Rgb; how: 'orb' | 'arrow'; arc: number; big?: number; land: () => void }

/** How long a body takes to reach the floor. */
const FALL = 1150;
/** About how long a spell takes to arrive, so that what it does is heard then. A weapon, or a spell on oneself, takes nothing. */
export const flightOf = (kind?: SpellEffectKind) => (kind && FLIGHT[kind] && !['aura', 'mark', 'cloud'].includes(FLIGHT[kind].how) ? 640 : 0);
/** Where an attacker stops, from the middle of its target. */
const ARM = 52;
const WARM: Rgb = [1, 0.9, 0.74];
/** What light there is without any fire. */
const AIR: Rgb = [0.27, 0.33, 0.42];

/** The size of a dot in pixels: a spark stays one pixel, the rest grow with the picture. */
const grain = (size: number) => Math.max(1, Math.round(size * FINE - 0.5));

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const bell = (s: number) => (Math.random() + Math.random() + Math.random() - 1.5) * s;

/** Puts what the rules decided on stage. It has its own clock, so a heavy blow can stop time for a moment. */
export class Director {
  actors = new Map<string, Actor>();
  private now = 0;
  private stopped = 0;
  private dots: Dot[] = [];
  private flares: Flare[] = [];
  private shots: Shot[] = [];
  private later: { at: number; run: () => void }[] = [];
  private still: (() => void) | null = null;
  private shaking = { until: 0, much: 0 };
  private swings = 0;
  private lastBeat = -1;
  private burnt: number[] = [];
  /** 0 is black. It opens from there. */
  private dim = 0;
  /** Blows come thick at four times the speed, so each one lights the room less. */
  private bright = 1;
  private heeded: { aimed: string | null; next: string | null } = { aimed: null, next: null };

  private plan: RoomPlan;
  private calm: boolean;
  private light: number;

  /** `light`: how much of the room's own light there is. The deeper, the less. */
  constructor(plan: RoomPlan, calm = false, light = 1) {
    this.plan = plan;
    this.calm = calm;
    this.light = light;
  }

  wait(ms: number, run: () => void) { this.later.push({ at: this.now + ms, run }); }

  /** Runs once nothing is flying, no blow is on its way and whoever fell is on the floor. */
  whenStill(run: () => void) { this.still = run; }

  private get busy() {
    return this.later.length > 0 || this.shots.length > 0 || [...this.actors.values()].some((a) => a.dead && this.now - a.diedAt < FALL);
  }

  add(actor: Omit<Actor, 'play' | 'walk' | 'dead' | 'diedAt' | 'flashUntil' | 'dodge' | 'beat' | 'idle' | 'since' | 'aside' | 'carry' | 'glow'>) {
    this.actors.set(actor.id, { ...actor, idle: 'idle', since: 0, beat: Math.random() * 900, play: null, walk: null, dead: false, diedAt: 0, flashUntil: 0, dodge: -1e9, aside: { from: 0, to: 0, at: 0, ms: 1, until: 0 }, carry: { x: 0, y: 0, at: 0, ms: 1 }, glow: 0 });
  }

  dress(id: string, look: { figure: Figure; sheet: SheetOnCard; weapon: string; gain: number; black: boolean }) {
    const a = this.actors.get(id);
    if (!a) return;
    // Another shape may not know what the old one was doing: a bear has no guard.
    const { moves } = look.figure.book;
    Object.assign(a, look, moves[a.idle] ? {} : { idle: 'idle' }, a.play && !moves[a.play.move] ? { play: undefined } : {});
  }

  /** Walks to a new place, or in from the dark. */
  moveTo(id: string, x: number, ground: number, from?: number) {
    const a = this.actors.get(id);
    if (!a || (a.x === x && a.ground === ground && from === undefined)) return;
    const start = from ?? a.x;
    Object.assign(a, { x, ground });
    if (this.calm) return;
    a.walk = { from: start, at: this.now, ms: Math.max(200, Math.abs(x - start) * 5.2) };
  }

  setIdle(id: string, idle: string) {
    const a = this.actors.get(id);
    if (a && a.idle !== idle && a.figure.book.moves[idle]) Object.assign(a, { idle, since: this.now });
  }

  /** More light for whoever the player points at, and for whoever strikes next. */
  heed(aimed: string | null, next: string | null) { this.heeded = { aimed, next }; }

  private start(a: Actor, move: string, more: Partial<Play> = {}) {
    if (!a.figure.book.moves[move]) return;
    if (a.play) {
      const { go, travel } = this.frameOf(a), x = this.carried(a, 'x') + a.side * (go < 0 ? go * 40 : go * travel);
      // The dead stay where they fall. A new blow has to land in its place, so by then nothing may be left to walk.
      a.carry = { x, y: this.drop(a, go), at: this.now, ms: move === 'death' ? Infinity : Math.min(more.contact?.ms ?? Infinity, Math.max(120, Math.abs(x) * 1.5)) };
    }
    a.play = { move, from: this.now, travel: 0, ...more };
  }

  /** The attacker goes, so that the blow lands in `ms`. Whoever fights with spells has no blow of its own: it casts, in the color of its damage. */
  swing(id: string, targetId: string, ms: number, heavy = false, type?: string) {
    const a = this.actors.get(id), target = this.actors.get(targetId);
    if (!a || !target || a.dead) return;
    const moves = a.figure.book.moves;
    const move = heavy && moves.slam ? 'slam' : moves.sweep && this.swings++ % 2 ? 'sweep' : moves.attack ? 'attack' : 'cast';
    const frames = moves[move].frames;
    const reaches = frames.some((f) => f.go > 0.5);
    const frame = reaches ? frames.findIndex((f) => f.go >= 0.9) : move === 'cast' ? releaseOf(frames.length) : 9;
    const travel = reaches ? Math.max(0, Math.abs(target.x - a.x) - ARM) : 0;
    if (travel) this.makeRoom(a, target, a.x + a.side * travel, ms);
    this.start(a, move, { contact: { frame, ms }, travel, drop: reaches ? target.ground - a.ground + 1 : 0, trail: STEEL });
    if (reaches) this.wait(ms * 0.75, () => this.puff(a.x + a.side * 20, a.ground, 6, a.side));
    else if (move === 'cast') {
      const hue = hueOf(type), t = Math.max(120, ms * 0.4);
      this.gather(a, hue, ms - t);
      this.wait(ms - t, () => this.shots.push({ from: this.spot(a, 'cast'), to: this.heart(target), at: this.now, ms: t, hue, how: 'orb', arc: 12, big: 1, land: () => {} }));
    } else {
      const t = Math.max(90, ms * 0.3);
      this.wait(ms - t, () => this.shots.push({ from: this.spot(a, 'off'), to: this.heart(target), at: this.now, ms: t, hue: [0.8, 0.7, 0.5], how: 'arrow', arc: 4, land: () => {} }));
    }
  }

  /** Whoever stands where the attacker will stop slips past it, and comes back when it leaves. */
  private makeRoom(a: Actor, target: Actor, stop: number, ms: number) {
    let edge = stop - a.side * (a.wide / 2);
    const between = [...this.actors.values()].filter((q) => q !== a && q !== target && !q.dead && (target.x - q.x) * a.side > 0 && (q.x - a.x) * a.side > 0);
    for (const q of between.sort((p, r) => (r.x - p.x) * a.side)) {
      const over = (q.x + a.side * (q.wide / 2) - edge) * a.side;
      if (over <= 0) continue;
      this.slide(q, -a.side * over, ms * 0.62, this.now + ms + 380);
      // Those behind may stand half hidden: they are a step further back.
      edge -= a.side * q.wide * 0.55;
    }
  }

  private carried({ carry }: Actor, way: 'x' | 'y'): number {
    const u = Math.min(1, (this.now - carry.at) / carry.ms);
    return carry[way] * (1 - u * u * (3 - 2 * u));
  }

  private slide(a: Actor, to: number, ms: number, until = 0) {
    a.aside = { from: this.asideOf(a), to: Math.round(to), at: this.now, ms, until };
  }

  private asideOf({ aside }: Actor): number {
    const u = Math.min(1, (this.now - aside.at) / aside.ms);
    return aside.from + (aside.to - aside.from) * u * u * (3 - 2 * u);
  }

  /** The die has settled. */
  land({ targetId, hit, crit, dead, damage = 0, type, guarded }: { targetId: string; hit: boolean; crit?: boolean; dead?: boolean; damage?: number; type?: string; guarded?: boolean }) {
    const a = this.actors.get(targetId);
    if (!a) return;
    if (!hit) {
      a.dodge = this.now;
      this.puff(a.x, a.ground, 4, -a.side as 1 | -1);
      return;
    }
    const [x, y] = this.heart(a);
    const edge = x + a.side * 8;
    const magic = type && HUES[type];
    this.sparks(edge, y, crit ? 34 : 18, magic ? hueOf(type) : SPARK, -a.side as 1 | -1, crit ? 5.4 : 4);
    if (a.bones) this.chips(edge, y, crit ? 14 : 7, -a.side as 1 | -1);
    else if (!guarded) this.drops(edge, y, crit ? 14 : 6, -a.side as 1 | -1);
    this.flare(edge, y, crit ? 120 : 84, magic ? hueOf(type) : [1, 0.82, 0.55], crit ? 1.2 : 0.8, 170);
    if (!this.calm) {
      a.flashUntil = this.now + (crit ? 110 : 70);
      this.stopped = crit ? 95 : damage >= 6 ? 45 : 0;
      this.shaking = { until: this.now + (crit ? 260 : 130), much: crit ? 3 : 1 };
    }
    if (dead) this.die(targetId);
    else if (!a.dead) this.start(a, guarded ? 'blocked' : 'hurt');
  }

  /** Bleeding, poison and the like: no blow, only the pain. */
  suffer(id: string, dead: boolean, type?: string) {
    const a = this.actors.get(id);
    if (!a || a.dead) return;
    const [x, y] = this.heart(a);
    this.drops(x, y, 5, a.side, type ? hueOf(type) : BLOOD);
    if (dead) this.die(id);
    else this.start(a, 'hurt');
  }

  die(id: string) {
    const a = this.actors.get(id);
    if (!a || a.dead) return;
    Object.assign(a, { dead: true, diedAt: this.now });
    this.start(a, 'death', { hold: true });
    if (a.bones) this.wait(260, () => this.chips(a.x, a.ground - 40, 26, -a.side as 1 | -1));
    this.wait(620, () => this.puff(a.x - a.side * 14, a.ground, 16, 0));
  }

  /** A body that was already on the floor when the page opened. */
  lie(id: string) {
    const a = this.actors.get(id);
    if (!a) return;
    Object.assign(a, { dead: true, diedAt: -1e9 });
    a.play = { move: 'death', from: -1e9, travel: 0, hold: true };
  }

  cheer(id: string) {
    const a = this.actors.get(id);
    if (a && !a.dead) this.start(a, 'victory');
  }

  /** Returns how long until it reaches its target, or null when a weapon already tells it. */
  cast(kind: SpellEffectKind, fromId: string, targetId: string | undefined, element?: SpellElement, first = true): number | null {
    const spell = FLIGHT[kind], from = this.actors.get(fromId), target = this.actors.get(targetId ?? fromId);
    if (!spell || !from || !target) return null;
    const hue = spell.hue ?? hueOf(element), { how } = spell;
    const [tx, ty] = this.heart(target);
    if (how === 'aura') {
      this.rise(target, hue);
      return 0;
    }
    if (how === 'mark') {
      this.ring(tx, ty, 46, hue, -1);
      this.flare(tx, ty, 70, hue, 0.6, 420);
      return 120;
    }
    if (how === 'cloud') {
      for (let i = 0; i < 16; i++) this.dot({ x: tx + bell(14), y: ty + bell(20), vx: bell(0.4), vy: -rand(0.05, 0.35), life: rand(20, 38), hue: [hue[0] * 0.62, hue[1] * 0.62, hue[2] * 0.62], cool: [hue[0] * 0.25, hue[1] * 0.25, hue[2] * 0.25], size: rand(4, 10) | 0, kind: 3, pull: 0 });
      return 120;
    }
    const wind = first ? 300 : 0;
    if (first) this.start(from, from.figure.book.moves.cast ? 'cast' : 'attack', { contact: { frame: from.figure.book.moves.cast ? releaseOf(from.figure.book.moves.cast.frames.length) : 8, ms: wind } });
    if (first) this.gather(from, hue, wind);
    const far = Math.abs(target.x - from.x), ms = 120 + far * 0.9;
    const burst = (big: number) => () => {
      const [x, y] = this.heart(target);
      this.sparks(x, y, 22 * big, hue, 0, 4 + big);
      this.ring(x, y, 34 * big + 14, hue, 1);
      this.flare(x, y, 120 * big, hue, 0.35 + 0.8 * big, 320);
      if (!this.calm) this.shaking = { until: this.now + 160, much: big > 1 ? 3 : 2 };
    };
    const shoot = (at: number, arc: number, big: number) =>
      this.wait(at, () => this.shots.push({ from: this.spot(from, 'cast'), to: this.heart(target), at: this.now, ms, hue, how: 'orb', arc, big, land: burst(big) }));
    if (how === 'bolt') shoot(wind, 12, 1);
    else if (how === 'burst') shoot(wind, 26, 1.7);
    else if (how === 'darts') [-16, 4, 22].forEach((arc, i) => shoot(wind + i * 70, arc, 0.7));
    else if (how === 'cone') {
      // It has to reach whoever stands furthest back.
      const reach = Math.max(...[...this.actors.values()].filter((a) => a.side !== from.side && !a.dead).map((a) => Math.abs(a.x - from.x)), 160) + 30;
      for (let i = 0; i < 12; i++)
        this.wait(wind + i * 26, () => {
          const [x, y] = this.spot(from, 'cast');
          const aim = Math.atan2(ty - y, tx - x);
          for (let k = 0; k < 12; k++) {
            const a = aim + bell(0.34), v = (rand(0.35, 1) * reach) / 11;
            this.dot({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(14, 30), hue: k % 3 ? hue : [1, 0.85, 0.45], cool: [0.45, 0.1, 0.04], size: k % 4 ? rand(2, 5) | 0 : rand(12, 22) | 0, kind: k % 4 ? 0 : 3, pull: -0.04, drag: 0.93 });
          }
          this.flare(x + from.side * (30 + (i / 12) * reach), y, 110, hue, 0.45, 90);
        });
      return wind + 330;
    } else {
      this.wait(wind, () => {
        const a = how === 'drain' ? this.heart(target) : this.spot(from, 'cast'), b = how === 'drain' ? this.heart(from) : this.heart(target);
        for (let pass = 0; pass < (how === 'drain' ? 7 : 3); pass++)
          this.wait(pass * 60, () => {
            let off = 0;
            for (let i = 0; i <= 40; i++) {
              const u = i / 40;
              if (i % 4 === 0) off = bell(how === 'drain' ? 5 : 15) * Math.sin(u * Math.PI);
              this.dot({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u + off, vx: how === 'drain' ? (b[0] - a[0]) / 60 : 0, vy: 0, life: rand(5, 11), hue: i % 3 ? hue : [1, 1, 1], cool: hue, size: 2, pull: 0 });
            }
            this.flare((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 170, hue, 0.9, 80);
          });
        burst(1)();
      });
      return wind + 60;
    }
    return wind + ms;
  }

  // ---- where things are
  private frameOf(a: Actor): { index: number; frame: Frame; go: number; travel: number; done: boolean } {
    const book = a.figure.book;
    const play = a.play;
    const walking = !play && !!book.moves.run && (!!a.walk || this.now - a.aside.at < a.aside.ms);
    const { at, frames } = book.moves[walking ? 'run' : (play?.move ?? a.idle)];
    let k: number, part = 0;
    if (walking) k = this.strideOf(a);
    // A shield goes up once and stays up, breathing.
    else if (!play && a.idle === 'guard') {
      const up = Math.floor(((this.now - a.since) / 1000) * FPS), last = frames.length - 1;
      k = up < last ? up : last - (Math.floor(this.now / 620) % 2);
    } else if (!play) k = Math.floor(((this.now + a.beat) / 1000) * (FRAMES_A_SECOND[a.idle] ?? 12)) % frames.length;
    else {
      const t = this.now - play.from, c = play.contact;
      // A swing gathers slowly and falls fast.
      // The further the target, the sooner it runs, so nobody crosses the room in a leap.
      const at = c && t < c.ms ? Math.pow(t / c.ms, 0.8 - Math.min(0.36, Math.max(0, play.travel - 200) / 330)) * c.frame : (c ? c.frame : 0) + ((t - (c?.ms ?? 0)) / 1000) * FPS;
      k = Math.floor(at);
      part = at - k;
    }
    const last = frames.length - 1;
    // The pose jumps; the ground covered doesn't.
    const frame = frames[Math.min(k, last)], next = frames[Math.min(k + 1, last)];
    return { index: at + Math.min(k, last), frame, go: frame.go + (next.go - frame.go) * part, travel: play?.travel ?? 0, done: !!play && !play.hold && k > last };
  }

  /** The frame of the run that belongs to this spot of the floor: the foot that carries the body stays where it stepped, also when going back. */
  private strideOf(a: Actor): number {
    const { frames, steps = frames.map(() => 7) } = a.figure.book.moves.run;
    const round = steps.reduce((n, s) => n + s, 0), gone = a.side * this.walked(a);
    let left = gone - Math.floor(gone / round) * round, k = 0;
    while (k < steps.length - 1 && left >= steps[k]) left -= steps[k++];
    return k;
  }

  /** How far from its place its own legs have it. */
  private walked(a: Actor): number {
    return this.asideOf(a) + (a.walk ? (a.walk.from - a.x) * (1 - Math.min(1, (this.now - a.walk.at) / a.walk.ms)) : 0);
  }

  private offset(a: Actor, go: number, travel: number): number {
    const since = this.now - a.dodge;
    const step = since < 320 ? Math.sin((since / 320) * Math.PI) * -11 : 0;
    return this.walked(a) + this.carried(a, 'x') + a.side * (step + (go < 0 ? go * 40 : go * travel));
  }

  private drop(a: Actor, go: number): number { return Math.round(this.carried(a, 'y') + (a.play?.drop ?? 0) * Math.max(0, Math.min(1, go))); }

  private mark(a: Actor, p: [number, number] | undefined): [number, number] {
    const { frame, go, travel } = this.frameOf(a);
    const [x, y] = p ?? frame.chest ?? frame.head;
    return [a.x + this.offset(a, go, travel) + x - a.figure.book.side / 2, a.ground + this.drop(a, go) + y - SOLE];
  }

  private spot(a: Actor, what: 'off' | 'cast'): [number, number] {
    const { frame } = this.frameOf(a);
    return this.mark(a, what === 'off' ? frame.off : (frame.off ?? frame.head));
  }

  private heart(a: Actor): [number, number] {
    const [x, y] = this.mark(a, undefined);
    return [x, a.dead ? a.ground - 8 : y + 6];
  }

  /** Top of the head at rest, for what the page writes over it. */
  crown(id: string): [number, number] | null {
    const a = this.actors.get(id);
    if (!a) return null;
    const spots = a.figure.spots, { at } = a.figure.book.moves.idle, s = spots[at];
    return s === 0 ? null : [a.x, a.ground + Math.min(s[5] / FINE, a.figure.book.moves.idle.frames[0].head[1] - 14) - SOLE];
  }

  // ---- small things
  private dot(d: Partial<Dot> & Pick<Dot, 'x' | 'y' | 'vx' | 'vy' | 'life' | 'hue'>) {
    if (this.dots.length < 900) this.dots.push({ age: 0, cool: d.hue, size: 1, pull: 0.2, drag: 0.95, floor: 1e9, kind: 0, grow: 0, ...d });
  }

  private sparks(x: number, y: number, n: number, hue: Rgb, way: 1 | -1 | 0, speed: number) {
    for (let i = 0; i < n; i++) {
      const a = way ? (way > 0 ? 0 : Math.PI) + bell(1.5) : rand(0, Math.PI * 2), v = speed * rand(0.25, 1);
      this.dot({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, life: rand(8, 20), hue: i % 3 ? hue : [1, 0.98, 0.9], cool: [hue[0] * 0.5, hue[1] * 0.25, hue[2] * 0.2], size: i % 5 ? 1 : 2, floor: y + rand(40, 62), pull: 0.2 });
    }
  }

  private chips(x: number, y: number, n: number, way: 1 | -1) {
    for (let i = 0; i < n; i++) this.dot({ x: x + bell(8), y: y + bell(12), vx: way * rand(-0.8, 3), vy: -rand(0.4, 3.2), life: rand(40, 80), hue: BONE, cool: [0.45, 0.42, 0.34], size: i % 3 ? 2 : 1, floor: y + rand(30, 48), pull: 0.24, drag: 0.98 });
  }

  private drops(x: number, y: number, n: number, way: 1 | -1, hue: Rgb = BLOOD) {
    for (let i = 0; i < n; i++) this.dot({ x, y: y + bell(8), vx: way * rand(0.2, 2.8), vy: -rand(0.2, 2.2), life: rand(30, 90), hue, cool: [hue[0] * 0.5, hue[1] * 0.5, hue[2] * 0.5], size: i % 4 ? 1 : 2, floor: y + rand(34, 50), pull: 0.22, drag: 0.98 });
  }

  private puff(x: number, y: number, n: number, way: 1 | -1 | 0) {
    for (let i = 0; i < n; i++) this.dot({ x: x + bell(10), y: y - rand(0, 3), vx: way * -rand(0.2, 1.1) + bell(0.8), vy: -rand(0.05, 0.4), life: rand(14, 28), hue: DUST, cool: [0.22, 0.19, 0.16], size: rand(3, 8) | 0, kind: 3, pull: -0.01, drag: 0.9 });
  }

  private ring(x: number, y: number, size: number, hue: Rgb, way: 1 | -1) {
    this.dot({ x, y, vx: 0, vy: 0, life: 14, hue, size: way > 0 ? 8 : size, kind: 2, pull: 0, grow: ((size - 8) / 14) * way });
  }

  private flare(x: number, y: number, reach: number, hue: Rgb, power: number, ms: number) { this.flares.push({ x, y, reach, hue, power, at: this.now, ms }); }

  private gather(a: Actor, hue: Rgb, ms: number) {
    for (let t = 0; t < ms; t += 32)
      this.wait(t, () => {
        const [x, y] = this.spot(a, 'cast');
        for (let i = 0; i < 4; i++) {
          const w = rand(0, Math.PI * 2), r = rand(14, 26);
          this.dot({ x: x + Math.cos(w) * r, y: y + Math.sin(w) * r, vx: (-Math.cos(w) * r) / 9, vy: (-Math.sin(w) * r) / 9, life: 9, hue, size: 1, pull: 0, drag: 1 });
        }
        this.dot({ x, y, vx: 0, vy: 0, life: 2, hue, size: 3 + Math.round((t / ms) * 8), kind: 1, pull: 0 });
        this.flare(x, y, 70 + (t / ms) * 60, hue, 0.3 + (t / ms) * 0.8, 40);
      });
  }

  private rise(a: Actor, hue: Rgb) {
    for (let t = 0; t < 480; t += 32)
      this.wait(t, () => {
        for (let i = 0; i < 4; i++) this.dot({ x: a.x + bell(22), y: a.ground - rand(0, 14), vx: 0, vy: -rand(0.8, 2.4), life: rand(18, 34), hue, cool: [hue[0] * 0.4, hue[1] * 0.4, hue[2] * 0.4], size: i % 3 ? 1 : 2, pull: 0, drag: 0.98 });
      });
    this.ring(a.x, a.ground - 38, 74, hue, 1);
    this.flare(a.x, a.ground - 40, 100, hue, 0.8, 640);
  }

  private trail(a: Actor, out: number[]) {
    const play = a.play;
    if (!play?.trail || !play.contact) return;
    const { index, go, travel } = this.frameOf(a), { at, frames } = a.figure.book.moves[play.move];
    const k = index - at;
    // Only the blow leaves a mark in the air, not the arm going back.
    if (k < play.contact.frame - 1 || k > play.contact.frame + 2) return;
    const path: [number, number, number, number][] = [];
    for (let i = Math.max(0, k - 1); i <= k; i++)
      for (const [tx, ty, bx, by] of frames[i].blade?.[a.weapon] ?? []) {
        const dx = a.x + this.offset(a, go, travel) - a.figure.book.side / 2, dy = a.ground + this.drop(a, go) - SOLE;
        path.push([tx + dx, ty + dy, bx + dx, by + dy]);
      }
    for (let i = 0; i + 1 < path.length; i++) {
      const p = path[i], q = path[i + 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 5) continue;
      const u = (i + 1) / path.length, v = (i + 2) / path.length;
      // It starts as a line and ends as wide as half the blade.
      const inner = (s: typeof p, w: number) => [s[0] + (s[2] - s[0]) * w, s[1] + (s[3] - s[1]) * w];
      const [a0, a1] = inner(p, u), [b0, b1] = inner(q, v);
      out.push(p[0], p[1], u, ...play.trail, q[0], q[1], v, ...play.trail, a0, a1, u, ...play.trail, q[0], q[1], v, ...play.trail, b0, b1, v, ...play.trail, a0, a1, u, ...play.trail);
    }
  }

  private flames(beat: number) {
    if (beat === this.lastBeat) return;
    this.lastBeat = beat;
    this.burnt = [];
    for (const [fx, fy, big] of this.plan.flames) {
      const x = Math.round(fx * FINE), y = Math.round(fy * FINE), tall = Math.round(17 * big * FINE), full = 6 * big * FINE;
      // Three tongues, the middle one the tallest, each leaning its own way.
      for (const [at, share] of [[-0.5, rand(0.4, 0.62)], [0.5, rand(0.36, 0.58)], [0, rand(0.86, 1)]]) {
        const top = tall * share, lean = bell(3) * big, base = full * (at ? 0.6 : 0.86);
        for (let r = 0; r < top; r++) {
          const u = r / top, w = base * Math.sin(Math.PI * Math.pow(0.08 + 0.92 * u, 0.55)) + bell(0.4), mid = at * full + lean * u * u + Math.sin((r / big) * 0.24 - beat * 0.9 + at * 4 + fx) * 2.6 * big * u;
          for (let d = Math.round(-w); d <= w; d++) {
            const heat = 1 - Math.abs(d) / (w + 1.2) - u * 0.5 + bell(0.1);
            this.burnt.push(x + Math.round(mid) + d, y - r, 1, 0, ...((heat > 0.52 ? [1, 0.94, 0.7] : heat > 0.24 ? [1, 0.72, 0.28] : [0.9, 0.4, 0.12]) as Rgb), 1);
          }
        }
      }
      if (Math.random() < 0.14) this.dot({ x: fx + bell(3), y: fy - 15 * big, vx: bell(0.3), vy: -rand(0.2, 0.7), life: rand(24, 50), hue: [1, 0.7, 0.3], cool: EMBER, pull: -0.012, drag: 0.99 });
    }
    if (Math.random() < 0.4) this.dot({ x: rand(0, this.plan.width), y: rand(0.2, 0.8) * this.plan.height, vx: bell(0.25), vy: bell(0.12), life: rand(50, 90), hue: [0.3, 0.27, 0.23], cool: [0.16, 0.15, 0.14], pull: 0, drag: 1 });
    this.plan.eyes.forEach(([x, y], i) => {
      if (Math.sin(this.now / 1700 + i * 2.1) < -0.2 || Math.sin(this.now / 370 + i * 5) > 0.97) return;
      for (const d of [0, 8]) this.burnt.push(Math.round(x * FINE) + d, Math.round(y * FINE), 2, 0, 0.85, 0.5, 0.14, 1);
    });
  }

  private step() {
    for (const d of this.dots) {
      d.age++;
      d.vy += d.pull;
      d.vx *= d.drag;
      d.vy *= d.drag;
      d.x += d.vx;
      d.y += d.vy;
      d.size += d.grow;
      if (d.pull > 0.1 && d.y > d.floor) [d.y, d.vy, d.vx] = [d.floor, d.vy * -0.32, d.vx * 0.55];
    }
    this.dots = this.dots.filter((d) => d.age <= d.life);
  }

  private owed = 0;
  /** Fire burns at its own pace: four times as fast, the whole wall would flash. */
  private burning = 0;

  /** Moves time on by `ms` and says what to paint. `width` and `height` are the stage in pixels, and so is the picture: this is where steps end. */
  tick(ms: number, speed: number, width: number, height: number): Picture {
    // The page's first frame can be stamped earlier than the moment it was asked for.
    ms = Math.max(0, Math.min(ms, 100));
    const held = Math.min(this.stopped, ms);
    this.stopped -= held;
    const dt = (ms - held) * speed;
    this.bright = speed > 2 ? 0.27 : 1;
    this.now += dt;
    this.burning += ms - held;
    this.dim = Math.min(1, this.dim + ms / 420);
    // Sparks live on a clock of their own, 30 beats a second.
    for (this.owed += ms * speed; this.owed >= 33; this.owed -= 33) this.step();
    const due = this.later.filter((q) => q.at <= this.now);
    this.later = this.later.filter((q) => q.at > this.now);
    for (const l of due) l.run();
    if (this.still && !this.busy) {
      const run = this.still;
      this.still = null;
      run();
    }
    this.flames(Math.floor(this.burning / 85));

    const dots: number[] = [], trails: number[] = [], lights: LightSpot[] = [];
    const flick = Math.floor(this.burning / 110);
    this.plan.lights.forEach((l, i) => lights.push({ ...l, power: l.power * this.light * (l.flame && !this.calm ? 1 + 0.09 * Math.sin(flick * 1.9 + i * 2) + 0.06 * Math.sin(flick * 4.7 + i) : 1), halo: l.flame ? 44 : 0 }));

    for (const s of this.shots) {
      const u = Math.min(1, (this.now - s.at) / s.ms), at = (v: number): [number, number] => [s.from[0] + (s.to[0] - s.from[0]) * v, s.from[1] + (s.to[1] - s.from[1]) * v - Math.sin(v * Math.PI) * s.arc];
      const [x, y] = at(u);
      if (s.how === 'orb') {
        dots.push(x, y, (s.big ?? 1) < 1 ? 8 : 11, 1, ...s.hue, 1);
        for (let i = 0; i < 3; i++) this.dot({ x: x + bell(3), y: y + bell(3), vx: bell(0.7), vy: bell(0.7), life: rand(6, 14), hue: s.hue, cool: [s.hue[0] * 0.4, s.hue[1] * 0.4, s.hue[2] * 0.4], size: i ? 1 : 2, pull: 0 });
        lights.push({ x, y, z: 50, reach: 60 + 60 * (s.big ?? 1), color: s.hue, power: (0.15 + 0.6 * (s.big ?? 1)) * this.bright, halo: 20 });
      } else {
        const [px, py] = at(Math.max(0, u - 0.02)), long = Math.hypot(x - px, y - py) || 1, ux = (x - px) / long, uy = (y - py) / long;
        for (let i = 0; i < 15; i += 1 / FINE) dots.push(x - ux * i, y - uy * i, 1, 0, ...(i < 3 ? STEEL : i > 11 ? ([0.75, 0.7, 0.62] as Rgb) : ([0.5, 0.36, 0.2] as Rgb)), 1);
      }
      if (u >= 1) s.land();
    }
    this.shots = this.shots.filter((s) => this.now - s.at < s.ms);

    for (const f of this.flares) lights.push({ x: f.x, y: f.y, z: 54, reach: f.reach, color: f.hue, power: f.power * this.bright * Math.max(0, 1 - (this.now - f.at) / f.ms) });
    this.flares = this.flares.filter((f) => this.now - f.at < f.ms);

    const figures: Drawn[] = [];
    // The fallen first, then whoever stands further back. Whoever is striking goes on top.
    const order = [...this.actors.values()].sort((a, b) => Number(b.dead) - Number(a.dead) || Number(!!a.play?.contact) - Number(!!b.play?.contact) || a.ground - b.ground);
    for (const a of order) {
      if (a.walk && this.now - a.walk.at >= a.walk.ms) a.walk = null;
      if (this.frameOf(a).done) a.play = null;
      if (a.aside.to && this.now > a.aside.until && !a.dead) this.slide(a, 0, 260);
      const { index, go, travel } = this.frameOf(a), spot = a.figure.spots[index];
      const wanted = a.dead ? 0 : a.id === this.heeded.aimed ? 1 : a.id === this.heeded.next || a.play?.contact ? 0.75 : 0;
      a.glow += Math.sign(wanted - a.glow) * Math.min(Math.abs(wanted - a.glow), dt / 200);
      if (spot === 0) continue;
      const side = a.figure.book.side, ground = a.ground + this.drop(a, go), x = a.x + this.offset(a, go, travel) - side / 2, y = ground - SOLE, [cx, cy] = [Math.round(x * FINE), Math.round(y * FINE)], [mid, wide] = a.figure.feet[index];
      const cold = a.dead ? Math.min(1, Math.max(0, this.now - a.diedAt - 900) / 1800) : 0;
      figures.push({
        sheet: a.sheet, from: [spot[0], spot[1], spot[2], spot[3]], x: cx + spot[4], y: cy + spot[5], flip: false, black: a.black,
        gain: a.gain * (1 - cold * 0.45) * (1 + a.glow * 0.25), flash: this.now < a.flashUntil ? 0.3 * this.bright : 0,
        shadow: { x: cx + mid * FINE, y: (ground - 1) * FINE, w: (wide + 12) * FINE, h: 7 * FINE, much: 1 },
      });
      if (a.glow) lights.push({ x: x + mid, y: ground - 64, z: 64, reach: 46, color: WARM, power: 0.3 * a.glow });
      if (!a.dead) this.trail(a, trails);
    }
    for (const d of this.dots) {
      const u = d.age / d.life, mix = (i: 0 | 1 | 2) => d.hue[i] + (d.cool[i] - d.hue[i]) * u;
      dots.push(d.x, d.y, Math.max(1, Math.round(d.size * (d.kind === 0 && u > 0.6 ? 0.5 : 1))), d.kind, mix(0), mix(1), mix(2), d.kind === 1 ? 1 : 1 - u * u);
    }
    // A shake moves every edge of the picture at once, so with blows coming that fast it stays at one pixel.
    const quake = this.now < this.shaking.until ? Math.min(this.shaking.much, speed > 2 ? 1 : 3) * (speed > 2 ? 1 : FINE) : 0, jolt = () => (quake ? Math.round(rand(-quake, quake)) : 0);
    for (let i = 0; i < dots.length; i += 8) [dots[i], dots[i + 1], dots[i + 2]] = [dots[i] * FINE, dots[i + 1] * FINE, grain(dots[i + 2])];
    for (let i = 0; i < trails.length; i += 6) [trails[i], trails[i + 1]] = [trails[i] * FINE, trails[i + 1] * FINE];
    return {
      corner: [Math.round((this.plan.width * FINE - width) / 2) + jolt(), Math.round(this.plan.height * FINE) - height + (quake > 1 ? jolt() : 0)], air: [AIR[0] * this.light, AIR[1] * this.light, AIR[2] * this.light], dim: this.dim,
      lights: lights.map((l) => ({ ...l, x: l.x * FINE, y: l.y * FINE, z: l.z * FINE, reach: l.reach * FINE, halo: (l.halo ?? 0) * FINE })), figures, dots, behind: this.burnt, trails,
    };
  }
}
