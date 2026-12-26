"""Bodies, heads and gear built on the sculptor. f = -1 faces left, +1 faces right."""
import math
from sculpt import Canvas, Mat, M, mat, ramp, _hex

POSES = ('idle', 'breath', 'strike', 'hurt')


def rot(dx, dy, a):
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
    return dx * c - dy * s, dx * s + dy * c


class Dir:
    """A direction in the sprite plane: 0 forward, 90 up."""
    def __init__(s, f, a):
        s.x, s.y = f * math.cos(math.radians(a)), -math.sin(math.radians(a)); s.f = f

    def at(s, p, along, side=0):
        return p[0] + s.x * along - s.y * side * s.f, p[1] + s.y * along + s.x * side * s.f


# ---------------------------------------------------------------- weapons
def sword(c, p, f, a, L=24, w=2.0, z=12, blade='steel', hilt='gold', grip='darkleather', glow=None, curve=0, serr=False):
    d = Dir(f, a)
    c.limb([(*d.at(p, -4), 1.2, z), (*d.at(p, 2), 1.2, z)], grip)
    c.ball(*d.at(p, -5), 1.6, 1.6, hilt, z)
    c.limb([(*d.at(p, 2.5, -w - 2), 1.2, z + 1), (*d.at(p, 2.5, w + 2), 1.2, z + 1)], hilt)
    n = 5; up, dn = [], []
    for i in range(n + 1):
        t = i / n; k = curve * math.sin(t * math.pi * 0.5) ** 2
        ww = w * (1 - 0.12 * t) * (1 + (0.35 if curve and t > .5 else 0))
        up.append(d.at(p, 3 + (L - 4) * t, -ww + k)); dn.append(d.at(p, 3 + (L - 4) * t, ww + k))
    tip = d.at(p, L + 2, curve)
    c.poly(up + [tip] + dn[::-1], blade, z, bevel=w * 0.9)
    if glow: 
        for i in (0.3, 0.6, 0.9): c.glow(*d.at(p, L * i), 6, glow, 0.5)


def dagger(c, p, f, a, L=11, **k): sword(c, p, f, a, L=L, w=1.5, **k)


def axe(c, p, f, a, L=24, z=12, head='steel', haft='wood', double=False, size=1.0, back=8):
    d = Dir(f, a)
    c.limb([(*d.at(p, -back), 1.2, z), (*d.at(p, L), 1.2, z)], haft)
    s = size
    for sd in ((1, -1) if double else (1,)):
        c.poly([d.at(p, L - 8 * s, 0.6 * sd), d.at(p, L - 11 * s, 7 * s * sd), d.at(p, L - 5 * s, 9 * s * sd), d.at(p, L + 1 * s, 7 * s * sd), d.at(p, L - 1.5 * s, 0.6 * sd)], head, z + 2, bevel=2.2)
    if not double: c.poly([d.at(p, L - 6 * s, -0.5), d.at(p, L - 5 * s, -4 * s), d.at(p, L - 3 * s, -0.5)], head, z + 2)


def mace(c, p, f, a, L=20, z=12, head='iron', haft='wood', r=4.2, spikes=6, back=5):
    d = Dir(f, a)
    c.limb([(*d.at(p, -back), 1.3, z), (*d.at(p, L), 1.3, z)], haft)
    h = d.at(p, L + r * .5)
    for i in range(spikes):
        t = i * 360 / spikes + 15; x, y = rot(r + 2.2, 0, t); u, v = rot(r * .6, 1.6, t); u2, v2 = rot(r * .6, -1.6, t)
        c.poly([(h[0] + x, h[1] + y), (h[0] + u, h[1] + v), (h[0] + u2, h[1] + v2)], head, z + 1)
    c.ball(*h, r, r, head, z + 1)


