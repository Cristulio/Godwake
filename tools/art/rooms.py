"""python tools/art/rooms.py [ids]: rooms the game lights by itself.

Same painter as the scenes, wide enough for any window and with no light baked in. Each room is two pictures:
`<id>.what.webp` holds material, tone and how closed in each pixel is, `<id>.way.webp` holds where its surface
looks and how far it stands from the wall. rooms.json has the ramps of the materials, the lights, the flames and the eyes.
"""
import json, pathlib, sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/art')
import props, scene as painter
from sculpt import BAYER, PAD, Mat
from scenes_a import WALL, FLOOR, puddle, straw
from props import *

WIDE, TALL, MID = 720, 210, 360
OUT = pathlib.Path('src/assets/rooms')
STEPS = 8
ROOMS = {}


def room(i):
    def keep(fn): ROOMS[i] = fn; return fn
    return keep


class Room(painter.Scene):
    """Flames and glows are drawn by the game, so here they only leave their place."""
    def __init__(s, seed, **k):
        painter.W, painter.H = WIDE, TALL
        super().__init__(seed, **k); s.flames, s.eyes = [], []

    def glow(s, *a, **k): return s

    def dungeon(s):
        s.wall(WALL, blocks(30, 15, s.seed), x1=WIDE + PAD); s.floor(FLOOR, tiles(26, 22, s.seed, .06, .3)); return s


def flame(s, x, y, big=True, pal=None): s.flames.append((round(x), round(y), int(big)))


props.flame = flame


@room('ch1-combat')
def _():
    s = Room(11, amb=.19).dungeon()
    for x in (MID - 336, MID - 182, MID, MID + 186, MID + 330): column(s, x, 6, 153, 11, WALL)
    for x, w in ((MID - 260, 84), (MID - 88, 84), (MID + 92, 84), (MID + 258, 84)): cell(s, x, 153, w, 108, WALL)
    s.eyes += [(MID + 70, 113), (MID + 106, 127), (MID - 270, 120)]
    torch(s, MID - 146, 58, r=125, p=1.15); torch(s, MID, 60, r=110, p=.95); torch(s, MID - 310, 60, r=90, p=.7); s.light(MID + 196, 50, 44, 105, '#5a9aa8', .5); s.light(MID + 330, 60, 40, 90, '#5a9aa8', .35)
    chain(s, MID + 138, 0, 60); s.up(); s.ball(MID + 138, 63, 4, 4, 'iron', 3); chain(s, MID + 44, 0, 36); chain(s, MID - 220, 0, 44); chain(s, MID + 300, 0, 50)
    straw(s, MID - 118, MID - 56, 156, 70); straw(s, MID + 56, MID + 124, 157, 50); straw(s, MID - 300, MID - 230, 157, 50); straw(s, MID + 226, MID + 290, 156, 40)
    bones(s, MID + 150, 158, 7, 40); bones(s, MID - 206, 160, 5, 26); barrel(s, MID - 188, 164, 24, 10); barrel(s, MID - 168, 168, 20, 9); crate(s, MID + 316, 166, 26, 20); puddle(s, MID + 14, 198, 44, 6); puddle(s, MID - 250, 192, 34, 5)
    vines(s, MID - 16, MID + 20, 10, 5, 20); vines(s, MID - 350, MID - 310, 6, 6, 26); return s


@room('ch1-boss')
def _():
    s = Room(13, amb=.19).dungeon(); arch(s, MID, 153, 120, 134, WALL, 10); s.area(arch_mask(s, MID, 153, 116, 132), WALL, blocks(22, 11, 3)); s.lay += 10
    for d in (-1, 1):
        for x in (110, 214, 322): column(s, MID + d * x, 0, 153, 14, WALL)
        for x in (152, 268): banner(s, MID + d * x, 24, 32, 78, 'red', 'fist')
        torch(s, MID + d * 214, 66, r=85, p=.6)
    stairs(s, MID, 160, 92, 4, 5, WALL); throne(s, MID, 142, 92, 54, 'iron', 'fur', 5); skull(s, MID, 56, 7, 'oldbone', 30); [skull(s, MID + d * 30, 100, 5, 'oldbone', 34) for d in (-1, 1)]
    s.eyes += [(MID - 3, 54)]
    brazier(s, MID - 80, 166, 34, r=125, p=1.1); brazier(s, MID + 80, 166, 34, r=115, p=.95); chain(s, MID - 46, 0, 40); chain(s, MID + 46, 0, 30)
    bones(s, MID - 146, 162, 10, 60); rack(s, MID + 178, 152, 44); rack(s, MID - 292, 152, 44); crate(s, MID - 190, 164, 26, 20); crate(s, MID + 300, 165, 26, 20); return s


