import { describe, expect, it } from 'vitest';
import { Director } from './director';
import type { Figure, Frame } from './figures';
import type { Picture, SheetOnCard } from './painter';
import { roomPlan } from './rooms';
import { FINE, placeCast } from './places';

const still = (n: number, go: (k: number) => number = () => 0): Frame[] => Array.from({ length: n }, (_, k) => ({ go: go(k), head: [104, 80], chest: [104, 100], hand: [120, 110], off: [90, 110] }));
/** The fighter's own charge. */
const CHARGE = [0, -0.025, -0.08, -0.135, -0.16, -0.18, -0.2, 0.35, 0.85, 1, 1.013, 1.027, 1.04, 0.9, 0.64, 0.5, 0.37, 0.13, 0];
const MOVES = { idle: still(14), attack: still(CHARGE.length, (k) => CHARGE[k]), hurt: still(9), blocked: still(9), guard: still(6), death: still(20), victory: still(20), run: still(8) };
/** How far the body goes over its foot in each frame of that run. */
const STEPS = [6, 7, 8, 9, 6, 7, 8, 9];
const body = (): Figure => {
  let at = 0;
  const moves = Object.fromEntries(Object.entries(MOVES).map(([m, frames]) => { const it = { at, frames, ...(m === 'run' ? { steps: STEPS } : {}) }; at += frames.length; return [m, it]; }));
  const spots = Array.from({ length: at }, (_, k) => [k, 0, 40, 80, 84, 79] as [number, number, number, number, number, number]);
  return { book: { side: 208, moves, pieces: {} }, spots, feet: spots.map(() => [104, 12]), color: null as never, way: null as never };
};