def hammer(c, p, f, a, L=24, z=12, head='steel', haft='wood', w=5, h=8, back=8, core=None):
    d = Dir(f, a)
    c.limb([(*d.at(p, -back), 1.4, z), (*d.at(p, L), 1.4, z)], haft)
    c.poly([d.at(p, L - w, -h), d.at(p, L + w, -h), d.at(p, L + w, h), d.at(p, L - w, h)], head, z + 3, bevel=2.2)
    if core: c.glow(*d.at(p, L), w + 5, core, .7)


def staff(c, p, f, a=88, up=26, down=26, z=11, wood='darkwood', orb=None, orbr=3.2, top=None):
    d = Dir(f, a)
    c.limb([(*d.at(p, -down), 1.3, z), (*d.at(p, up), 1.5, z)], wood)
    t = d.at(p, up + orbr)
    if top == 'crook': c.limb([(*d.at(p, up), 1.5, z), (*d.at(p, up + 5, -1), 1.5, z), (*d.at(p, up + 8, 3), 1.4, z), (*d.at(p, up + 5, 6), 1.2, z)], wood)
    if top == 'claw':
        for s in (-1, 1): c.limb([(*d.at(p, up), 1.4, z), (*d.at(p, up + 3, 4 * s), 1.2, z), (*d.at(p, up + 8, 3 * s), 0.8, z)], wood)
    if top == 'skull':
        c.ball(t[0], t[1], 4, 4, 'bone', z); c.px(t[0] - 2, t[1], '#1a0d10'); c.px(t[0] + 1, t[1], '#1a0d10')
    if orb:
        c.ball(*t, orbr, orbr, Mat(orb, spec=.9, glow=True, dither=.2), z + 1); c.glow(*t, orbr * 3.2, orb, .75)
    return t


def spear(c, p, f, a, up=26, down=16, z=11, wood='wood', tip='steel', head=8, w=2.4, barbs=False):
    d = Dir(f, a)
    c.limb([(*d.at(p, -down), 1.1, z), (*d.at(p, up), 1.1, z)], wood)
    c.poly([d.at(p, up - 1, -w), d.at(p, up + head, 0), d.at(p, up - 1, w), d.at(p, up - 3, 0)], tip, z + 1, bevel=1.6)
    if barbs:
        for s in (-1, 1): c.poly([d.at(p, up - 1, s), d.at(p, up + 5, s * 5), d.at(p, up + 1, s * 3)], tip, z + 1)


def bow(c, p, f, r=17, z=11, wood='wood', drawn=0.0, arrow=True, string='#d8cba8'):
    pts = []
    for i in range(9):
        t = -1 + i / 4; pts.append((p[0] + f * (3.2 - 8.5 * t * t + (2.5 if abs(t) > .95 else 0)), p[1] + t * r, 1.6 - .6 * abs(t), z))
    c.limb(pts, wood)
    a, b = pts[0], pts[-1]; q = (p[0] - f * (5 + 10 * drawn), p[1])
    c.line(round(a[0]), round(a[1]), round(q[0]), round(q[1]), string); c.line(round(q[0]), round(q[1]), round(b[0]), round(b[1]), string)
    if arrow:
        c.limb([(q[0], q[1], .7, z + 3), (p[0] + f * 13, p[1], .7, z + 3)], 'wood')
        c.poly([(p[0] + f * 12, p[1] - 2.2), (p[0] + f * 18, p[1]), (p[0] + f * 12, p[1] + 2.2)], 'steel', z + 3)


def crossbow(c, p, f, a=0, z=12, wood='darkwood'):
    d = Dir(f, a)
    c.limb([(*d.at(p, -7), 2, z), (*d.at(p, 12), 1.5, z)], wood)
    c.limb([(*d.at(p, 6, -9), 1, z + 1), (*d.at(p, 11, -4), 1.4, z + 1), (*d.at(p, 12, 0), 1.6, z + 1), (*d.at(p, 11, 4), 1.4, z + 1), (*d.at(p, 6, 9), 1, z + 1)], 'steel')
    c.limb([(*d.at(p, 0, 1.5), .7, z + 3), (*d.at(p, 16, 1.5), .7, z + 3)], 'bone')


