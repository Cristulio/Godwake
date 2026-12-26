"""Things that stand, hang or grow in a scene. x is the middle, y the foot, unless said otherwise."""
import math, random
import numpy as np
from sculpt import Mat, M
from scene import Scene, W, H, VOIDM, hsh, fbm, vn, blocks, cobble, planks, tiles, rock, marble, earth, ribbed

INK = '#0b0709'
S = dict(
    stone=Mat('#6f6763', dither=.5), warm=Mat('#7a6652', dither=.5), cold=Mat('#5f6b78', dither=.5), dark=Mat('#3e3a44', dither=.5), ash=Mat('#6a5f5c', dither=.6),
    marble=Mat('#a59c90', dither=.4), jade=Mat('#5f8a78', dither=.4), obsid=Mat('#38303e', spec=.5, dither=.4), hell=Mat('#5a3230', dither=.6), sand=Mat('#8a7048', dither=.5),
    cave=Mat('#4a4658', dither=.6), wet=Mat('#3a5a5c', spec=.35, dither=.5), pale=Mat('#b8a890', dither=.5), soil=Mat('#4e3a2a', dither=.7), leaf=Mat('#4f6e34', dither=.8), autumn=Mat('#8a5a2a', dither=.8), bark=Mat('#5a4232', dither=.7, tex='grain'),
    plum=Mat('#5a2f5c', dither=.3), wine=Mat('#7a2032', dither=.3), silk=Mat('#3a3478', dither=.3), ivory=Mat('#c8b890', dither=.4), glassy=Mat('#6fa0a8', spec=.8, dither=.3), web=Mat('#8a8898', dither=.3))
M.update({k: v for k, v in S.items() if k not in M or k in ('stone',)})


def rnd(s, k=0): return random.Random(s.seed * 131 + k)


def at(s, z): s.at = z; return s


# ------------------------------------------------ stone
def column(s, x, y0, y1, r, m='stone', flute=0, cap=True, z=6):
    s.up(); s.at = z; s._box(x - r, y0, x + r, y1, lambda: shaft(s, x, y0, y1, r, m, flute))
    if cap:
        for yy, e, h in ((y0, 4, 5), (y0 + 5, 2, 3), (y1 - 5, 4, 5), (y1 - 9, 2, 4)): s.poly([(x - r - e, yy), (x + r + e, yy), (x + r + e, yy + h), (x - r - e, yy + h)], m, r + 2, bevel=1.6)


def shaft(s, x, y0, y1, r, m, flute):
    mk = (np.abs(s.X - x) <= r) & (s.Y >= y0) & (s.Y < y1); u = np.clip((s.X - x) / r, -1, 1); t = fbm(s.X / 6, s.Y / 7, s.seed, 3)
    fl = np.sin(np.arcsin(u) * flute) * .5 if flute else 0; joint = ((s.Y - y0) % 24 < 1) * .22 if not flute else 0
    s._put(mk, r * np.sqrt(1 - u * u), u + fl, 0 * u, np.sqrt(1 - u * u) + .1, m, (t - .5) * .3 - joint)



def arch_mask(s, x, y, w, h, point=.0):
    r = w / 2; dy = (y - h + r * (1 + point)) - s.Y; top = (np.abs(s.X - x) / r) ** 2 + (np.maximum(dy, 0) / (r * (1 + point))) ** 2 <= 1
    return (np.abs(s.X - x) <= r) & (s.Y < y) & top


def arch(s, x, y, w, h, m='stone', rim=7, point=0., fill=VOIDM, vous=True):
    """Doorway with a ring of cut stones. fill None leaves the hole showing what was there."""
    s.at = 4; a = arch_mask(s, x, y, w, h, point); b = arch_mask(s, x, y, w + rim * 2, h + rim, point) & ~a
    ang = np.arctan2(s.Y - (y - h + w / 2), s.X - x); st = np.where(s.Y < y - h + w / 2, np.floor(ang * (w / 2 + rim) / 9), np.floor(s.Y / 9) + 40); e = np.where(s.Y < y - h + w / 2, (ang * (w / 2 + rim) / 9) % 1, (s.Y / 9) % 1)
    s.up(); d = np.hypot(s.X - x, s.Y - (y - h + w / 2)); s._put(b, np.zeros_like(d) + 3, (s.X - x) / (d + 1) * .5, (s.Y - (y - h + w / 2)) / (d + 1) * .5 * (s.Y < y - h + w / 2), np.ones_like(d), m, (hsh(st, 0, s.seed) - .5) * .22 - (e < .1) * .3 * vous + (fbm(s.X / 5, s.Y / 5, s.seed) - .5) * .2)
    if fill is not None: s.up(); s.lay -= 40; s.lay += 12; s.z[a] = -1e9; s._put(a, np.zeros_like(d), 0 * d, 0 * d, 0 * d + 1, fill, 0); s.lay += 28
    return a


def stairs(s, x, y, w, n=6, rise=5, m='stone', spread=9):
    for i in range(n):
        ww = w / 2 + (n - 1 - i) * spread; yy = y - i * rise; s.at = 46 - i * 6; s.up(3)
        s.poly([(x - ww, yy - rise), (x + ww, yy - rise), (x + ww + 2, yy), (x - ww - 2, yy)], m, 0, bevel=.8, bias=-.12); s.poly([(x - ww - 1, yy - rise - 2.4), (x + ww + 1, yy - rise - 2.4), (x + ww + 1, yy - rise + .4), (x - ww - 1, yy - rise + .4)], m, 1.5, bevel=.6, tilt=(0, -.8), bias=.05)


def block(s, x, y, w, h, m='stone', z=20, bev=1.6, tilt=(0, 0), top=0):
    s.up(); s.at = z
    if top: s.poly([(x - w / 2 + top * .6, y - h - top), (x + w / 2 - top * .6, y - h - top), (x + w / 2, y - h + .5), (x - w / 2, y - h + .5)], m, 0, bevel=1, tilt=(0, -.9))
    s.poly([(x - w / 2, y - h), (x + w / 2, y - h), (x + w / 2, y), (x - w / 2, y)], m, .5, bevel=bev, tilt=tilt)


def rubble(s, x, y, n=8, w=40, r=5, m='stone', z=18):
    q = rnd(s, int(x)); s.at = z; s.up()
    for i in range(n): a = q.random() * r + 1.5; s.ball(x + q.uniform(-w / 2, w / 2) * (1 - i / n * .4), y - a * .4 - i * .3, a * 1.25, a * .85, m, i, rot=q.randrange(180))


def boulder(s, x, y, r, m='stone', z=22, seed=0):
    q = rnd(s, int(x) + seed); s.at = z; s.up()
    for i in range(5): a = r * q.uniform(.5, .85); s.ball(x + q.uniform(-.55, .55) * r, y - r * q.uniform(.3, .85), a, a * .8, m, i * 2, rot=q.randrange(180))
    s.ball(x, y - r * .4, r * 1.05, r * .55, m, 3)


