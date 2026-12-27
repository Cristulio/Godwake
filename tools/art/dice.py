"""python tools/art/dice.py: the d20, five tumbling frames and one at rest, in three moods."""
import sys, math, pathlib
sys.path.insert(0, 'tools/art')
import numpy as np
from PIL import Image
from sculpt import KEY, OUTLINE, BAYER, ramp

S = 44
G = (1 + 5 ** .5) / 2
V = np.array([(-1, G, 0), (1, G, 0), (-1, -G, 0), (1, -G, 0), (0, -1, G), (0, 1, G), (0, -1, -G), (0, 1, -G), (G, 0, -1), (G, 0, 1), (-G, 0, -1), (-G, 0, 1)]) / math.hypot(1, G)
F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
MOODS = {'plain': '#a32c2c', 'glow': '#e09a34', 'dim': '#5c5866'}


def rot(ax, ay, az):
    cx, sx, cy, sy, cz, sz = (f(a) for a in (ax, ay, az) for f in (math.cos, math.sin))
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])


def at_rest():
    """One face looks straight at the player, point up."""
    n = V[list(F[0])].mean(0); n /= np.linalg.norm(n)
    up = V[F[0][0]] - n * (V[F[0][0]] @ n); up /= np.linalg.norm(up)
    m = np.array([np.cross(-up, n), -up, n])
    return m * np.array([[1], [1], [1]])


def draw(m, colours):
    p = V @ m.T; im = np.zeros((S, S, 4), np.uint8); r = S / 2 - 2.2
    yy, xx = np.mgrid[0:S, 0:S] + .5; owner = np.full((S, S), -1); edge = np.zeros((S, S))
    for k, f in enumerate(F):
        a, b, c = p[list(f)]; n = np.cross(b - a, c - a); n /= np.linalg.norm(n); n = n if n @ (a + b + c) > 0 else -n
        if n[2] <= 0.02: continue
        q = [(S / 2 + v[0] * r, S / 2 + v[1] * r) for v in (a, b, c)]; d = []
        for i in range(3):
            (x0, y0), (x1, y1), (x2, y2) = q[i], q[(i + 1) % 3], q[(i + 2) % 3]
            s = (x1 - x0) * (yy - y0) - (y1 - y0) * (xx - x0); s *= np.sign((x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)) or 1
            d.append(s / (math.hypot(x1 - x0, y1 - y0) or 1))
        d = np.min(d, 0); inside = d >= 0
        light = np.clip(.3 + .6 * (n @ KEY), 0, 1); lift = np.where(d < 1.1, .13, 0) - (yy - S / 2) / S * .16
        lvl = np.clip((light + lift) * (len(colours) - 1) + np.tile(BAYER, (S // 4 + 1, S // 4 + 1))[:S, :S] * .55, 0, len(colours) - 1).round().astype(int)
        im[inside, :3] = np.array(colours)[lvl[inside]]; im[inside, 3] = 255; owner[inside] = k
    a = im[..., 3] > 0; near = np.zeros_like(a)
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): near |= np.roll(a, (dy, dx), (0, 1))
    im[near & ~a] = (*OUTLINE, 255)
    return Image.fromarray(im)


frames = [rot(.5 + i * 1.25, .3 + i * .9, i * .7) for i in range(5)] + [at_rest()]
sheet = Image.new('RGBA', (S * len(frames), S * len(MOODS)))
for y, base in enumerate(MOODS.values()):
    for x, m in enumerate(frames): sheet.paste(draw(m, ramp(base)), (x * S, y * S))
out = pathlib.Path('src/assets/ui/d20.png'); sheet.save(out, optimize=True); print(out, sheet.size)
sheet.resize((sheet.width * 4, sheet.height * 4), 0).save(sys.argv[1]) if len(sys.argv) > 1 else None