function stage() {
  const director = new Director(roomPlan('ch1-combat')!);
  const add = (id: string, x: number, side: 1 | -1, wide = 40) => director.add({ id, figure: body(), sheet: { color: id } as unknown as SheetOnCard, weapon: 'x', x, ground: 184, side, wide, gain: 1, bones: false });
  add('hero', 250, 1);
  add('foe', 450, -1);
  const run = (ms: number) => { let last = director.tick(0, 1, 500, 200); for (let t = 0; t < ms; t += 16) last = director.tick(16, 1, 500, 200); return last; };
  /** Left edge of each body in steps, the nearest last. */
  const xs = (p: ReturnType<typeof run>) => p.figures.map((f) => Math.round(f.x / FINE)).sort((a, b) => a - b);
  return { director, add, run, xs };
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

  it('has whoever fights with spells cast from its place, and the bolt arrives when the die stops', () => {
    const { director, run } = stage(), foe = director.actors.get('foe')!, moves = foe.figure.book.moves;
    foe.figure.book.moves = { idle: moves.idle, cast: { at: 0, frames: still(20) } };
    const home = run(16).figures.map((f) => f.x);
    director.swing('foe', 'hero', 460, false, 'fire');
    expect(foe.play).toMatchObject({ move: 'cast', travel: 0, contact: { frame: 13, ms: 460 } });
    let done = false;
    director.whenStill(() => { done = true; });
    run(400);
    expect(done).toBe(false);
    run(700);
    expect(done).toBe(true);
    expect(run(16).figures.map((f) => f.x)).toEqual(home);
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

  it('takes a new shape in the middle of a guard or a move it does not have', () => {
    const { director, run } = stage(), hero = director.actors.get('hero')!, bear = body(), { idle, attack, run: walk } = bear.book.moves;
    bear.book.moves = { idle, attack, run: walk };
    director.setIdle('hero', 'guard');
    director.cheer('hero');
    run(100);
    director.dress('hero', { figure: bear, sheet: hero.sheet, weapon: 'figure', gain: 1, black: false });
    expect(run(300).figures).toHaveLength(2);
    expect(hero.idle).toBe('idle');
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

  /** Where somebody's body starts right now. */
  const leftOf = (d: Director, p: Picture, id: string) => p.figures.find((f) => f.sheet === d.actors.get(id)!.sheet)!.x / FINE;

  it('makes room for the blow: nobody stands inside the attacker, and everyone goes home after', () => {
    const { director, add, run } = stage();
    add('near', 405, -1);
    add('nearer', 370, -1);
    const home = ['near', 'nearer'].map((id) => leftOf(director, run(16), id));
    director.swing('hero', 'foe', 460);
    const then = run(470), hero = leftOf(director, then, 'hero');
    for (const id of ['near', 'nearer']) expect(leftOf(director, then, id) + 40).toBeLessThanOrEqual(hero + 4);
    run(1600);
    expect(['near', 'nearer'].map((id) => leftOf(director, run(16), id))).toEqual(home);
  });

  it('whoever is not in the way stays put, and so do the fallen', () => {
    const { director, add, run } = stage();
    add('behind', 520, -1);
    add('body', 405, -1);
    director.lie('body');
    const at = ['behind', 'body'].map((id) => leftOf(director, run(16), id));
    director.swing('hero', 'foe', 460);
    expect(['behind', 'body'].map((id) => leftOf(director, run(470), id))).toEqual(at);
  });

  it.each([['forward', -150], ['backward', 150]])('keeps the foot on the same spot of the floor while it walks %s', (_, from) => {
    const { director, run } = stage(), hero = director.actors.get('hero')!, legs = hero.figure.book.moves.run.at;
    director.moveTo('hero', hero.x, hero.ground, hero.x + from);
    /** Where the body was when this frame of the run began, and the furthest it got from there. */
    let frame = -1, since = 0, slip = 0, steps = 0;
    for (let t = 0; t < 700; t += 16) {
      const body = run(16).figures.find((f) => f.sheet === hero.sheet)!, k = body.from[0] - legs;
      if (k < 0 || k >= STEPS.length) continue;
      if (k !== frame) {
        if (frame >= 0) expect((k - frame + STEPS.length) % STEPS.length).toBe(from < 0 ? 1 : STEPS.length - 1);
        [frame, since] = [k, body.x / FINE];
        steps++;
      }
      slip = Math.max(slip, Math.abs(body.x / FINE - since));
    }
    expect(steps).toBeGreaterThan(15);
    expect(slip).toBeLessThanOrEqual(9);
  });

  it('charges across the room without leaps', () => {
    const { director, run } = stage();
    let before = leftOf(director, run(16), 'hero'), leap = 0;
    director.swing('hero', 'foe', 460);
    for (let t = 0; t < 1600; t += 16) {
      const x = leftOf(director, run(16), 'hero');
      leap = Math.max(leap, Math.abs(x - before));
      before = x;
    }
    expect(leap).toBeLessThan(24);
  });

  it.each([
    ['is hit', (d: Director) => d.land({ targetId: 'hero', hit: true, damage: 3 })],
    ['strikes again', (d: Director) => d.swing('hero', 'foe', 460)],
    ['casts', (d: Director) => void d.cast('spell-bolt', 'hero', 'foe', 'fire')],
  ])('walks home without a leap when it %s far from home', (_, interrupt) => {
    const { director, run } = stage();
    const home = leftOf(director, run(16), 'hero');
    director.swing('hero', 'foe', 460);
    let before = leftOf(director, run(560), 'hero'), leap = 0;
    expect(before - home).toBeGreaterThan(100);
    interrupt(director);
    for (let t = 0; t < 2400; t += 16) {
      const x = leftOf(director, run(16), 'hero');
      leap = Math.max(leap, Math.abs(x - before));
      before = x;
    }
    expect(leap).toBeLessThan(24);
    expect(before).toBe(home);
  });

  it('lands a quick second blow in the same place as the first', () => {
    const { director, add, run } = stage();
    add('far', 575, -1);
    const at = (ms: number) => { director.swing('hero', 'far', ms); return leftOf(director, run(ms + 4), 'hero'); };
    const first = at(460);
    run(100);
    expect(Math.abs(at(260) - first)).toBeLessThan(6);
  });

  it('falls where the blow finds it, not back at home', () => {
    const { director, run } = stage();
    director.swing('hero', 'foe', 460);
    const away = leftOf(director, run(520), 'hero');
    director.land({ targetId: 'hero', hit: true, dead: true, damage: 30 });
    expect(Math.abs(leftOf(director, run(3000), 'hero') - away)).toBeLessThan(12);
  });

  it('gives more light to whoever is pointed at or about to strike, and takes it back', () => {
    const { director, run } = stage();
    const gain = (p: Picture) => p.figures.find((f) => f.sheet === director.actors.get('foe')!.sheet)!.gain;
    const dark = run(16);
    director.heed('foe', null);
    const first = gain(run(16)), lit = run(400);
    expect(first).toBeLessThan(1.15);
    expect(gain(lit)).toBeGreaterThan(1.2);
    expect(lit.lights.length).toBe(dark.lights.length + 1);
    director.heed(null, 'foe');
    expect(gain(run(400))).toBeGreaterThan(1.1);
    director.heed(null, null);
    const after = run(400);
    expect(gain(after)).toBe(1);
    expect(after.lights.length).toBe(dark.lights.length);
  });

  describe('the end of the fight', () => {
    const end = (act: (d: Director) => void) => {
      const { director, run } = stage(), seen: string[] = [];
      act(director);
      director.whenStill(() => seen.push('end'));
      let ms = 0;
      while (!seen.length && ms < 9000) { run(16); ms += 16; }
      return ms;
    };

    it('comes at once when nothing is moving', () => expect(end(() => {})).toBeLessThan(100));

    it('waits for the fire to arrive and for everybody to fall', () => {
      const ms = end((d) => { const at = d.cast('burning-hands', 'hero', 'foe', 'fire')!; d.wait(at, () => d.land({ targetId: 'foe', hit: true, dead: true, damage: 20 })); });
      expect(ms).toBeGreaterThan(630 + 1100);
      expect(ms).toBeLessThan(630 + 1700);
    });

    it('waits for the last of several blows', () => {
      const ms = end((d) => { d.land({ targetId: 'foe', hit: true, damage: 4 }); d.wait(420, () => d.land({ targetId: 'foe', hit: true, dead: true, damage: 4 })); });
      expect(ms).toBeGreaterThan(420 + 1100);
    });
  });

  it('never runs backwards, whatever the clock of the page says', () => {
    const { director } = stage();
    director.tick(90, 1, 500, 200);
    const before = director.tick(90, 1, 500, 200).dim;
    expect(director.tick(-90, 1, 500, 200).dim).toBeGreaterThanOrEqual(before);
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

  it.each([300, 394, 484, 590, 705])('keeps up to eight enemies inside a stage %s steps wide, away from the hero', (seen) => {
    for (let n = 1; n <= 8; n++)
      for (const shoots of [false, true]) {
        const { hero, foes } = placeCast(pack(n), 767, seen, 0, shoots), edge = seen / 2;
        expect(hero.x - hero.wide / 2).toBeGreaterThan(767 / 2 - edge);
        for (const f of foes.values()) {
          expect(f.x + f.wide / 2).toBeLessThanOrEqual(767 / 2 + edge);
          expect(f.x - f.wide / 2).toBeGreaterThan(hero.x + hero.wide / 2);
        }
      }
  });

  it.each([[394, 89], [420, 95], [315, 89]])('keeps two of the widest apart, and one on the screen, in a window of %i steps', (seen, menu) => {
    const two = [...placeCast(['a', 'b'].map((id) => ({ id, name: 'stormscale-drake', dead: false })), 767, seen, menu).foes.values()];
    expect(two[1].x - two[0].x).toBeGreaterThanOrEqual(seen < 390 ? 36 : two[0].wide * 0.45);
    const edge = 767 / 2 + seen / 2, [one] = placeCast([{ id: 'a', name: 'nizidramaniiyt', dead: false }], 767, seen, menu).foes.values();
    expect(one.x + one.wide * 0.35).toBeLessThan(edge);
  });

  it('whoever shoots stands further away, when there is room', () => {
    const gap = (shoots: boolean) => { const { hero, foes } = placeCast(pack(3), 767, 590, 100, shoots); return Math.min(...[...foes.values()].map((f) => f.x - f.wide / 2)) - hero.x; };
    expect(gap(false)).toBeGreaterThan(140);
    expect(gap(true)).toBeGreaterThan(gap(false) + 30);
  });

  it.each([4, 5, 6, 8])('puts %s enemies in two rows, and nobody right behind or beside another', (n) => {
    const all = [...placeCast(pack(n), 767, 590, 100).foes.values()], [front, back] = [all.filter((f) => !f.behind), all.filter((f) => f.behind)];
    expect(back).toHaveLength(Math.floor(n / 2));
    expect(Math.min(...front.map((f) => f.ground))).toBeGreaterThan(Math.max(...back.map((f) => f.ground)) + 20);
    const xs = all.map((f) => f.x).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(15);
  });

  it('nobody moves over because somebody died', () => {
    expect([...placeCast(pack(3, 1), 767, 500).foes]).toEqual([...placeCast(pack(3), 767, 500).foes]);
  });
});