def spikes(s, x0, x1, y, h=26, m='cave', down=True, n=9, z=10, seed=0):
    q = rnd(s, 7 + seed); s.at = z; s.up()
    for i in range(n):
        x = x0 + (x1 - x0) * (i + q.uniform(.1, .9)) / n; l = h * q.uniform(.35, 1); r = l * q.uniform(.16, .26); d = 1 if down else -1
        s.limb([(x, y, r), (x + q.uniform(-1, 1), y + d * l * .5, r * .55), (x + q.uniform(-2, 2), y + d * l, .5)], m)


def crystal(s, x, y, h, m='glassy', a=0, w=.22, z=20, glow=None):
    s.up(4); s.at = z; ca, sa = math.cos(math.radians(a - 90)), math.sin(math.radians(a - 90)); px, py = -sa, ca; r = h * w
    P = lambda t, o: (x + ca * h * t + px * r * o, y + sa * h * t + py * r * o)
    s.poly([P(0, -.8), P(.75, -1), P(1, 0), P(.72, .1), P(0, .1)], m, 0, bevel=.8, tilt=(-.7, -.2)); s.poly([P(0, .1), P(.72, .1), P(1, 0), P(.75, 1), P(0, .8)], m, 0, bevel=.8, tilt=(.8, .1), bias=-.1)
    if glow: s.glow(*P(.6, 0), h * .9, glow, .5)


# ------------------------------------------------ fire and light
FL = {'o': '#e8641e', 'y': '#ffb03a', 'w': '#ffe9a0', 'r': '#a8301a'}
FT = {'o': '#2a8a9a', 'y': '#5ad0d8', 'w': '#d8fff8', 'r': '#1a4a6a'}
FV = {'o': '#7a3ac8', 'y': '#b27aff', 'w': '#f0dcff', 'r': '#3a1a6a'}
FG = {'o': '#4a9a2a', 'y': '#8ad84a', 'w': '#e8ffb0', 'r': '#2a5a1a'}
FLAMES = [['...r....', '...o....', '..oy..r.', '..oyo.o.', '.oyyo.o.', '.oywyoo.', 'oyywwyo.', 'oywwwyo.', '.oywwyo.', '..oyyo..'], ['..o..', '.oyo.', '.oyo.', 'oywyo', '.oyo.']]


def flame(s, x, y, big=True, pal=None):
    rows = FLAMES[0 if big else 1]; s.art(int(x - len(rows[0]) / 2), int(y - len(rows)), rows, pal or FL)


HUE = {'fire': ('#ffa048', FL), 'teal': ('#48c8d8', FT), 'violet': ('#a868ff', FV), 'green': ('#90d850', FG), 'arc': ('#8ae8ff', FT)}


def torch(s, x, y, hue='fire', r=105, p=1.0):
    c, pal = HUE[hue]; s.up(); s.at = 8
    s.poly([(x - 3, y + 2), (x + 3, y + 2), (x + 2, y + 6), (x - 2, y + 6)], 'iron', 3); s.limb([(x, y + 13, 1.2, 0), (x, y + 1, 2.0, 3)], 'wood'); s.limb([(x - 3, y + 11, 1, 0), (x + 3, y + 11, 1, 0)], 'iron')
    flame(s, x, y + 2, True, pal); s.glow(x, y - 3, 34, c, .75); s.light(x, y - 3, 20, r, c, p, 'flame')


def brazier(s, x, y, h=26, hue='fire', r=105, p=1.0, z=34):
    c, pal = HUE[hue]; s.up(); s.at = z
    for d in (-1, 0, 1): s.limb([(x + d * 7, y, 1.1, 1), (x + d * 2.5, y - h * .62, 1.1, 0)], 'iron')
    s.ball(x, y - h * .78, 9, 6, 'iron', 2, cut=lambda X, Y: Y > y - h * .85); s.poly([(x - 10, y - h * .85 - 2), (x + 10, y - h * .85 - 2), (x + 9, y - h * .85 + 1), (x - 9, y - h * .85 + 1)], 'iron', 6)
    flame(s, x - 3, y - h * .85, True, pal); flame(s, x + 4, y - h * .85 + 1, True, pal); s.glow(x, y - h - 4, 40, c, .8); s.light(x, y - h - 6, z + 6, r, c, p, 'flame')


def candles(s, x, y, n=5, w=18, hue='fire', r=60, p=.55, z=26):
    c, pal = HUE[hue]; q = rnd(s, int(x) + 3); s.up(); s.at = z
    for i in range(n):
        cx = x + (i - (n - 1) / 2) * w / max(n - 1, 1) + q.uniform(-1, 1); h = q.randint(4, 10); s.limb([(cx, y, 1.5), (cx, y - h, 1.4)], 'ivory'); s.px(cx - .5, y - h - 2, pal['y']); s.px(cx - .5, y - h - 3, pal['w']); s.px(cx - .5, y - h - 4, pal['o'], .8)
        s.glow(cx, y - h - 3, 9, c, .5)
    s.light(x, y - 12, z + 6, r, c, p, 'candle')


def lantern(s, x, y, drop=20, hue='fire', r=80, p=.8, z=14):
    c, pal = HUE[hue]; s.up(); s.at = z
    if drop: chain(s, x, y - drop, y - 6)
    s.up(3); s.poly([(x - 3, y - 7), (x + 3, y - 7), (x + 5, y - 4), (x - 5, y - 4)], 'iron', 2); s.poly([(x - 4, y + 5), (x + 4, y + 5), (x + 4, y + 7), (x - 4, y + 7)], 'iron', 2)
    for d in (-4, 4): s.limb([(x + d, y - 4, .7), (x + d, y + 5, .7)], 'iron')
    for j in range(-4, 5):
        for i in range(-3, 4): s.px(x + i, y + j, pal['w'] if abs(i) + abs(j) < 3 else pal['y'] if abs(i) + abs(j) < 5 else pal['o'])
    s.glow(x, y, 28, c, .7); s.light(x, y, z + 6, r, c, p, 'lamp')


def chandelier(s, x, y, w=40, n=5, hue='fire', r=120, p=.8, m='gold'):
    c, pal = HUE[hue]; s.up(); s.at = 26; chain(s, x, -4, y - 8); s.up(3); s.limb([(x - w / 2, y, 1.6), (x - w / 4, y + 5, 1.8), (x, y + 6, 2.2), (x + w / 4, y + 5, 1.8), (x + w / 2, y, 1.6)], m)
    for d in (-1, 1): s.limb([(x, y - 9, .8), (x + d * w / 2, y - 1, .8)], m)
    for i in range(n): cx = x - w / 2 + w * i / (n - 1); cy = y + 5 * math.sin(math.pi * i / (n - 1)); s.limb([(cx, cy - 1, 1.3, 3), (cx, cy - 6, 1.2, 3)], 'ivory'); s.px(cx - .5, cy - 8, pal['y']); s.px(cx - .5, cy - 9, pal['w']); s.glow(cx, cy - 8, 10, c, .5)
    s.light(x, y, 40, r, c, p, 'candle')