def lift(a, dy, dx, fill):
    H, W = a.shape; o = np.full_like(a, fill); o[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = a[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]; return o


def bake(i):
    s = ROOMS[i](); z = s.z; HH, WW = z.shape; by = np.tile(BAYER, (HH // 4 + 1, WW // 4 + 1))[:HH, :WW] + .47
    closed = np.ones((HH, WW))
    for k, amt in ((1, .16), (2, .13), (3, .10), (5, .07), (7, .05)): closed *= 1 - amt * 1.6 * (lift(z, k, k, -1e9) > z + 2.4 + k * .5)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): closed = np.where(lift(z, dy, dx, -1e9) > z + 5, closed * .62, closed)
    tone = s.bias + .05 * (lift(z, 1, 0, 1e9) < z - 2.4); m, n = s.m.copy(), s.n.copy()
    # Loose straw, vines and wet stone become materials of their own, so the light falls on them too.
    for x, y, c, a, top in s.stamps:
        xi, yi = int(math.floor(x)) + PAD, int(math.floor(y)) + PAD
        if 0 <= xi < WW and 0 <= yi < HH and z[yi, xi] <= top and a > by[yi, xi]:
            key = '#%02x%02x%02x' % tuple(int(v) for v in c)
            if key not in (keys := s.__dict__.setdefault('_loose', {})): keys[key] = Mat(key)
            m[yi, xi] = s._mid(keys[key]); tone[yi, xi] = 0; n[yi, xi] = (0, -.5, .86)
    cut = lambda a: a[PAD:PAD + TALL, PAD:PAD + WIDE]; byte = lambda a: np.clip(np.round(a), 0, 255).astype('uint8')
    used = np.unique(cut(m)); place = {int(v): k for k, v in enumerate(used)}; index = np.vectorize(lambda v: place[int(v)])(cut(m))
    OUT.mkdir(parents=True, exist_ok=True)
    what = np.dstack([byte(index), byte(128 + cut(tone) * 160), byte(cut(closed) * 255)]); way = np.dstack([byte(127.5 + cut(n)[..., 0] * 127.5), byte(127.5 + cut(n)[..., 1] * 127.5), byte(cut(s.wz) * 2)])
    for name, a in (('what', what), ('way', way)): Image.fromarray(a, 'RGB').save(OUT / f'{i}.{name}.webp', lossless=True, quality=100, method=6)
    ramps = []
    for v in used:
        r = s.mats[int(v)].ramp; ramps.append([[round(float(np.interp(k / (STEPS - 1), np.linspace(0, 1, len(r)), r[:, c]))) for c in range(3)] for k in range(STEPS)] if len(r) != STEPS else [[round(float(c)) for c in q] for q in r])
    return {'width': WIDE, 'height': TALL, 'floor': s.hz, 'ramps': ramps, 'shine': [round(s.mats[int(v)].spec, 2) for v in used],
            'lights': [{'x': round(x), 'y': round(y), 'z': lz, 'reach': r, 'color': [round(float(v), 3) for v in c], 'power': p, 'flame': any(abs(x - f[0]) < 14 and abs(y - f[1]) < 26 for f in s.flames)} for x, y, lz, r, c, p in s.lights],
            'flames': s.flames, 'eyes': s.eyes}, (index, tone, closed, n, s)


if __name__ == '__main__':
    path = OUT / 'rooms.json'; book = json.loads(path.read_text()) if path.exists() else {}
    for i in (sys.argv[1:] or ROOMS): book[i], _ = bake(i); print(i, len(book[i]['ramps']), 'materials', sum(p.stat().st_size for p in OUT.glob(f'{i}.*')) // 1024, 'KB', book[i]['flames'])
    path.write_text(json.dumps(book, separators=(',', ':')) + '\n')
