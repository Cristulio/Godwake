import { describe, expect, it } from 'vitest';
import { Director } from './director';
import type { Figure, Frame } from './figures';
import type { SheetOnCard } from './painter';
import { roomPlan } from './rooms';
import { placeCast } from './places';

const still = (n: number, go: (k: number) => number = () => 0): Frame[] => Array.from({ length: n }, (_, k) => ({ go: go(k), head: [104, 80], chest: [104, 100], hand: [120, 110], off: [90, 110] }));
const MOVES = { idle: still(14), attack: still(18, (k) => (k < 6 ? -0.2 : k < 9 ? 0.5 : k < 13 ? 1 : 0)), hurt: still(9), blocked: still(9), guard: still(6), death: still(20), victory: still(20) };
const body = (): Figure => {
  let at = 0;
  const moves = Object.fromEntries(Object.entries(MOVES).map(([m, frames]) => { const it = { at, frames }; at += frames.length; return [m, it]; }));
  const spots = Array.from({ length: at }, (_, k) => [k, 0, 40, 80, 84, 79] as [number, number, number, number, number, number]);
  return { book: { side: 208, moves, pieces: {} }, spots, feet: spots.map(() => [104, 12]), color: null as never, way: null as never };
};

function stage() {
  const director = new Director(roomPlan('ch1-combat')!);
  const add = (id: string, x: number, side: 1 | -1) => director.add({ id, figure: body(), sheet: {} as SheetOnCard, weapon: 'x', x, ground: 184, side, gain: 1, bones: false });
  add('hero', 250, 1);
  add('foe', 450, -1);
  const run = (ms: number) => { let last = director.tick(0, 1, 500, 200); for (let t = 0; t < ms; t += 16) last = director.tick(16, 1, 500, 200); return last; };
  /** Left edge of each body, the nearest last. */
  const xs = (p: ReturnType<typeof run>) => p.figures.map((f) => Math.round(f.x)).sort((a, b) => a - b);
  return { director, run, xs };
}

describe('the director', () => {
  it('has the attacker in front of the target when the die stops, and home again after', () => {
    const { director, run, xs } = stage();
    const home = xs(run(16));
    director.swing('hero', 'foe', 460);
    expect(xs(run(470))[0] - home[0]).toBeGreaterThan(120);
    run(900);
    expect(xs(run(16))).toEqual(home);
  });

  it('leaves the fallen on the floor, behind the living, and never raises them', () => {
    const { director, run } = stage();
    director.land({ targetId: 'foe', hit: true, dead: true, damage: 9 });
    run(4000);
    const after = run(16);
    expect(after.figures).toHaveLength(2);
    expect(after.figures[0].from[0]).toBe(MOVES.idle.length + MOVES.attack.length + 9 + 9 + 6 + 19);
    director.land({ targetId: 'foe', hit: true, damage: 1 });
    expect(run(16).figures[0].from[0]).toBeGreaterThanOrEqual(50);
    director.swing('foe', 'hero', 100);
    expect(director.actors.get('foe')!.play!.move).toBe('death');
  });

  it('raises the shield once and keeps it up', () => {
    const { director, run } = stage();
    director.setIdle('hero', 'guard');
    const at = Object.values(director.actors.get('hero')!.figure.book.moves).find((m) => m.frames === MOVES.guard)!.at;
    const seen: number[] = [];
    for (let i = 0; i < 200; i++) seen.push(run(16).figures.map((f) => f.from[0]).find((x) => x >= at && x < at + MOVES.guard.length)! - at);
    expect(seen[0]).toBeLessThan(2);
    expect(Math.min(...seen.slice(60))).toBe(MOVES.guard.length - 2);
  });

  it('a spell takes time to arrive, and a weapon says so itself', () => {
    const { director } = stage();
    expect(director.cast('spell-bolt', 'hero', 'foe', 'fire')).toBeGreaterThan(300);
    expect(director.cast('second-wind', 'hero', undefined)).toBe(0);
    expect(director.cast('slash', 'hero', 'foe')).toBeNull();
  });

  it('a heavy blow stops everyone for a moment, but not forever', () => {
    const { director, run } = stage();
    director.land({ targetId: 'foe', hit: true, crit: true, damage: 20 });
    run(2000);
    expect(director.actors.get('foe')!.play).toBeNull();
  });
});

describe('where everyone stands', () => {
  const pack = (n: number, dead = -1) => Array.from({ length: n }, (_, i) => ({ id: `${i}`, name: 'goblin', dead: i === dead }));

  it.each([426, 480, 528, 688])('keeps up to five enemies inside a stage %s pixels wide', (seen) => {
    for (let n = 1; n <= 5; n++) {
      const { hero, foes } = placeCast(pack(n), 720, seen), edge = Math.min(seen, 720) / 2;
      expect(hero.x - hero.wide / 2).toBeGreaterThan(360 - edge);
      for (const f of foes.values()) {
        expect(f.x + f.wide / 2).toBeLessThanOrEqual(360 + edge);
        expect(f.x - f.wide / 2).toBeGreaterThan(hero.x + hero.wide / 2);
      }
    }
  });

  it('nobody moves over because somebody died', () => {
    expect([...placeCast(pack(3, 1), 720, 500).foes]).toEqual([...placeCast(pack(3), 720, 500).foes]);
  });
});