def chain(s, x, y0, y1, m='iron'):
    s.up(2)
    for i, y in enumerate(range(int(y0), int(y1), 3)): s.ball(x, y + 1.5, 1.6 if i % 2 else .8, 1.9, m, 1)


# ------------------------------------------------ iron and wood
def bars(s, x0, x1, y0, y1, gap=8, m='iron', cross=(.3, .7), r=1.5):
    s.up(); s.at = 6
    for i in range(int((x1 - x0) / gap) + 1): s.limb([(x0 + i * gap, y0, r), (x0 + i * gap, y1, r)], m)
    for t in cross: yy = y0 + (y1 - y0) * t; s.poly([(x0 - 2, yy - 2), (x1 + 2, yy - 2), (x1 + 2, yy + 2), (x0 - 2, yy + 2)], m, 2, bevel=1)


def cell(s, x, y, w, h, m='stone', eyes=None, door=True):
    arch(s, x, y, w, h, m, rim=6, point=-.45); bars(s, x - w / 2 + 3, x + w / 2 - 2, y - h + 5, y, 8)
    if door: s.poly([(x + 3, y - h * .45), (x + 13, y - h * .45), (x + 13, y - h * .45 + 9), (x + 3, y - h * .45 + 9)], 'rust', 4, bevel=1.2); s.px(x + 8, y - h * .45 + 4, INK); s.px(x + 8, y - h * .45 + 5, INK)
    if eyes:
        for ex, ey in eyes:
            for d in (0, 5): s.px(x + ex + d, y - ey, '#e8a83a'); s.px(x + ex + d + 1, y - ey, '#a8541a')


def door(s, x, y, w=30, h=50, m='darkwood', f='stone', round_=True, band='iron'):
    a = arch(s, x, y, w, h, f, rim=6, point=0 if round_ else -.6); s.up(); s.lay += 4; s.at = 3; ht, t = planks(7, 3)(s.X, s.Y); s._put(a, 0 * s.X + 1, -np.gradient(ht)[1] * .5, 0 * s.X, 0 * s.X + 1, m, t); s.up(2)
    for t in (.25, .75): yy = y - h * t; s.poly([(x - w / 2 + 1, yy - 2), (x + w / 2 - 1, yy - 2), (x + w / 2 - 1, yy + 2), (x - w / 2 + 1, yy + 2)], band, 2, bevel=1)
    s.ball(x + w * .3, y - h * .42, 2, 2.4, 'gold', 4)


def crate(s, x, y, w=22, h=18, m='wood', z=26):
    block(s, x, y, w, h, m, z, top=4); s.up(2); l, r_, t = x - w / 2, x + w / 2, y - h
    for q in ([(l, t), (r_, t), (r_, t + 3), (l, t + 3)], [(l, y - 3), (r_, y - 3), (r_, y), (l, y)], [(l, t), (l + 3, t), (l + 3, y), (l, y)], [(r_ - 3, t), (r_, t), (r_, y), (r_ - 3, y)]): s.poly(q, m, 2, bevel=1, bias=.05)
    s.limb([(l + 3, y - 3, 1.3, 1), (r_ - 3, t + 3, 1.3, 1)], m)


def barrel(s, x, y, h=22, r=9, m='wood', z=26):
    s.up(); s.at = z; t = (s.Y - (y - h)) / h; rr = r * (1 + .14 * np.sin(np.clip(t, 0, 1) * math.pi)); u = np.clip((s.X - x) / rr, -1, 1); mk = (np.abs(s.X - x) <= rr) & (t >= 0) & (t <= 1); st = np.sin(np.arcsin(u) * 9) > .86
    s._put(mk, rr * np.sqrt(1 - u * u), u, 0 * u, np.sqrt(1 - u * u) + .15, m, st * -.2 + (hsh(np.floor(np.arcsin(u) * 3), 1, s.seed) - .5) * .12); s.ball(x, y - h, r * .95, 2.6, m, r, rz=.6, bias=.1)
    for k in (.16, .84): yy = y - h + h * k; w = r * (1 + .14 * math.sin(k * math.pi)) + .8; s.poly([(x - w, yy - 1.4), (x + w, yy - 1.4), (x + w, yy + 1.4), (x - w, yy + 1.4)], 'iron', r + 1, bevel=1, dome=.7)


def table(s, x, y, w=60, h=20, m='wood', z=36, cloth=None):
    s.up(); s.at = z
    for d in (-1, 1): s.limb([(x + d * (w / 2 - 5), y - h, 2.4), (x + d * (w / 2 - 4), y, 2)], m)
    s.poly([(x - w / 2 + 4, y - h - 5), (x + w / 2 - 4, y - h - 5), (x + w / 2, y - h), (x - w / 2, y - h)], m, 4, bevel=1, tilt=(0, -.8)); s.poly([(x - w / 2, y - h), (x + w / 2, y - h), (x + w / 2, y - h + 3.5), (x - w / 2, y - h + 3.5)], m, 4, bevel=1)
    if cloth: s.up(3); s.robe([(y - h - 4, x - w * .32, x + w * .32), (y - h, x - w * .34, x + w * .34), (y - 5, x - w * .35, x + w * .35)], cloth, 4, 2, 6, .5, hem=1.5)