def shield(c, p, kind='round', r=9, z=15, face='wood', rim='iron', boss='gold', f=-1, emblem=None):
    x, y = p
    if kind == 'round':
        c.ball(x, y, r, r, rim, z, rz=3); c.ball(x, y, r - 2, r - 2, face, z + 1.2, rz=3); c.ball(x, y, 2.4, 2.4, boss, z + 4, rz=2)
    elif kind == 'kite':
        o = [(x - r, y - r * 1.15), (x, y - r * 1.35), (x + r, y - r * 1.15), (x + r * .92, y + r * .3), (x, y + r * 1.6), (x - r * .92, y + r * .3)]
        c.poly(o, rim, z, bevel=2, dome=.5)
        c.poly([(x + (a - x) * .74, y + (b - y) * .78) for a, b in o], face, z + 2, bevel=1.2, dome=.5)
    elif kind == 'tower':
        o = [(x - r * .8, y - r * 1.5), (x + r * .8, y - r * 1.5), (x + r * .8, y + r * 1.5), (x - r * .8, y + r * 1.5)]
        c.poly(o, rim, z, bevel=2, dome=.4); c.poly([(x + (a - x) * .74, y + (b - y) * .86) for a, b in o], face, z + 2, bevel=1.2, dome=.4)
    if emblem: c.art(x - len(emblem[0][0]) / 2, y - len(emblem[0]) / 2, emblem[0], emblem[1])


def lantern(c, p, color='#ffb347', z=14, r=3):
    x, y = p
    c.line(x, y, x, y + 3, '#2a1c18'); c.poly([(x - r, y + 3), (x + r, y + 3), (x + r, y + 10), (x - r, y + 10)], 'iron', z)
    c.ball(x, y + 6.5, r - .8, 2.6, Mat(color, glow=True, dither=.1), z + 3); c.glow(x, y + 6.5, 11, color, .7)


def book(c, p, cover='red', f=-1, z=14, open_=False):
    x, y = p
    if open_:
        c.poly([(x - 7, y - 4), (x, y - 2), (x + 7, y - 4), (x + 7, y + 3), (x, y + 5), (x - 7, y + 3)], cover, z); c.poly([(x - 6, y - 5), (x, y - 3), (x + 6, y - 5), (x + 6, y + 1), (x, y + 3), (x - 6, y + 1)], 'bone', z + 2)
        c.line(x, y - 3, x, y + 2, '#6b5238')
    else:
        c.poly([(x - 4, y - 5), (x + 4, y - 5), (x + 4, y + 5), (x - 4, y + 5)], cover, z, bevel=1.4); c.poly([(x + 3, y - 4), (x + 5, y - 4), (x + 5, y + 5), (x + 3, y + 5)], 'bone', z - 1)
        c.ball(x, y, 1.6, 1.6, 'gold', z + 1)


# ---------------------------------------------------------------- faces
INK = '#1a0d10'


def eyes(c, x, y, f, color='#e8b23a', gap=5, w=2, glow=0.0, brow=None, white=None):
    """Two eyes in three-quarter view: the far one sits nearer the edge."""
    for ex in (x + f * 1 - (0 if f > 0 else w - 1), x + f * (1 + gap) - (0 if f > 0 else w - 1)):
        for i in range(w): c.px(ex + i, y, color)
        if white: c.px(ex + (0 if f > 0 else w - 1), y, white)
        if brow:
            for i in range(w + 1): c.px(ex + i - (0 if f > 0 else 1), y - 1, brow)
        if glow: c.glow(ex + w / 2, y + .5, 4.5, color, glow)