def bookcase(s, x, y, w=54, h=90, m='darkwood', z=8, seed=0, empty=.08, tilt=0):
    s.up(); s.at = z; l = x - w / 2; t = y - h; s.poly([(l, t), (l + w, t), (l + w, y), (l, y)], m, 0, bevel=2); s.up(4); sh = 15; cols = ['wine', 'navy', 'leather', 'green', 'ivory', 'plum', 'teal', 'bronze']; q = rnd(s, int(x) + seed)
    for r in range(int((h - 6) // sh)):
        y0 = t + 5 + r * sh; mk = (s.X > l + 3) & (s.X < l + w - 3) & (s.Y > y0) & (s.Y < y0 + sh - 3); s._put(mk, 0 * s.X - 3, 0 * s.X, 0 * s.X, 0 * s.X + 1, VOIDM); cx = l + 4
        while cx < l + w - 6:
            bw = q.choice((2, 3, 3, 4)); bh = q.uniform(7, 11)
            if q.random() > empty: lean = q.random() < .08; s.poly([(cx + lean * 3, y0 + sh - 3 - bh), (cx + bw - .3 + lean * 3, y0 + sh - 3 - bh), (cx + bw - .3, y0 + sh - 3), (cx, y0 + sh - 3)], q.choice(cols), 1, bevel=.9, bias=q.uniform(-.1, .1)); q.random() < .4 and s.px(cx + bw / 2, y0 + sh - 3 - bh * .7, '#c89a3a')
            cx += bw
        s.poly([(l + 2, y0 + sh - 3), (l + w - 2, y0 + sh - 3), (l + w - 2, y0 + sh), (l + 2, y0 + sh)], m, 3, bevel=.8)
    s.poly([(l - 2, t - 3), (l + w + 2, t - 3), (l + w + 2, t + 3), (l - 2, t + 3)], m, 5, bevel=1.4)


def cage(s, x, y, w=22, h=30, drop=60, m='iron', full=False):
    s.at = 24; chain(s, x, y - h - drop, y - h - 3); s.up(3)
    if full: s.ball(x, y - h * .55, 3.6, 4, 'oldbone', 1); s.limb([(x, y - h * .45, 2.6), (x + 1, y - 4, 2.8)], 'oldbone'); s.limb([(x - 2, y - 5, 1.2), (x - 7, y + 6, 1)], 'oldbone')
    for i in range(6): u = -1 + i * .4; s.limb([(x + u * w * .16, y - h - 1, .9, 3), (x + u * w * .5, y - h * .7, .9, 5), (x + u * w * .5, y, .9, 5)], m)
    for yy in (y - h * .7, y): s.poly([(x - w / 2 - 1, yy - 1), (x + w / 2 + 1, yy - 1), (x + w / 2 + 1, yy + 1.4), (x - w / 2 - 1, yy + 1.4)], m, 7, bevel=.8)


def rack(s, x, y, w=44, m='wood'):
    s.up(); s.at = 10
    for yy in (y - 34, y - 12): s.poly([(x - w / 2, yy), (x + w / 2, yy), (x + w / 2, yy + 3), (x - w / 2, yy + 3)], m, 0, bevel=1)
    for i in range(4):
        cx = x - w / 2 + 6 + i * (w - 12) / 3; s.limb([(cx, y - 4, 1.1, 3), (cx, y - 44, 1.1, 3)], 'wood')
        if i % 2: s.poly([(cx, y - 56), (cx + 3, y - 46), (cx, y - 42), (cx - 3, y - 46)], 'steel', 4, bevel=1.6)
        else: s.poly([(cx, y - 50), (cx + 9, y - 53), (cx + 9, y - 39), (cx, y - 44)], 'steel', 4, bevel=1.8)


# ------------------------------------------------ cloth
def banner(s, x, y, w=20, h=48, m='red', em=None, c='#d8a83a', torn=2., z=5):
    s.up(); s.at = z; s.limb([(x - w / 2 - 3, y, 1.4, 2), (x + w / 2 + 3, y, 1.4, 2)], 'gold'); s.robe([(y, x - w / 2, x + w / 2), (y + h * .8, x - w / 2, x + w / 2), (y + h, x - w / 2, x + w / 2)], m, 0, 1.4, 2.4, .5, hem=torn, seed=x)
    if em: sigil(s, x, y + h * .42, em, c)


SIG = dict(
    fist=['.oooo.', 'oooooo', 'o.o.oo', 'oooooo', '.ooooo', '..ooo.', '..ooo.'], coin=['..ooo..', '.o...o.', 'o..o..o', 'o.ooo.o', 'o..o..o', '.o...o.', '..ooo..'], spider=['o.....o', '.o.o.o.', '..ooo..', 'ooooooo', '..ooo..', '.o.o.o.', 'o.....o'],
    skull=['.ooooo.', 'ooooooo', 'o..o..o', 'ooooooo', '.oo.oo.', '..ooo..', '..o.o..'], eye=['...o...', '..ooo..', '.o...o.', 'o..o..o', '.o...o.', '..ooo..', '...o...'], flame=['...o...', '...oo..', '.o.oo..', '.ooooo.', 'ooo.ooo', 'oo...oo', '.ooooo.'],
    tree=['..ooo..', '.ooooo.', 'ooooooo', '.oo.oo.', '...o...', '...o...', '..ooo..'], sun=['o..o..o', '.o...o.', '..ooo..', 'o.ooo.o', '..ooo..', '.o...o.', 'o..o..o'], mask=['ooooooo', 'o..o..o', 'o..o..o', 'ooooooo', '.o...o.', '..ooo..', '...o...'], drop=['...o...', '...o...', '..ooo..', '.ooooo.', '.ooooo.', '.ooooo.', '..ooo..'])


def sigil(s, x, y, em, c, k=1):
    g = SIG[em]; x0, y0 = int(x - len(g[0]) * k / 2), int(y - len(g) * k / 2)
    for j, r in enumerate(g):
        for i, ch in enumerate(r):
            if ch == 'o':
                for a in range(k):
                    for b in range(k): s.px(x0 + i * k + a, y0 + j * k + b, c, .85)


def curtain(s, x0, x1, y0, y1, m='wine', folds=5, z=10, tie=0, swag=0):
    s.up(); s.at = z; w = x1 - x0
    prof = [(y0, x0, x1), (y0 + (y1 - y0) * .55, x0, x1 - w * .45), (y0 + (y1 - y0) * .62, x0, x1 - w * .5), (y1, x0, x1 - w * .3)] if tie > 0 else [(y0, x0, x1), (y0 + (y1 - y0) * .55, x0 + w * .45, x1), (y0 + (y1 - y0) * .62, x0 + w * .5, x1), (y1, x0 + w * .3, x1)] if tie < 0 else [(y0, x0, x1), (y1, x0, x1)]
    s.robe(prof, m, 0, 5, folds, .8, hem=1, seed=x0)
    if tie: s.limb([((x0 if tie > 0 else x0 + w * .46), y0 + (y1 - y0) * .59, 1.8, 7), ((x0 + w * .54 if tie > 0 else x1), y0 + (y1 - y0) * .59, 1.8, 7)], 'gold')


def swag(s, x0, x1, y, d=16, n=4, m='wine'):
    s.up(); s.at = 14
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        for k in range(5): t = [((a + (b - a) * q), y + k * 2 + (d - k * 1.4) * math.sin(math.pi * q), 2.2, 4 - k * .5) for q in (0, .2, .4, .5, .6, .8, 1)]; s.limb(t, m)
    s.limb([(x0, y - 1, 2, 7), (x1, y - 1, 2, 7)], 'gold')


# ------------------------------------------------ growing things
def tree(s, x, y, h=90, r=7, m='bark', leaf=None, bend=0, z=16, seed=0, bare=False):
    q = rnd(s, int(x) + seed); s.up(); s.at = z; tip = (x + bend, y - h)
    s.limb([(x, y, r * 1.5), (x + bend * .2, y - h * .3, r), (x + bend * .6, y - h * .7, r * .75), (*tip, r * .45)], m)
    for i in range(5): s.limb([(x, y - 3, r * .9, 1), (x + (i - 2) * r * 1.3, y + 1, r * .3, 1)], m)
    ends = []
    for i in range(6):
        t = q.uniform(.45, .98); bx, by = x + bend * t, y - h * t; a = math.radians(q.uniform(15, 70)); d = 1 if i % 2 else -1; L = h * q.uniform(.2, .36); e = (bx + d * math.cos(a) * L, by - math.sin(a) * L); s.limb([(bx, by, r * .5, 1), ((bx + e[0]) / 2, (by + e[1]) / 2 + 2, r * .34, 1), (*e, .8, 1)], m); ends.append(e)
        if bare: s.limb([((bx + e[0]) / 2, (by + e[1]) / 2 + 2, r * .25), (e[0] + d * 3, e[1] + 9, .6)], m)
    if leaf and not bare:
        s.up(4)
        for e in ends + [tip]: canopy(s, e[0], e[1], h * .2, leaf, q)


def canopy(s, x, y, r, m='leaf', q=None):
    q = q or rnd(s, int(x))
    for i in range(12): a = q.uniform(0, 6.28); d = r * q.uniform(.1, .8); k = r * q.uniform(.28, .5); s.ball(x + math.cos(a) * d * 1.25, y + math.sin(a) * d * .75, k, k * .8, m, i + 3 * math.sin(-a), bias=q.uniform(-.1, .06))


def roots(s, x, y, n=6, L=40, m='bark', down=True, r=2.2, z=12):
    q = rnd(s, int(x) + 9); s.up(); s.at = z
    for i in range(n):
        px, py = x + (i - n / 2) * L / n * 1.6, y; pts = [(px, py, r)]
        for k in range(4): px += q.uniform(-6, 6); py += (1 if down else -1) * L / 4 * q.uniform(.6, 1.2); pts.append((px, py, r * (1 - (k + 1) / 5)))
        s.limb(pts, m)


def mushroom(s, x, y, h=30, m='violet', c='#8af0e0', z=24, glow=.6):
    s.up(3); s.at = z; w = h * .42; s.limb([(x, y, h * .09), (x + h * .04, y - h * .5, h * .06), (x, y - h * .8, h * .08)], 'ivory'); s.ball(x, y - h * .78, w, h * .3, m, 3, cut=lambda X, Y: Y < y - h * .74)
    s.poly([(x - w * .95, y - h * .76), (x + w * .95, y - h * .76), (x + w * .6, y - h * .68), (x - w * .6, y - h * .68)], Mat(c, glow=True), 1, bevel=1)
    for i in range(4): s.px(x + (i - 1.6) * w * .4, y - h * (.86 + .06 * (i % 2)), c)
    s.glow(x, y - h * .7, h * .9, c, glow); s.light(x, y - h * .6, z + 8, h * 1.5, c, glow * .7)


def grass(s, x0, x1, y, n=30, h=7, cols=('#3a5a2a', '#5a7a34', '#2a3f22')):
    q = rnd(s, int(x0) + 5)
    for i in range(n): x = q.uniform(x0, x1); l = q.uniform(.4, 1) * h; c = q.choice(cols); s.line(x, y + q.uniform(-1, 2), x + q.uniform(-2.5, 2.5), y - l, c)


def vines(s, x0, x1, y, n=8, h=40, cols=('#3a5a2a', '#5a7a34', '#2a3f22')):
    q = rnd(s, int(x0) + 6)
    for i in range(n):
        x = q.uniform(x0, x1); l = int(q.uniform(.3, 1) * h); p = q.uniform(0, 6)
        for j in range(l): xx = x + math.sin(j / 7 + p) * 1.6; s.px(xx, y + j, cols[2]); j % 3 == 0 and (s.px(xx + (1 if j % 2 else -1), y + j, cols[j % 2]), s.px(xx + (2 if j % 2 else -2), y + j + 1, cols[1], .7))


def web(s, x, y, r, a0=0, a1=90, c='#a8a8bc', a=.55):
    n = 5; A = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    for t in A: s.line(x, y, x + r * math.cos(t), y + r * math.sin(t), c, a)
    for k in (.25, .45, .65, .88):
        for p, q in zip(A, A[1:]): m = (p + q) / 2; s.line(x + r * k * math.cos(p), y + r * k * math.sin(p), x + r * k * .9 * math.cos(m), y + r * k * .9 * math.sin(m), c, a * .8); s.line(x + r * k * .9 * math.cos(m), y + r * k * .9 * math.sin(m), x + r * k * math.cos(q), y + r * k * math.sin(q), c, a * .8)


# ------------------------------------------------ bones and faces
def skull(s, x, y, r, m='oldbone', z=20, eye=None, jaw=True):
    s.up(3); s.at = z; s.ball(x, y, r, r * .92, m, 0)
    if jaw: s.poly([(x - r * .55, y + r * .5), (x + r * .55, y + r * .5), (x + r * .42, y + r * 1.25), (x - r * .42, y + r * 1.25)], m, r * .5, bevel=r * .25)
    for d in (-1, 1): s.ball(x + d * r * .38, y + r * .12, r * .27, r * .3, VOIDM, r + 1, rz=.3); eye and (s.px(x + d * r * .38, y + r * .12, eye), s.glow(x + d * r * .38, y + r * .12, r * .9, eye, .7))
    s.poly([(x, y + r * .4), (x + r * .14, y + r * .68), (x - r * .14, y + r * .68)], VOIDM, r + 1.5, bevel=.1)
    if r > 5:
        for i in range(-2, 3): s.line(x + i * r * .18, y + r * .82, x + i * r * .18, y + r * 1.15, INK, .8)


def bones(s, x, y, n=8, w=40, m='oldbone', z=26):
    q = rnd(s, int(x) + 2); s.up(); s.at = z
    for i in range(n): cx = x + q.uniform(-w / 2, w / 2); a = q.uniform(-.5, .5); L = q.uniform(4, 9); s.limb([(cx - L * math.cos(a), y - 1 - q.random() * 3 - L * math.sin(a) * .3, 1.4, i), (cx, y - 2, .9, i), (cx + L * math.cos(a), y - 1 + L * math.sin(a) * .3, 1.4, i)], m)
    for i in range(max(1, n // 4)): skull(s, x + q.uniform(-w / 2, w / 2) * .8, y - 3, 3.4, m, z, jaw=False)


def ribs(s, x, y, w=90, h=80, n=6, m='oldbone', z=10):
    s.up(); s.at = z; s.limb([(x - w / 2, y - h * .5, 4), (x - w * .1, y - h, 5), (x + w * .3, y - h * .9, 4), (x + w * .62, y - h * .55, 3)], m)
    for i in range(n): t = i / (n - 1); rx = x - w * .36 + w * .8 * t; ry = y - h * (.72 + .28 * math.sin(math.pi * min(1, t + .25))); s.limb([(rx, ry, 3.2, 2), (rx - 11, ry + h * .32, 3, 4), (rx - 8, ry + h * .62, 2.2, 5), (rx + 1, min(y, ry + h * .84), .9, 5)], m)


def mask(s, x, y, r, m='gold', eye=None, smile=1, z=12, horn=False):
    s.up(3); s.at = z; s.ball(x, y, r, r * 1.3, m, 0, rz=r * .6); s.limb([(x, y - r * .3, r * .1, r * .6), (x - r * .05, y + r * .3, r * .16, r * .6)], m)
    for d in (-1, 1): s.ball(x + d * r * .42, y - r * .12, r * .28, r * .17, VOIDM, r, rz=.2, rot=d * -14); s.limb([(x + d * r * .16, y - r * .38, r * .07, r * .62), (x + d * r * .7, y - r * (.44 if smile > 0 else .3), r * .06, r * .5)], m); eye and (s.px(x + d * r * .42, y - r * .12, eye), s.glow(x + d * r * .42, y - r * .12, r * .7, eye, .8))
    for i in range(-5, 6): t = i / 5; s.px(x + t * r * .45, y + r * .72 - smile * abs(t) ** 2 * r * .26, INK); r > 9 and s.px(x + t * r * .45, y + r * .72 + 1 - smile * abs(t) ** 2 * r * .26, INK)
    if horn:
        for d in (-1, 1): s.limb([(x + d * r * .6, y - r * .9, r * .2), (x + d * r * 1.2, y - r * 1.5, r * .14), (x + d * r * 1.1, y - r * 2.1, r * .04)], m)


def hand(s, x, y, k=1., m='pale', z=14, up=True):
    s.up(); s.at = z; s.ball(x, y - 14 * k, 13 * k, 15 * k, m, 0); s.limb([(x, y + 6 * k, 9 * k), (x, y - 8 * k, 10 * k)], m)
    for i, (dx, L) in enumerate(((-10, 20), (-4, 27), (3, 28), (9, 23))): s.limb([(x + dx * k, y - 22 * k, 3.6 * k, 3), (x + dx * 1.25 * k, y - (24 + L * .55) * k, 3.2 * k, 5), (x + (dx * 1.25 + (3 - i) * .6) * k, y - (22 + L) * k, 2.2 * k, 9)], m)
    s.limb([(x + 12 * k, y - 10 * k, 4 * k, 5), (x + 22 * k, y - 20 * k, 3.2 * k, 6), (x + 23 * k, y - 29 * k, 2.2 * k, 9)], m)


def face(s, x, y, k=1., m='pale', z=10, eye=None, crack=True):
    """A colossal carved face, eyes closed unless lit."""
    s.up(); s.at = z; s.ball(x, y, 30 * k, 40 * k, m, 0, rz=16 * k); s.limb([(x, y - 12 * k, 3.4 * k, 14 * k), (x, y + 6 * k, 5.4 * k, 16 * k)], m); s.ball(x, y + 21 * k, 11 * k, 3 * k, m, 14 * k, rz=2.4 * k); s.ball(x, y + 25.5 * k, 9 * k, 3 * k, m, 13 * k, rz=2.4 * k); s.line(x - 9 * k, y + 23 * k, x + 9 * k, y + 23 * k, INK, .8)
    for d in (-1, 1):
        s.limb([(x + d * 4 * k, y - 13 * k, 2 * k, 14 * k), (x + d * 13 * k, y - 16 * k, 2.6 * k, 12 * k), (x + d * 21 * k, y - 11 * k, 2 * k, 8 * k)], m); s.ball(x + d * 12 * k, y - 5 * k, 6.6 * k, 3.8 * k, m, 11 * k, rz=2.4 * k); s.line(x + d * 6 * k, y - 3 * k, x + d * 18 * k, y - 3 * k, INK, .85)
        if eye: s.line(x + d * 7 * k, y - 4 * k, x + d * 17 * k, y - 4 * k, eye); s.line(x + d * 9 * k, y - 5 * k, x + d * 15 * k, y - 5 * k, '#fff8e0'); s.glow(x + d * 12 * k, y - 4 * k, 13 * k, eye, .55)
    if crack:
        q = rnd(s, 77); cx, cy = x + 8 * k, y - 36 * k
        for i in range(int(34 * k)): cx += q.uniform(-1.4, 1.5); cy += 1.2; s.px(cx, cy, INK, .75)


# ------------------------------------------------ places
def house(s, x, y, w=60, h=80, m='warm', roof='wine', lit=2, seed=0, z=4, timber=True, c='#ffb850', door_=True):
    q = rnd(s, int(x) + seed); l, r, t = x - w / 2, x + w / 2, y - h; s.at = z; s.up(); mk = (s.X >= l) & (s.X < r) & (s.Y >= t) & (s.Y < y); ht, tn = blocks(11, 6, seed + 2, 1.2, .12)(s.X, s.Y); s._put(mk, 0 * s.X, -np.gradient(ht)[1] * .3, -np.gradient(ht)[0] * .3, 0 * s.X + 1, m, tn); s.up(2)
    if timber:
        for xx in (l + 1.5, x, r - 1.5): s.limb([(xx, t, 1.6), (xx, y - h * .36, 1.6)], 'darkwood')
        for yy in (t + h * .32, y - h * .36): s.limb([(l, yy, 1.7), (r, yy, 1.7)], 'darkwood')
        s.limb([(l + 2, y - h * .38, 1.3), (x - 1, t + h * .34, 1.3)], 'darkwood')
    if roof: s.up(3); s.poly([(l - 5, t + 2), (x - w * .1, t - w * .5), (x + w * .1, t - w * .5), (r + 5, t + 2)], roof, 0, bevel=1.6, tilt=(0, -.45)); [s.line(x - (w / 2 + 4 - (w * .4 + 5) * q), t + 2 - (w * .5 + 2) * q, x + (w / 2 + 4 - (w * .4 + 5) * q), t + 2 - (w * .5 + 2) * q, INK, .4) for q in [i * 3.2 / (w * .5 + 2) for i in range(1, int((w * .5 + 2) / 3.2))]]
    n = 0; s.up(2)
    for yy in (t + h * .17, t + h * .47):
        for xx in (x - w * .26, x + w * .24): n += 1; window(s, xx, yy, 9, 12, lit=n <= lit, c=c)
    if door_: s.up(2); s.poly([(x + w * .06, y - 23), (x + w * .28, y - 23), (x + w * .28, y), (x + w * .06, y)], 'darkwood', 1, bevel=1.4); s.px(x + w * .24, y - 11, '#d8a83a')


def window(s, x, y, w=9, h=12, lit=True, c='#ffb850', frame='darkwood', lead=True, light=.35):
    s.up(2); s.poly([(x - w / 2 - 2, y - h / 2 - 2), (x + w / 2 + 2, y - h / 2 - 2), (x + w / 2 + 2, y + h / 2 + 2), (x - w / 2 - 2, y + h / 2 + 2)], frame, 0, bevel=1); mk = (np.abs(s.X - x) <= w / 2) & (np.abs(s.Y - y) <= h / 2)
    from sculpt import _hex
    a = np.array(_hex(c), float); g = 1 - .5 * np.clip((s.Y - y) / h + .3, 0, 1); s.paint(mk, a * g[..., None] if lit else np.array([22, 24, 36.]))
    if lead:
        for i in range(int(-h / 2), int(h / 2) + 1): s.px(x, y + i, INK, .7)
        for i in range(int(-w / 2), int(w / 2) + 1): s.px(x + i, y, INK, .7)
    if lit and light: s.glow(x, y, max(w, h) * 1.6, c, .4); s.light(x, y, 16, max(w, h) * 4, c, light)


def tower(s, x, y, w=22, h=100, m='cold', roof=None, lit=2, c='#ffb850', cren=True, z=2):
    column(s, x, y - h, y, w / 2, m, cap=False, z=z); s.up(2); t = y - h
    if roof: s.poly([(x - w * .66, t + 2), (x, t - w * 1.5), (x + w * .66, t + 2)], roof, 0, bevel=2, dome=.7)
    elif cren: s.poly([(x - w * .62, t - 1), (x + w * .62, t - 1), (x + w * .62, t + 5), (x - w * .62, t + 5)], m, w / 2, bevel=1.4); [s.poly([(x - w * .62 + i * w * .3, t - 6), (x - w * .62 + i * w * .3 + w * .18, t - 6), (x - w * .62 + i * w * .3 + w * .18, t), (x - w * .62 + i * w * .3, t)], m, w / 2, bevel=1) for i in range(4)]
    for i in range(lit): yy = t + 16 + i * h * .28; [s.px(x + a + (i % 2) * 5 - 2, yy + b, c) for a in range(2) for b in range(4)]; s.glow(x + (i % 2) * 5 - 1, yy + 2, 9, c, .5)


def spire(s, x, y, h=90, w=16, m='obsid', lit=3, c='#c08aff', z=0, twist=3):
    s.up(); s.at = z; s.limb([(x, y, w * .62), (x + twist * .4, y - h * .4, w * .42), (x - twist * .3, y - h * .7, w * .3), (x + twist, y - h, .8)], m)
    for k in (.35, .62): s.ball(x, y - h * k, w * .62 * (1.05 - k * .7), 3, m, 3)
    for i in range(lit): yy = y - h * (.18 + .2 * i); [s.px(x + (i % 2) * 3 - 2, yy + b, c) for b in range(3)]; s.glow(x + (i % 2) * 3 - 2, yy + 1, 8, c, .55)


def tent(s, x, y, w=60, h=38, m='linen', z=16, lit=False):
    s.up(); s.at = z; s.poly([(x - w / 2, y), (x - w * .08, y - h), (x + w * .06, y - h), (x + w * .16, y)], m, 0, bevel=1.4, tilt=(-.45, -.35)); s.poly([(x + w * .16, y), (x + w * .06, y - h), (x + w / 2, y)], m, -1, bevel=1.4, tilt=(.6, -.2), bias=-.08); s.up(2); s.poly([(x - w * .2, y), (x - w * .05, y - h * .7), (x + w * .06, y)], VOIDM, 1, bevel=.1); s.limb([(x - w * .02, y - h - 7, 1), (x, y - h + 3, 1)], 'wood')
    if lit: s.glow(x - w * .06, y - 8, 20, '#ffa040', .8); s.light(x - w * .06, y - 8, 30, 50, '#ffa040', .7, 'flame')


def stakes(s, x, y, n=5, w=50, h=30, m='wood', z=30, lean=.4):
    q = rnd(s, int(x) + 4); s.up(); s.at = z
    for i in range(n): cx = x - w / 2 + w * i / max(n - 1, 1); L = h * q.uniform(.7, 1.1); s.limb([(cx, y, 2.4, i), (cx + lean * L * .5, y - L * .75, 2, i), (cx + lean * L * .7, y - L, .4, i)], m)


def mast(s, x, y, h=120, w=44, sail='linen', z=0):
    s.up(); s.at = z; s.limb([(x, y, 2.4), (x, y - h, 1.4)], 'wood')
    for k in (.55, .85): s.limb([(x - w / 2, y - h * k, 1.3, 2), (x + w / 2, y - h * k, 1.3, 2)], 'wood'); s.limb([(x - w * .44, y - h * k + 4, 2.8, 2), (x, y - h * k + 6, 3.2, 2), (x + w * .44, y - h * k + 4, 2.8, 2)], sail)
    for d in (-1, 1): s.line(x, y - h, x + d * w * .8, y, '#1a1412', .8); s.line(x, y - h * .85, x + d * w * .6, y, '#1a1412', .6)


def battlement(s, x0, x1, y, h=60, m='cold', seed=4, broken=None, z=2, w=12):
    s.at = z; top = y - h; mer = (np.floor(s.X / w) % 2 == 0); t = np.where(mer, top - 8, top)
    if broken: bx, bw, bd = broken; t = t + bd * np.clip(1 - np.abs(s.X - bx) / bw, 0, 1) * (1 + .5 * (fbm(s.X / 6, s.X * 0, seed) - .5)) * 1.3
    s.area((s.X >= x0) & (s.X < x1) & (s.Y >= t) & (s.Y < y), m, blocks(17, 9, seed, 2))


def statue(s, x, y, h=70, m='stone', pose=('low', 'ready'), wpn=None, f=-1, robe=True, z=16, head='hood', eye=None, base=True, wings=False):
    from rig import Fig
    s.at = z; s.up(); gy = y - (10 if base else 0); mt = m
    if base: s.poly([(x - h * .24, gy), (x + h * .24, gy), (x + h * .28, y), (x - h * .28, y)], mt, 0, bevel=2)
    s.up(4); fg = Fig(s, x, gy, H=h, f=f, pose='idle', w=1.0); fg.torso(mt)
    if wings:
        for d in (-1, 1):
            for i in range(8): a = math.radians(-60 + i * 17); L = h * (.62 - i * .045); s.limb([(x + d * 4, gy - h * .66 + i * 2, 2.2, -8), (x + d * (6 + L * .5 * math.cos(a)), gy - h * .66 + L * .5 * math.sin(a), 2.6, -9), (x + d * (6 + L * math.cos(a)), gy - h * .66 + L * math.sin(a), .8, -10)], mt)
    if robe: fg.robe(mt, 1.4)
    else: fg.legs(mt, mt)
    if head == 'hood': fg.hood(mt)
    else: fg.skull(mt)
    for w_, p in zip('bf', pose): hd = fg.arm(w_, p, mt, r=2.4, z=-6 if w_ == 'b' else 8)
    if wpn == 'sword': s.limb([(hd[0], hd[1] + 3, 1.4, 14), (hd[0], hd[1] - 5, 1.4, 14)], mt); s.poly([(hd[0] - 5, hd[1] - 5), (hd[0] + 5, hd[1] - 5), (hd[0] + 5, hd[1] - 3), (hd[0] - 5, hd[1] - 3)], mt, 14); s.poly([(hd[0] - 1.8, hd[1] - 5), (hd[0] + 1.8, hd[1] - 5), (hd[0], hd[1] - h * .5)], mt, 13, bevel=1)
    elif wpn == 'staff': s.limb([(hd[0], y - 8, 1.3, 12), (hd[0], hd[1] - h * .36, 1.3, 12)], mt); s.ball(hd[0], hd[1] - h * .4, 3, 3, mt, 12)
    if eye: s.px(fg.head[0] - 2, fg.head[1], eye); s.glow(fg.head[0] - 2, fg.head[1], 8, eye, .8)


def throne(s, x, y, h=90, w=44, m='stone', cushion='wine', spikes_=5, z=18, gem=None):
    s.up(); s.at = z; t = y - h
    for i in range(spikes_): u = -1 + 2 * i / (spikes_ - 1); s.poly([(x + u * w * .42 - 4, t + 16), (x + u * w * .5, t - 16 * (1.2 - abs(u))), (x + u * w * .42 + 4, t + 16)], m, -1, bevel=1.6)
    s.poly([(x - w * .42, t + 10), (x + w * .42, t + 10), (x + w * .46, y - h * .3), (x - w * .46, y - h * .3)], m, 0, bevel=2.4); s.poly([(x - w * .3, t + 18), (x + w * .3, t + 18), (x + w * .32, y - h * .32), (x - w * .32, y - h * .32)], cushion, 1, bevel=2.6, dome=.3); s.up(3); s.at = z + 10
    s.poly([(x - w * .5, y - h * .34), (x + w * .5, y - h * .34), (x + w * .5, y), (x - w * .5, y)], m, 4, bevel=2.2); s.poly([(x - w * .36, y - h * .37), (x + w * .36, y - h * .37), (x + w * .38, y - h * .3), (x - w * .38, y - h * .3)], cushion, 6, bevel=1.4, tilt=(0, -.6))
    for d in (-1, 1): s.poly([(x + d * w * .38, y - h * .5), (x + d * w * .56, y - h * .5), (x + d * w * .58, y), (x + d * w * .4, y)], m, 8, bevel=2); s.ball(x + d * w * .47, y - h * .52, 5, 4, m, 9)
    if gem: s.ball(x, t + 9, 3.4, 3.8, Mat(gem, glow=True), 6); s.glow(x, t + 9, 18, gem, .8)


def altar(s, x, y, w=50, h=22, m='stone', z=30, c=None, em=None):
    block(s, x, y, w, h, m, z, top=4); s.up(2); s.poly([(x - w / 2 - 4, y - h - 1), (x + w / 2 + 4, y - h - 1), (x + w / 2 + 4, y - h + 4), (x - w / 2 - 4, y - h + 4)], m, 2, bevel=1.6); s.poly([(x - w / 2 - 5, y - 4), (x + w / 2 + 5, y - 4), (x + w / 2 + 5, y), (x - w / 2 - 5, y)], m, 2, bevel=1.6); em and sigil(s, x, y - h * .45, em, c)


def wheel(s, x, y, r, m='bronze', spokes=8, w=5, z=0, teeth=0, rot=0, hub=.2):
    s.at = z; s.up(); d = np.hypot(s.X - x, s.Y - y); a = np.arctan2(s.Y - y, s.X - x); k = (d - r) / w
    s._put(np.abs(k) <= 1, w * .6 * np.sqrt(np.clip(1 - k * k, 0, 1)), (s.X - x) / (d + 1) * k, (s.Y - y) / (d + 1) * k, np.sqrt(np.clip(1 - k * k, 0, 1)) + .2, m, (hsh(np.floor(a * 8), 1, s.seed) - .5) * .14)
    if teeth: s._put((d > r) & (d < r + w * 2) & (((a + rot) * teeth / math.pi) % 2 < 1), 0 * d - 1, 0 * d, 0 * d, 0 * d + 1, m, -.05)
    for i in range(spokes): t = rot + i * 2 * math.pi / spokes; s.limb([(x + r * hub * math.cos(t), y + r * hub * math.sin(t), w * .55), (x + r * math.cos(t), y + r * math.sin(t), w * .4)], m)
    hub and s.ball(x, y, r * hub, r * hub, m, 2, rz=5)


def frame(s, x, y, w, h, m='gold', fill=None, oval=False, z=8):
    """Mirror or picture, hung with its middle at x, y."""
    s.up(); s.at = z; u, v = (s.X - x) / (w / 2), (s.Y - y) / (h / 2); q = u * u + v * v if oval else np.maximum(np.abs(u), np.abs(v)) ** 2; e = 1 + 10 / min(w, h)
    s._put(q <= e * e, 0 * u + 2, u * .7, v * .7, 0 * u + .7, m, (np.sin(np.arctan2(v, u) * 22) > .5) * .1); s.lay += 4; ins = q <= 1
    if fill: fill(ins)
    else: g = np.clip(.5 + .5 * np.sin((s.X - x + s.Y - y) / 6), 0, 1)[..., None]; s.paint(ins, np.array([46, 58, 78.]) + g * np.array([44, 52, 56.]) * (np.abs(u + v) < .5)[..., None])


def rays(s, x, y, n=3, w=16, L=130, dx=60, c='#a8c0e0', a=.3):
    for i in range(n): x0 = x + i * w * 1.7; s.ray([(x0, y), (x0 + w, y), (x0 + w * 1.5 + dx, y + L), (x0 + dx, y + L)], c, a)


def lava(s, mask_, seed=3, sc=16):
    n = fbm(s.X / sc, s.Y / (sc * .45), seed, 4); r = np.abs(n - .5) * 2; c = np.stack([np.interp(r, [0, .12, .35, .8], q) for q in ((255, 250, 190, 70), (220, 130, 50, 20), (110, 36, 20, 16))], -1); s.paint(mask_, c)


def threads(s, x0, y0, x1, y1, n=14, c='#e8c060', spread=(60, 120), a=.7, seed=0):
    q = rnd(s, 40 + seed)
    for i in range(n): t = i / (n - 1) - .5; s.line(x0 + t * spread[0], y0, x1 + t * spread[1], y1, c, a * q.uniform(.4, 1))


def specks(s, n, cols, y0=20, y1=150, seed=0):
    q = rnd(s, 60 + seed)
    for i in range(n): s.px(q.uniform(0, W), q.uniform(y0, y1), q.choice(cols), q.uniform(.5, 1))


def bolt(s, x, y0, y1, c='#c8e0ff', seed=0):
    q = rnd(s, 70 + seed)

    def fork(px, y, end, w, d):
        while y < end:
            L = q.uniform(5, 13); nx = px + d * q.uniform(-4, 9) * w ** .5; d = -d if q.random() < .6 else d
            if w > .9: s.line(px + 1, y, nx + 1, y + L, c, .8)
            s.line(px, y, nx, y + L, '#ffffff', 1 if w > .9 else .75 * w); w > .9 and q.random() < .35 and fork(nx, y + L, y + L + q.uniform(14, 40), .7, q.choice((-1, 1)) * 1.6); px, y = nx, y + L
    fork(x, y0, y1, 1, 1)
    s.glow(x, (y0 + y1) / 2, (y1 - y0) * .8, c, .5)