def human_face(c, x, y, f, skin='skin', eye='#6a4a2a', brow='#3a2218', beard=None, mouth='#7a3a30', scar=False, old=False):
    r = mat(skin).ramp
    c.ball(x + f * 5.6, y + 1.6, 1.6, 1.9, skin, 12.5, rz=1.5)
    eyes(c, x, y - .6, f, eye, gap=4, brow=brow, white='#e8dcc4')
    c.px(x + f * 3.4, y + 4, mouth); c.px(x + f * 2.4, y + 4, mouth); c.px(x + f * 4.4, y + 4, mouth)
    if beard:
        c.ball(x + f * 2.6, y + 5.6, 4.6, 4.2, beard, 11, rz=3); c.ball(x + f * 3.6, y + 3, 3.4, 1.3, beard, 12.6, rz=1.4); c.px(x + f * 3.4, y + 4.4, mouth)
    if scar: c.line(x + f * 1, y - 2, x + f * 2, y + 2, '#e0a590')
    if old: c.px(x + f * 1, y + 1, tuple(r[1].astype(int))); c.px(x + f * 5, y + 1, tuple(r[1].astype(int)))


# ---------------------------------------------------------------- humanoid
ARMS = {  # elbow and hand offsets from the shoulder, forward positive
    'low': ((2, 9), (5, 17)), 'ready': ((4, 8), (13, 9)), 'high': ((6, 3), (12, -7)), 'fwd': ((8, 5), (17, 1)),
    'grip': ((3, 9), (11, 11)), 'claw': ((6, 8), (13, 12)), 'hang': ((-1, 10), (3, 20)), 'cast': ((8, 4), (16, -3)),
    'guard': ((4, 8), (10, 9)), 'back': ((-6, 7), (-9, 15)), 'aim': ((8, 1), (18, -1)), 'draw': ((-5, 2), (5, 0)), 'hip': ((-5, 7), (0, 13)),
    'over': ((0, -8), (4, -17)), 'cross': ((6, 8), (0, 12)), 'thrust': ((10, 3), (21, 2)), 'swing': ((9, 7), (18, 11)), 'down': ((4, 9), (8, 19)),
}


class Fig:
    """A posed humanoid. Build parts in any order; depth sorts them."""

    def __init__(s, c, cx, gy, H=62, f=-1, pose='idle', w=1.0, lean=0.0, hunch=0.0, stance=1.0, head=1.0, legs=1.0, strike=1.0):
        s.c, s.f, s.pose, s.H, s.w, s.k = c, f, pose, H, w, H / 62
        k = s.k
        br = 1 if pose == 'breath' else 0
        st, hu = pose == 'strike', pose == 'hurt'
        s.st, s.hu = st, hu
        lx = lean + (7 * strike if st else -5 if hu else 0)
        hipdx = 3 * strike if st else -2 if hu else 0
        s.gy, s.cx = gy, cx
        legh = 26 * k * legs
        s.hip = (cx + f * hipdx * k, gy - legh + (1.5 * k if st else 0))
        s.chest = (s.hip[0] + f * (lx * .75 + hunch * 5) * k, s.hip[1] - (14.5 - hunch * 3) * k + br)
        s.neck = (s.chest[0] + f * (hunch * 4 + lx * .15) * k, s.chest[1] - (6.5 - hunch * 2.5) * k)
        s.head = (s.neck[0] + f * (1.2 + hunch * 5 + lx * .2) * k, s.neck[1] - (6.6 - hunch * 3) * k * (0.6 + .4 * head))
        s.hr = 6.4 * k * head
        if not hasattr(c, 'face'): c.face = (s.head[0] + c.ox, s.head[1] + c.oy, s.hr)
        sp = 5.2 * stance * k
        s.foot_b = (cx - f * (sp + (5 * strike if st else 0)) * 1.0, gy)
        s.foot_f = (cx + f * (sp + (6 * strike if st else 0)), gy)
        s.sh_b = (s.chest[0] - f * 5.5 * k * w * .4 + f * 5 * k * w * .5, s.chest[1] - 2.5 * k)
        s.sh_f = (s.chest[0] - f * 4.6 * k * w, s.chest[1] - 2 * k)

    # legs ------------------------------------------------------------
    def legs(s, m='darkleather', boot='leather', r=3.4, digi=False, knee=None, bootr=1.0, claws=None, bare=False):
        c, k, f = s.c, s.k * (.75 + .25 * s.w), s.f
        for foot, z, off in ((s.foot_b, -4, -1.6), (s.foot_f, 3, 2.2)):
            h = (s.hip[0] + f * off * k * (1 if z > 0 else 1.4), s.hip[1])
            my = (h[1] + foot[1]) / 2
            if digi:
                kn = (foot[0] + f * 3.5 * k, my - 1 * k); an = (foot[0] - f * 3.4 * k, foot[1] - 6.5 * k)
                c.limb([(*h, (r + 1.4) * k, z), (*kn, r * .95 * k, z + 1), (*an, r * .6 * k, z), (foot[0], foot[1] - 1.6 * k, r * .55 * k, z)], m)
            else:
                kn = (foot[0] * .6 + h[0] * .4 + f * 2.2 * k, my)
                c.limb([(*h, (r + 1) * k, z), (*kn, r * k, z + 1), (foot[0], foot[1] - 5 * k, r * .78 * k, z)], m)
            if knee: c.ball(*kn, (r + .5) * k, (r + .3) * k, knee, z + 2, rz=r * k)
            if boot and not bare:
                b = bootr
                c.limb([(foot[0] - f * .3 * k, foot[1] - 7 * k * b, r * .98 * k, z + 1), (foot[0] - f * .3 * k, foot[1] - 2.4 * k, r * .9 * k, z + 1)], boot)
                c.ball(foot[0] + f * 1.9 * k, foot[1] - 1.8 * k, 4.4 * k, 2.2 * k, boot, z + 2, cut=lambda X, Y: Y < s.gy + .1)
            else:
                c.ball(foot[0] + f * 2 * k, foot[1] - 1.4 * k, 4.2 * k, 1.9 * k, m, z + 2, cut=lambda X, Y: Y < s.gy + .1)
            if claws:
                for i in range(3): c.px(foot[0] + f * (3 + i * 1.6) * k, s.gy - 1, claws)

    def torso(s, m='linen', belly=1.0, chest=1.0, z=0, low=0):
        c, k, w = s.c, s.k, s.w
        c.limb([(s.hip[0], s.hip[1] + low * k, 6.2 * k * w * belly, z - 1), ((s.hip[0] * .5 + s.chest[0] * .5), (s.hip[1] + s.chest[1]) / 2, 6.6 * k * w * (belly * .6 + chest * .4), z), (*s.chest, 8.3 * k * w * chest, z)], m, flat=.85)
        return s

    def plate(s, m='steel', trim=None, z=3):
        c, k, w, f = s.c, s.k, s.w, s.f
        x, y = s.chest
        c.ball(x + f * .8 * k, y + .8 * k, 8.8 * k * w, 8.6 * k, m, z, rz=6 * k)
        hx, hy = s.hip
        for i in range(3):
            t = i / 3
            c.limb([(hx + (x - hx) * (.55 - t * .55) - 5.4 * k * w, hy + (y - hy) * (.52 - t * .5), 2.5 * k, z), (hx + (x - hx) * (.55 - t * .55) + 5.4 * k * w, hy + (y - hy) * (.52 - t * .5), 2.5 * k, z)], m)
        if trim: c.limb([(x - 6 * k * w, y - 5.6 * k, 1.1 * k, z + 4), (x + f * 1 * k, y - 3.8 * k, 1.1 * k, z + 6), (x + 6 * k * w, y - 5.6 * k, 1.1 * k, z + 4)], trim)
        return s

    def skirt(s, m, L=12, flare=1.35, z=1, folds=3, hem=0, seed=0):
        k, w = s.k, s.w; x, y = s.hip
        s.c.robe([(y - 2 * k, x - 6.3 * k * w, x + 6.3 * k * w), (y + L * k, x - 6.3 * k * w * flare, x + 6.3 * k * w * flare)], m, z, depth=5 * k, folds=folds, hem=hem, seed=seed); return s

    def robe(s, m, flare=1.5, z=1, folds=3.2, hem=0, seed=0, to=0, sleeve=None, waist=.92, drag=0):
        c, k, w, f = s.c, s.k, s.w, s.f
        x, y = s.chest; hx, hy = s.hip; b = s.gy - to * k
        sw = -f * (4 if s.st else -3 if s.hu else drag) * k
        cw = 8.4 * k * w
        c.robe([(y - 5 * k, x - cw * .72, x + cw * .72), (y - 1 * k, x - cw, x + cw), (hy - 3 * k, hx - cw * waist, hx + cw * waist), (b, s.cx - cw * flare, s.cx + cw * flare)], m, z, depth=7 * k, folds=folds, hem=hem, seed=seed, sway=sw)
        return s

    def cape(s, m, L=None, flare=1.7, z=-10, hem=1.2, folds=3.5, seed=0, sway=None):
        k, w, f = s.k, s.w, s.f; x, y = s.chest; b = s.gy - 3 * k if L is None else y + L * k
        sw = (-f * (9 if s.st else -1 if s.hu else 3) * k) if sway is None else -f * sway * k
        s.c.robe([(y - 7 * k, x - 6 * k * w - f * 2 * k, x + 6 * k * w - f * 2 * k), (y + 2 * k, x - 9.5 * k * w - f * 2 * k, x + 9.5 * k * w - f * 2 * k), (b, x - 9.5 * k * w * flare - f * 3 * k, x + 9.5 * k * w * flare - f * 3 * k)], m, z, depth=4, folds=folds, hem=hem, seed=seed, sway=sw); return s

    def belt(s, m='darkleather', buckle='gold', z=8, y=0, r=1.7):
        k, w = s.k, s.w; x, yy = s.hip; yy += (y - 2) * k
        s.c.limb([(x - 6.6 * k * w, yy, r * k, z - 3), (x, yy + .8 * k, r * k, z), (x + 6.6 * k * w, yy, r * k, z - 3)], m)
        if buckle: s.c.ball(x + s.f * 1.5 * k, yy + .8 * k, 2 * k, 1.9 * k, buckle, z + 1)
        return s

    def sash(s, m, z=8):
        k = s.k; x, y = s.chest; hx, hy = s.hip
        s.c.limb([(x - s.f * 6 * k, y - 5 * k, 1.6 * k, z), (hx + s.f * 5.5 * k, hy - 3 * k, 1.8 * k, z)], m); return s

    def hand_at(s, which, pose):
        k, f = s.k, s.f; sh = s.sh_f if which == 'f' else s.sh_b
        (ex, ey), (hx, hy) = ARMS[pose] if isinstance(pose, str) else pose
        return sh, (sh[0] + f * ex * k, sh[1] + ey * k), (sh[0] + f * hx * k, sh[1] + hy * k)

    def arm(s, which='f', pose='low', m='skin', sleeve=None, glove=None, r=2.7, z=None, pad=None, padr=4.6, cuff=None, hand=None, claws=None, strike=None, hurt=None, wide=0):
        """which: 'f' is the near arm, 'b' the far one. Returns the hand position."""
        if s.st and strike: pose = strike
        if s.hu: pose = hurt or pose
        z = z if z is not None else (9 if which == 'f' else -7)
        c, k = s.c, s.k
        sh, el, ha = s.hand_at(which, pose)
        c.limb([(*sh, (r + .8) * k, z), (*el, r * k, z + 1), (*ha, r * .8 * k, z + 1)], sleeve or m)
        if wide: c.robe([(el[1] - 2 * k, min(el[0], ha[0]) - 1 * k, max(el[0], ha[0]) + 1.5 * k), (max(el[1], ha[1]) + wide * k, min(el[0], ha[0]) - 1.5 * k, max(el[0], ha[0]) + 3 * k)], sleeve or m, z - 1, depth=3, folds=2, hem=.6)
        if cuff: c.limb([(el[0] * .55 + ha[0] * .45, el[1] * .55 + ha[1] * .45, (r + .5) * k, z + 1.5), (el[0] * .15 + ha[0] * .85, el[1] * .15 + ha[1] * .85, (r + .2) * k, z + 1.5)], cuff)
        c.ball(*ha, 2.7 * k, 2.6 * k, glove or hand or m, z + 2.5)
        if claws:
            for i in (-1, 0, 1):
                a = Dir(s.f, -35 + i * 28); p = a.at(ha, 2 * k); q = a.at(ha, 7 * k)
                c.limb([(*p, 1.1 * k, z + 3), (*q, .45 * k, z + 3)], claws)
        if pad: c.ball(sh[0], sh[1] - .6 * k, padr * k, padr * .88 * k, pad, z + 2, rz=padr * .8 * k)
        return ha

    # heads -----------------------------------------------------------
    def skull(s, m='skin', jaw=1.0, z=6, rx=1.0, ry=1.0, neck=True, nm=None):
        c, k, f, r = s.c, s.k, s.f, s.hr; x, y = s.head
        if neck: c.limb([(*s.neck, 3.2 * k * s.w ** .5, 1), (x - f * .6 * k, y + 2 * k, 3 * k * s.w ** .5, 3)], nm or m)
        c.ball(x, y - .4 * k, r * rx, r * 1.02 * ry, m, z, rz=5 * k)
        c.ball(x + f * r * .30, y + r * .55, r * .70 * jaw, r * .56, m, z + .8, rz=4.4 * k)
        return s

    def hood(s, m, face=None, void=True, z=8, peak=0, eye=None, glow=.9, drape=True):
        c, k, f, r = s.c, s.k, s.f, s.hr; x, y = s.head
        c.ball(x - f * r * .18, y - r * .10, r * 1.30, r * 1.34, m, z - 5, rz=7 * k)
        if peak: c.poly([(x - f * r * 1.1, y - r * .4), (x - f * (r + peak * .7 * k), y - r * .9 - peak * k), (x + f * r * .3, y - r * 1.28)], m, z - 3, dome=.6)
        if drape: c.robe([(y + r * .3, x - f * r * .18 - r * 1.25, x - f * r * .18 + r * 1.25), (y + r * 1.75, x - f * r * .3 - r * 1.7, x - f * r * .3 + r * 1.55)], m, z - 4, depth=6 * k, folds=2.4, hem=.5)
        if void: c.ball(x + f * r * .36, y + r * .10, r * .74, r * .88, Mat('#120c14', dither=0, ramp_=[(10, 6, 12)] * 3 + [(16, 10, 18)] * 2 + [(24, 15, 24)] * 2), z + 3.5, rz=.6)
        if eye: eyes(c, x - f * .2, round(y - .2), f, eye, gap=max(3, round(r * .62)), glow=glow)
        return s

    def helm(s, m='steel', kind='great', trim=None, plume=None, z=8, eye=None):
        c, k, f, r = s.c, s.k, s.f, s.hr; x, y = s.head
        if plume:
            c.limb([(x - f * 1 * k, y - r * 1.3, 2.0 * k, z), (x - f * 5 * k, y - r * 1.9, 2.8 * k, z), (x - f * 10 * k, y - r * 1.5, 2.6 * k, z), (x - f * 13 * k, y - r * .4, 1.4 * k, z)], plume)
        if kind == 'great':
            c.ball(x, y - .5 * k, r * 1.16, r * 1.22, m, z, rz=6 * k)
            c.poly([(x + f * r * .15, y - r * .35), (x + f * r * 1.28, y - r * .15), (x + f * r * 1.05, y + r * 1.02), (x + f * r * .2, y + r * 1.1)], m, z + 6, bevel=2, tilt=(f * .25, -.05))
            for i in range(int(r * 1.0)): c.px(x + f * (r * .22 + i), y - 1, '#120a0e')
            if eye: eyes(c, x + f * .6, y - 1, f, eye, gap=3, glow=.7)
            for i in range(3): c.px(x + f * (r * .5 + i * 1.7), y + r * .55, '#1c1216')
            c.limb([(x - r * 1.05, y + r * .95, 1.5 * k, z + 1), (x + r * 1.05, y + r * .95, 1.5 * k, z + 1)], trim or m)
        elif kind == 'cap':
            c.ball(x, y - r * .28, r * 1.14, r * 1.0, m, z, rz=6 * k, cut=lambda X, Y: Y < y - r * .12)
            c.limb([(x - r * 1.15, y - r * .15, 1.3 * k, z + 3), (x + r * 1.15, y - r * .15, 1.3 * k, z + 3)], trim or m)
        elif kind == 'nasal':
            c.ball(x, y - r * .28, r * 1.14, r * 1.12, m, z, rz=6 * k, cut=lambda X, Y: Y < y - r * .1)
            c.limb([(x - r * 1.12, y - r * .15, 1.2 * k, z + 3), (x + r * 1.12, y - r * .15, 1.2 * k, z + 3)], trim or m); c.limb([(x + f * r * .62, y - r * .2, 1.1 * k, z + 6), (x + f * r * .75, y + r * .4, 1 * k, z + 6)], trim or m)
            c.robe([(y - r * .1, x - f * r * .55 - r * .7, x - f * r * .55 + r * .5), (y + r * 1.3, x - f * r * .6 - r * .8, x - f * r * .6 + r * .5)], Mat('#6c7484', tex='chain', dither=.2), z + 1, depth=3, folds=1)
        elif kind == 'horned':
            s.helm(m, 'nasal', trim, None, z)
            for sd in (-1, 1): c.limb([(x + sd * r * .9, y - r * .6, 2 * k, z + (2 if sd == -f else -2)), (x + sd * r * 1.75, y - r * 1.0, 1.5 * k, z), (x + sd * r * 1.9, y - r * 1.9, .6 * k, z)], 'bone')
        return s

    def hair(s, m, long=0, z=7, wild=0):
        c, k, f, r = s.c, s.k, s.f, s.hr; x, y = s.head
        c.ball(x - f * r * .25, y - r * .35, r * 1.12, r * 1.0, m, z, rz=5.5 * k, cut=lambda X, Y: (Y < y - r * .35) | ((X - x) * f < -r * .15))
        if long: c.robe([(y - r * .5, x - f * r * .7 - r * .6, x - f * r * .7 + r * .55), (y + long * k, x - f * r * .9 - r * .8, x - f * r * .9 + r * .6)], m, z - 3, depth=3, folds=2.6, hem=1.2)
        for i in range(wild):
            a = 100 + i * (150 / max(1, wild - 1)); p = Dir(f, a)
            c.poly([p.at((x, y - r * .3), r * .7, -2.2 * k), p.at((x, y - r * .3), r * 1.7), p.at((x, y - r * .3), r * .7, 2.2 * k)], m, z)
        return s

    def horns(s, m='bone', L=8, out=.8, curl=0, z=4, r=1.9, up=1.0):
        c, k, f, hr = s.c, s.k, s.f, s.hr; x, y = s.head
        for sd, zz in ((-f, z + 6), (f, z - 1)):
            bx = x + sd * hr * .62
            c.limb([(bx, y - hr * .75, r * k, zz), (bx + sd * L * out * k * .7, y - hr * .8 - L * .6 * up * k, r * .8 * k, zz), (bx + sd * L * (out - curl) * k, y - hr * .8 - L * 1.25 * up * k, .5 * k, zz)], m)
        return s

    def ears(s, m, L=8, up=.3, z=5):
        c, k, f, r = s.c, s.k, s.f, s.hr; x, y = s.head
        for sd, zz in ((-f, z + 4), (f, z - 6)):
            c.poly([(x + sd * r * .7, y - r * .45), (x + sd * (r * .8 + L * k), y - r * .2 - L * up * k), (x + sd * r * .8, y + r * .45)], m, zz, bevel=1.6, tilt=(sd * .2, 0))
        return s
