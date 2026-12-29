"""python tools/art/icons.py [--sheet out.png]: 24 px icons, packed in one atlas for the game."""
import sys, json, math, pathlib
sys.path.insert(0, 'tools/art')
from sculpt import *
from PIL import Image
N = 24; I = {}
G = lambda c: Mat(c, spec=.6, gloss=14, dither=.2)
RED, BLUE, GRN, VIO, YEL, ICE = (G(c) for c in ('#c0282c', '#3a72c0', '#4e9a3a', '#8a4ac0', '#e0a02c', '#8ad0ea'))
FLAME, HOT = Mat('#e8641e', spec=0, dither=.3), Mat('#ffd060', spec=0, dither=.2)
SOUL = Mat('#8ae0e8', spec=.2, dither=.2); DARK = Mat('#1c1620', dither=.1)


def icon(*names):
    def w(fn):
        for n in names: I[n] = fn
        return fn
    return w


def blade(c, x0, y0, x1, y1, w=1.7, m='steel', grip='leather', guard=4, gm='gold', z=0):
    """Hilt at x0,y0, tip at x1,y1."""
    L = math.hypot(x1 - x0, y1 - y0); u, v = (x1 - x0) / L, (y1 - y0) / L; gx, gy = x0 + u * 5, y0 + v * 5; c.limb([(x0, y0, 1.1, z), (gx, gy, 1.1, z)], grip); c.ball(x0, y0, 1.6, 1.6, gm, z + 1)
    c.poly([(gx - v * w, gy + u * w), (gx + v * w, gy - u * w), (x1 + v * w * .7 - u * 2.5, y1 - u * w * .7 - v * 2.5), (x1, y1), (x1 - v * w * .7 - u * 2.5, y1 + u * w * .7 - v * 2.5)], m, z + 1, bevel=1.2)
    guard and c.limb([(gx - v * guard, gy + u * guard, 1.1, z + 3), (gx + v * guard, gy - u * guard, 1.1, z + 3)], gm)


def haft(c, x0, y0, x1, y1, m='wood', r=1.2, z=0): c.limb([(x0, y0, r, z), (x1, y1, r, z)], m)


def flame(c, x, y, k=1., a=FLAME, b=HOT, z=2):
    c.poly([(x - 4.6 * k, y), (x - 5 * k, y - 5 * k), (x - 2.6 * k, y - 8 * k), (x - 2 * k, y - 12 * k), (x + 1.6 * k, y - 9 * k), (x + 2.6 * k, y - 10.6 * k), (x + 5 * k, y - 5 * k), (x + 4.4 * k, y)], a, z, bevel=1.6, dome=.5); c.poly([(x - 2.4 * k, y), (x - 2.4 * k, y - 3 * k), (x - .2 * k, y - 6.4 * k), (x + 2.4 * k, y - 3 * k), (x + 2.2 * k, y)], b, z + 3, bevel=1, dome=.4)


def skull(c, x, y, r, m='bone', eye='#1a1016', z=4):
    c.ball(x, y - r * .2, r, r * .92, m, z); c.poly([(x - r * .55, y + r * .4), (x + r * .55, y + r * .4), (x + r * .45, y + r * 1.1), (x - r * .45, y + r * 1.1)], m, z + 1, bevel=1)
    for d in (-1, 1): c.ball(x + d * r * .42, y + r * .02, r * .27, r * .3, Mat(eye, dither=0), z + r + 1)
    c.px(x, y + r * .45, '#1a1016'); [c.px(x + d * r * .22, y + r * .98, '#1a1016') for d in (-1, 1)]


def heart(c, x, y, r, m=None): m = m or RED; [c.ball(x + d * r * .46, y - r * .3, r * .56, r * .56, m, 2) for d in (-1, 1)]; c.poly([(x - r * .98, y - r * .12), (x + r * .98, y - r * .12), (x, y + r * .98)], m, 2, bevel=2.4, dome=.8)


def shieldp(c, x, y, r, m='steel', e='gold', z=0):
    P = lambda k: [(x - r * k, y - r * k), (x, y - r * 1.12 * k), (x + r * k, y - r * k), (x + r * .9 * k, y + r * .2 * k), (x, y + r * 1.2 * k), (x - r * .9 * k, y + r * .2 * k)]
    c.poly(P(1), e, z, bevel=1.4); c.poly(P(.76), m, z + 2, bevel=1.6, dome=.5)


def star(c, x, y, r, m, z=4, n=5, k=.45): c.poly([(x + (r if i % 2 == 0 else r * k) * math.sin(i * math.pi / n), y - (r if i % 2 == 0 else r * k) * math.cos(i * math.pi / n)) for i in range(2 * n)], m, z, bevel=1.4, dome=.4)


def arrowup(c, x, y, m, z=6): c.poly([(x, y - 5), (x + 5, y), (x + 2, y), (x + 2, y + 5), (x - 2, y + 5), (x - 2, y), (x - 5, y)], m, z, bevel=1)


def bolt(c, x, y, m=None, k=1., z=4): c.poly([(x + 1 * k, y - 9 * k), (x - 5 * k, y + 1 * k), (x - 1 * k, y + 1 * k), (x - 3 * k, y + 9 * k), (x + 5 * k, y - 2 * k), (x + 1 * k, y - 2 * k), (x + 4 * k, y - 9 * k)], m or YEL, z, bevel=1.3)


def drop(c, x, y, r, m, z=3): c.ball(x, y + r * .3, r * .8, r * .8, m, z); c.poly([(x - r * .72, y), (x, y - r * 1.3), (x + r * .72, y)], m, z, bevel=1.6, dome=.7)


# ---------------------------------------------------------------- rooms
icon('combat', 'multiattack')(lambda c: (blade(c, 5, 20, 20, 4), blade(c, 19, 20, 4, 4, z=3)))


@icon('elite')
def _(c): [c.limb([(12 + d * 5, 8, 2, 2), (12 + d * 9.4, 5.6, 1.6, 2), (12 + d * 10, 1.6, .6, 2)], 'darksteel') for d in (-1, 1)]; skull(c, 12, 12, 7, 'bone', '#8a1410')


@icon('boss')
def _(c): skull(c, 12, 14, 7.4, Mat('#b8604a', dither=.3), '#ffcf4a'); c.poly([(4.4, 9), (3.4, 1.6), (8, 5), (12, .6), (16, 5), (20.6, 1.6), (19.6, 9)], 'gold', 14, bevel=1.3); c.ball(12, 6.4, 1.3, 1.3, RED, 17)


@icon('event')
def _(c): c.poly([(5, 4), (18, 3), (19, 19), (6, 20.6)], 'linen', 0, bevel=1); c.limb([(4, 4, 1.8, 2), (19, 3, 1.8, 2)], 'linen'); c.limb([(5, 20.6, 1.8, 2), (20, 19.4, 1.8, 2)], 'linen'); m = Mat('#6a2a20', dither=0); c.limb([(9.4, 9, 1, 4), (10.4, 7, 1, 4), (13, 6.8, 1, 4), (14.4, 9, 1, 4), (12.4, 11.6, 1, 4), (12.2, 13.4, 1, 4)], m); c.ball(12.3, 16.4, 1.1, 1.1, m, 4)


@icon('intel', 'spellfocus')
def _(c): c.poly([(1.6, 12), (7, 6.6), (12, 5), (17, 6.6), (22.4, 12), (17, 17.4), (12, 19), (7, 17.4)], 'gold', 0, bevel=1.4); c.poly([(4.4, 12), (8, 8.6), (12, 7.4), (16, 8.6), (19.6, 12), (16, 15.4), (12, 16.6), (8, 15.4)], 'white', 3, bevel=1.2, dome=.5); c.ball(12, 12, 3.6, 3.6, VIO, 8); c.ball(12, 12, 1.5, 1.8, DARK, 12); c.px(10.6, 10.4, '#ffffff')


@icon('rest', 'camp', 'renewal')
def _(c): c.limb([(4, 21, 1.7, 4), (19, 17.6, 1.7, 2)], 'darkwood'); c.limb([(5, 17.6, 1.7, 2), (20, 21, 1.7, 5)], 'wood'); flame(c, 12, 18, 1.24)


@icon('treasure')
def _(c): c.poly([(3, 11), (21, 11), (21, 20), (3, 20)], 'wood', 0, bevel=1.4); c.poly([(3, 11), (4.4, 5.4), (19.6, 5.4), (21, 11)], 'wood', 2, bevel=1.8, dome=.7); [c.poly([(x, 5), (x + 2.6, 5), (x + 2.6, 20), (x, 20)], 'gold', 4, bevel=.8) for x in (5, 16.4)]; c.poly([(3, 10), (21, 10), (21, 12), (3, 12)], 'gold', 5, bevel=.7); c.poly([(10, 9.4), (14, 9.4), (14, 14.6), (10, 14.6)], 'gold', 8, bevel=1); c.px(12, 12.4, '#1a1016')


@icon('shrine', 'radiant')
def _(c): [c.limb([(12 + 6 * math.cos(a), 12 + 6 * math.sin(a), 1.3, 0), (12 + (10.6 if i % 2 else 9) * math.cos(a), 12 + (10.6 if i % 2 else 9) * math.sin(a), .5, 0)], 'gold') for i, a in enumerate(j * math.pi / 6 for j in range(12))]; c.ball(12, 12, 5.4, 5.4, HOT, 3)


@icon('shop', 'economy', 'gold')
def _(c): [(c.ball(x, y, 5, 5, 'gold', z), c.ball(x, y, 3.2, 3.2, Mat('#e0ac3c', spec=.5, dither=.2), z + 3.4, rz=1.2)) for x, y, z in ((8, 15, 0), (16.6, 15.6, 3), (12.4, 8, 6))]


# ---------------------------------------------------------------- numbers
icon('hp')(lambda c: heart(c, 12, 12.4, 10)); icon('ac', 'shield')(lambda c: shieldp(c, 12, 11.4, 8.8, 'steel', 'gold'))


@icon('renown')
def _(c): c.poly([(6, 1), (10.6, 1), (13.4, 10), (9.4, 10)], 'red', 0, bevel=.8); c.poly([(18, 1), (13.4, 1), (10.6, 10), (14.6, 10)], 'red', 1, bevel=.8); c.ball(12, 15, 7, 7, 'gold', 3); star(c, 12, 15, 5, HOT, 9)


@icon('xp', 'level')
def _(c): star(c, 12, 12.6, 10.6, 'gold', 0)


@icon('soul')
def _(c): flame(c, 12, 20, 1.6, SOUL, Mat('#f0ffff', dither=.1)); c.px(10, 15, '#143040'); c.px(14, 15, '#143040')


# ---------------------------------------------------------------- weapons
icon('longsword', 'attack', 'offense')(lambda c: blade(c, 4.6, 19.6, 20.4, 3.6, 1.9)); icon('shortsword')(lambda c: blade(c, 6, 18.4, 18.4, 6, 2)); icon('dagger', 'cunning')(lambda c: blade(c, 7, 17.4, 17.6, 6.6, 1.5, 'steel', 'black', 2.8, 'iron')); icon('greatsword')(lambda c: blade(c, 3.4, 20.8, 21.6, 2.4, 2.8, guard=5)); icon('rapier', 'precision')(lambda c: (blade(c, 4.6, 19.4, 21, 3, .9, guard=0), c.ball(7.6, 16.4, 3.4, 3.4, 'gold', 0, rot=45)))


def axe(c, two=False, m='steel'):
    haft(c, 5, 21, 17, 4); c.poly([(13, 4.6), (18.4, 1.6), (22, 5.6), (22, 12), (17.6, 11)], m, 3, bevel=1.8); two and c.poly([(12, 5), (7, 2), (3.4, 6), (4, 12), (9.6, 11.6)], m, 3, bevel=1.8); c.ball(16.6, 4.6, 1.6, 1.6, 'gold', 5) if not two else c.ball(14, 8, 2, 2, 'gold', 6)


icon('battleaxe')(lambda c: axe(c)); icon('rage')(lambda c: axe(c, False, RED))


@icon('greataxe')
def _(c): haft(c, 12, 23, 12, 2, r=1.3); [c.poly([(12 + d * 1, 5), (12 + d * 7, 2), (12 + d * 10, 8.4), (12 + d * 7, 15), (12 + d * 1, 12)], 'steel', 3, bevel=2) for d in (-1, 1)]; c.ball(12, 8.6, 2, 3, 'gold', 6)


@icon('warhammer', 'bludgeon')
def _(c): haft(c, 5, 21.4, 15, 8.6); c.poly([(8.4, 5), (13.6, 1), (21.6, 9.4), (17, 14.4)], 'darksteel', 3, bevel=2); c.limb([(12.6, 8.2, 1, 6), (17.4, 5.6, 1, 6)], 'gold')


@icon('mace')
def _(c): haft(c, 5, 21, 14, 10); c.ball(16, 7.6, 5, 5, 'darksteel', 3); [c.limb([(16 + 4 * math.cos(a), 7.6 + 4 * math.sin(a), 1.4, 5), (16 + 7 * math.cos(a), 7.6 + 7 * math.sin(a), .5, 5)], 'steel') for a in (i * math.pi / 4 for i in range(8))]


@icon('flail')
def _(c): haft(c, 4, 21.6, 12, 9.4); [c.ball(12.6 + i * 1.5, 7.4 - (i % 2) * 1 + i * .3, 1.1, 1.1, 'iron', 3) for i in range(4)]; c.ball(18.4, 13, 4, 4, 'darksteel', 3); [c.limb([(18.4 + 3 * math.cos(a), 13 + 3 * math.sin(a), 1.2, 5), (18.4 + 5.6 * math.cos(a), 13 + 5.6 * math.sin(a), .4, 5)], 'steel') for a in (i * math.pi / 3 + .4 for i in range(6))]


@icon('quarterstaff')
def _(c): haft(c, 4, 21.4, 20, 3.4, r=1.6); [c.limb([(x, y, 2, 1), (x + 1.6, y - 1.8, 2, 1)], 'gold') for x, y in ((5, 20.2), (17.6, 6))]


@icon('staff', 'wand')
def _(c): haft(c, 6, 22, 15, 8.6, r=1.4); [c.limb([(14.6, 9, 1.4, 2), (12.4, 5.4, 1.1, 2), (14.6, 2.4, .8, 2)], 'wood'), c.limb([(14.6, 9, 1.4, 2), (19.6, 7.6, 1.1, 2), (20.4, 4.4, .8, 2)], 'wood')]; c.ball(16.6, 5, 2.9, 2.9, VIO, 4); c.px(15.6, 4, '#ffffff')


@icon('javelin')
def _(c): haft(c, 3, 21.6, 17, 6.6, r=1); c.poly([(15.6, 9.4), (14.4, 7.6), (21.6, 2), (17.6, 9.6)], 'steel', 2, bevel=1.2)


@icon('sickle')
def _(c): haft(c, 5, 21.6, 10, 14); c.limb([(10, 14, 1.5, 2), (16.6, 14.6, 1.8, 2), (20.4, 9.6, 1.7, 2), (18.4, 4.4, 1.4, 2), (12.4, 2.6, .5, 2)], 'steel')


def bow(c, k=1., m='wood'):
    c.limb([(6, 2.4, 1, 0), (12 + 2 * k, 4, 1.4, 1), (17 + 2 * k, 9.4, 1.7, 2), (19.4 + k * 1.6, 17.4, 1.2, 1), (21 + k * .6, 19.6, .8, 0)] if k > .9 else [(8, 4.6, 1, 0), (14, 5.6, 1.4, 1), (18.4, 10, 1.6, 2), (19.4, 16.4, 1, 0)], m)
    a, b = ((6, 2.4), (21.6, 19.6)) if k > .9 else ((8, 4.6), (19.4, 16.4)); c.limb([(*a, .5, 0), (*b, .5, 0)], 'white'); c.limb([(4, 21, .8, 4), (17, 8, .8, 4)], 'linen'); c.poly([(15.6, 9.6), (15.6, 6.6), (20.4, 4), (18.4, 9)], 'steel', 5, bevel=1); c.poly([(2, 19.6), (5, 17.4), (6.6, 19.4), (4.4, 22.4)], 'red', 5, bevel=.8)


icon('longbow')(lambda c: bow(c)); icon('shortbow')(lambda c: bow(c, .7))


@icon('hand-crossbow')
def _(c): haft(c, 5, 20.4, 18, 6.4, 'darkwood', 1.8); c.limb([(8, 4.6, 1.2, 3), (15.6, 5.4, 1.7, 3), (19, 8.6, 1.7, 3), (20.4, 16.4, 1.2, 3)], 'steel'); c.limb([(8, 4.6, .5, 4), (11.6, 13, .5, 4), (20.4, 16.4, .5, 4)], 'white'); c.poly([(17.4, 8.6), (16, 7), (21.6, 2.4), (18.6, 8.4)], 'steel', 7, bevel=.9)


@icon('lute', 'song')
def _(c): haft(c, 12, 12, 20, 3, 'darkwood', 1.5, 4); c.limb([(18.6, 2, 1.1, 5), (22, 5, 1.1, 5)], 'wood'); c.ball(8.6, 15.4, 6.6, 6, 'wood', 0, rot=45, rz=3); c.ball(9.6, 14.4, 2, 2, DARK, 5, rz=.4); c.limb([(6, 18, .4, 6), (19, 4, .4, 6)], 'linen'); c.limb([(4.6, 16.4, .8, 5), (7.6, 19.4, .8, 5)], 'darkwood')


@icon('claws', 'wild-shape')
def _(c): c.ball(9, 16.6, 6.4, 5.4, 'fur', 0); [(c.ball(x, y, 2.6, 2.6, 'fur', 3), c.limb([(x + .6, y - 1, 1.5, 5), (x + 2.4, y - 5, 1.1, 6), (x + 5.4, y - 8, .3, 6)], 'bone')) for x, y in ((5, 11.4), (10, 9.6), (14.6, 12.4))]


@icon('fists', 'unarmed', 'flurry')
def _(c): c.limb([(5, 22, 3.6, 0), (8.6, 16, 3.8, 0)], 'linen'); c.ball(12, 11, 6.4, 6, 'skin', 1); [c.ball(8.4 + i * 3, 6.6 + abs(i - 1.4) * .5, 2, 2.6, 'skin', 5) for i in range(4)]; c.limb([(7.6, 13.4, 2, 7), (14, 12.6, 1.8, 8)], 'skin')


@icon('kama')
def _(c): [(haft(c, 12 - d * 1, 21, 12 + d * 5, 6, 'darkwood', 1.1), c.limb([(12 + d * 5, 5.6, 1.3, 3), (12 + d * 1, 3, 1.3, 3), (12 - d * 3.4, 5.4, .4, 3)], 'steel')) for d in (-1, 1)]


@icon('glaive')
def _(c): haft(c, 4, 22, 14, 10, 'darkwood'); c.poly([(12, 10.6), (14.4, 12.6), (20.4, 9.6), (21.6, 1.8), (14.6, 5.6)], 'steel', 3, bevel=1.8); c.ball(13, 11, 1.6, 1.6, 'red', 5)


# ---------------------------------------------------------------- armour
def cuirass(c, m, trim=None, bands=0, sleeves=None):
    c.poly([(5, 5), (9, 3.4), (12, 6), (15, 3.4), (19, 5), (18.4, 13), (19, 21), (5, 21), (5.6, 13)], m, 2, bevel=2.2, dome=.6); [c.ball(12 + d * 7.6, 6.6, 3.2, 3.4, sleeves or m, 4) for d in (-1, 1)]; [c.limb([(6, y, .7, 7), (18, y, .7, 7)], trim or 'iron') for y in [11 + i * 3.4 for i in range(bands)]]; trim and c.limb([(9, 4, .9, 7), (12, 6.8, .9, 8), (15, 4, .9, 7)], trim)


icon('light')(lambda c: cuirass(c, 'leather', 'darkleather', 2)); icon('padded')(lambda c: cuirass(c, 'linen', 'leather', 3)); icon('hide')(lambda c: cuirass(c, 'fur', 'bone', 0)); icon('medium')(lambda c: (cuirass(c, 'iron', 'bronze', 0), [c.ball(7 + (i % 5) * 2.5, 10 + (i // 5) * 3, 1.4, 1.5, 'steel', 8) for i in range(20)])); icon('heavy')(lambda c: (cuirass(c, 'steel', 'gold', 0, 'steel'), c.limb([(12, 8, .7, 9), (12, 20, .7, 9)], 'darksteel'), c.limb([(6, 15.4, .8, 9), (12, 17.4, .8, 9), (18, 15.4, .8, 9)], 'darksteel')))


@icon('robe')
def _(c): c.poly([(9, 3), (15, 3), (17.4, 9), (20.4, 22), (3.6, 22), (6.6, 9)], 'violet', 0, bevel=2, dome=.6); [c.poly([(12 + d * 4, 5), (12 + d * 6, 5), (12 + d * 11, 14), (12 + d * 7, 16)], 'violet', 2, bevel=1.4) for d in (-1, 1)]; c.limb([(12, 4, .8, 6), (12, 21.4, .8, 6)], 'gold'); c.limb([(7.6, 12.6, .9, 7), (16.4, 12.6, .9, 7)], 'gold')


@icon('orb', 'spells-arcane')
def _(c): c.poly([(6, 22), (8.6, 17), (15.4, 17), (18, 22)], 'gold', 0, bevel=1.4); c.ball(12, 10.4, 8, 8, BLUE, 3); c.ball(9.4, 7.4, 2, 1.6, 'white', 10); c.px(15, 13, '#c8f0ff')


@icon('helm')
def _(c): c.ball(12, 10.6, 8, 8.6, 'steel', 0, cut=lambda X, Y: Y < 14); c.poly([(4.2, 12), (10.4, 12), (10.4, 21), (5.4, 19)], 'steel', 3, bevel=1.4); c.poly([(19.8, 12), (13.6, 12), (13.6, 21), (18.6, 19)], 'steel', 3, bevel=1.4); c.poly([(5, 10.6), (19, 10.6), (19, 13.4), (13, 13.4), (13, 19), (11, 19), (11, 13.4), (5, 13.4)], DARK, 9, bevel=.1); c.limb([(12, 1.6, 1, 9), (12, 10, 1.2, 9)], 'gold')


@icon('hood')
def _(c): c.ball(12, 11.4, 8.6, 9.6, 'green', 0); c.ball(12, 14, 5.6, 7, DARK, 9.4, rz=1); c.px(10, 13, '#ffcf6a'); c.px(14, 13, '#ffcf6a'); c.poly([(3.6, 18), (20.4, 18), (22, 22.4), (2, 22.4)], 'green', 7, bevel=1.6); c.limb([(9, 21, .7, 10), (15, 21, .7, 10)], 'gold')


@icon('crown')
def _(c): c.poly([(3, 18.6), (2, 6), (7.4, 11), (12, 3), (16.6, 11), (22, 6), (21, 18.6)], 'gold', 0, bevel=1.8); c.poly([(3, 16), (21, 16), (21, 20.4), (3, 20.4)], 'gold', 3, bevel=1.2); [c.ball(x, 18, 1.5, 1.5, m, 5) for x, m in ((7, BLUE), (12, RED), (17, BLUE))]


@icon('amulet')
def _(c): c.limb([(4, 2, .8, 0), (6.4, 9, .8, 1), (12, 13, .8, 2), (17.6, 9, .8, 1), (20, 2, .8, 0)], 'gold'); c.ball(12, 16.4, 5.4, 5.4, 'gold', 2); c.ball(12, 16.4, 3.4, 3.4, GRN, 6); c.px(11, 15, '#e8ffe0')


@icon('ring')
def _(c):
    d = np.hypot(c.X - 12, (c.Y - 14.6)); k = (d - 6) / 1.9; c._put(np.abs(k) <= 1, 2 * np.sqrt(np.clip(1 - k * k, 0, 1)), (c.X - 12) / d * k, (c.Y - 14.6) / d * k, np.sqrt(np.clip(1 - k * k, 0, 1)) + .2, 'gold'); c.poly([(8, 5.6), (10, 2), (14, 2), (16, 5.6), (12, 10)], RED, 5, bevel=1.4); c.px(11, 4, '#ffe0d8')


@icon('belt')
def _(c): c.poly([(1, 8.4), (23, 8.4), (23, 15.6), (1, 15.6)], 'leather', 0, bevel=1.6); c.poly([(7.4, 6.4), (16.6, 6.4), (16.6, 17.6), (7.4, 17.6)], 'gold', 3, bevel=1.4); c.poly([(9.8, 8.8), (14.2, 8.8), (14.2, 15.2), (9.8, 15.2)], 'darkleather', 6, bevel=.6); c.limb([(12, 12, .8, 9), (17.4, 12, .8, 9)], 'gold')


@icon('boots')
def _(c): [(c.poly([(x + 1, 3), (x + 7, 3), (x + 7, 13), (x + 11, 16), (x + 11, 20.4), (x + 1, 20.4)], 'leather', z, bevel=1.6, dome=.5), c.poly([(x + .6, 2.6), (x + 7.6, 2.6), (x + 7.6, 6), (x + .6, 6)], 'fur', z + 3, bevel=1)) for x, z in ((8.6, 0), (2, 4))]


@icon('gauntlet')
def _(c): c.poly([(6, 22), (4.6, 13), (18, 13), (17, 22)], 'steel', 0, bevel=1.8, dome=.6); c.ball(11.6, 10.4, 6, 5, 'steel', 3); [c.limb([(7 + i * 3, 7.4, 1.6, 5), (6.6 + i * 3.2, 2.6 + abs(i - 1.4) * .8, 1.4, 5)], 'steel') for i in range(4)]; c.limb([(17, 11, 1.7, 5), (20.4, 7, 1.4, 5)], 'steel'); c.limb([(5, 15, .8, 6), (18, 15, .8, 6)], 'gold')


@icon('cloak')
def _(c): c.poly([(8, 3), (16, 3), (21, 21), (16.6, 19.4), (14, 22), (11, 19.6), (7.4, 22), (3, 20.6)], 'red', 0, bevel=2, dome=.6); [c.limb([(12 + d * 2, 7, .5, 5), (12 + d * 4.4, 19, .5, 5)], 'blood') for d in (-1, 1)]; c.limb([(8, 4, 1.8, 4), (12, 5.6, 1.8, 5), (16, 4, 1.8, 4)], 'fur'); c.ball(12, 6.4, 1.8, 1.8, 'gold', 8)


@icon('quiver')
def _(c): [(c.limb([(9 + i * 2.4, 12, .7, 0), (12.4 + i * 2.6, 3, .7, 0)], 'linen'), c.poly([(11.4 + i * 2.6, 5), (12.4 + i * 2.6, 1), (14.4 + i * 2.6, 3)], m, 1, bevel=.7)) for i, m in enumerate(('red', 'white', 'red'))]; c.poly([(6.6, 8), (16, 10.6), (12.4, 22), (4, 19.6)], 'leather', 3, bevel=2, dome=.6); c.limb([(6, 10.4, 1, 7), (15.4, 13, 1, 7)], 'gold')


@icon('banner')
def _(c): haft(c, 5, 23, 5, 1.6, 'wood', 1.1); c.poly([(5.6, 3), (20, 3), (17, 8.4), (20, 14), (5.6, 14)], 'red', 1, bevel=1.2); star(c, 11, 8.4, 3.6, 'gold', 4); c.ball(5, 1.8, 1.8, 1.8, 'gold', 3)


# ---------------------------------------------------------------- things to drink
def potion(c, m, k=1., cork='wood'):
    c.ball(12, 15, 7.4 * k, 7 * k, m, 0); c.limb([(12, 9.4, 2, 1), (12, 5, 1.9, 1)], 'white'); c.limb([(9.6, 5, 1, 3), (14.4, 5, 1, 3)], 'white'); c.poly([(10.2, 1.4), (13.8, 1.4), (13.8, 4.8), (10.2, 4.8)], cork, 2, bevel=.8); c.ball(9.4, 12.4, 1.6, 2.2, 'white', 7, rz=.6)


icon('potion', 'use-item')(lambda c: potion(c, RED, .84)); icon('potion-greater')(lambda c: (potion(c, RED), c.limb([(6, 19, .8, 8), (18, 19, .8, 8)], 'gold'))); icon('potion-superior')(lambda c: (potion(c, RED, 1.1, 'gold'), star(c, 13, 16, 3.6, HOT, 9))); icon('potion-gold')(lambda c: potion(c, YEL)); icon('potion-green')(lambda c: potion(c, GRN, .84)); icon('potion-blue')(lambda c: potion(c, BLUE))


@icon('oil')
def _(c): c.poly([(6, 10), (18, 10), (20, 21), (4, 21)], 'bronze', 0, bevel=2, dome=.6); c.limb([(12, 10, 2.4, 2), (12, 5.6, 1.8, 2)], 'bronze'); c.limb([(9.6, 4.6, 1.2, 3), (14.4, 4.6, 1.2, 3)], 'bronze'); drop(c, 12, 15.6, 3.4, YEL, 8)


# ---------------------------------------------------------------- spells and states
icon('fire', 'elemental-burst')(lambda c: flame(c, 12, 21.4, 1.7)); icon('lightning', 'surge')(lambda c: bolt(c, 12, 12, k=1.2)); icon('acid', 'poison', 'debuff')(lambda c: (drop(c, 12, 12.6, 8.6, GRN), [c.ball(x, y, 1.1, 1.1, DARK, 12) for x, y in ((9.6, 14), (14.4, 14))], c.limb([(9.6, 18, .7, 12), (14.4, 18, .7, 12)], DARK))); icon('drain', 'vampire', 'bleed', 'rend')(lambda c: (drop(c, 12, 12.4, 8.8, RED), c.ball(9.2, 14.4, 1.4, 2, 'white', 10)))


@icon('cold')
def _(c): [c.limb([(12, 12, 1.2, 1), (12 + 10 * math.cos(a), 12 + 10 * math.sin(a), .8, 1)], ICE) for a in (i * math.pi / 3 + math.pi / 6 for i in range(6))]; [c.limb([(12 + 6 * math.cos(a), 12 + 6 * math.sin(a), .8, 2), (12 + 9 * math.cos(a + d * .42), 12 + 9 * math.sin(a + d * .42), .6, 2)], ICE) for a in (i * math.pi / 3 + math.pi / 6 for i in range(6)) for d in (-1, 1)]; c.ball(12, 12, 2.4, 2.4, 'white', 3)


@icon('force', 'magic-missile')
def _(c): [(c.limb([(x - 7, y + 5, .3, 1), (x, y, 1.7, 2)], VIO), c.ball(x, y, 2.6, 2.6, Mat('#d8b8ff', dither=.1), 4)) for x, y in ((11.4, 5.4), (19.4, 9), (14.4, 16.4))]


@icon('necrotic', 'death')
def _(c): flame(c, 12, 22, 1.7, VIO, Mat('#3a1a5a', dither=.2), 0); skull(c, 12, 13.6, 4.8, 'bone', z=8)


@icon('thunder')
def _(c): [c.limb([(12 + r * math.cos(a), 12 + r * math.sin(a), 1.1, 1), (12 + r * math.cos(a + .35), 12 + r * math.sin(a + .35), 1.1, 1)], BLUE if r > 7 else ICE) for r in (5.6, 9.6) for a in (math.radians(x) for x in (-55, -35, -15, 5, 25, 125, 145, 165, 185, 205))]; c.ball(12, 12, 3, 3, 'white', 3)


@icon('psychic')
def _(c): c.ball(12, 10, 8, 7.6, Mat('#c87ab0', dither=.3), 0); c.limb([(12, 3, .5, 9), (12, 16.6, .5, 9)], 'blood'); [c.limb([(12 + d * 2, y, .5, 8), (12 + d * 5, y - 1.4, .5, 7), (12 + d * 6.4, y + 1, .5, 6)], 'blood') for d in (-1, 1) for y in (7, 11)]; c.limb([(12, 16, 2, 2), (13.4, 21.6, 1.2, 2)], Mat('#c87ab0', dither=.3))


@icon('heal', 'sustain-heal', 'second-wind', 'survival')
def _(c): c.poly([(9, 3), (15, 3), (15, 9), (21, 9), (21, 15), (15, 15), (15, 21), (9, 21), (9, 15), (3, 15), (3, 9), (9, 9)], GRN, 0, bevel=2)


@icon('lay-on-hands')
def _(c): c.limb([(4, 21, 3, 0), (8, 16.6, 3, 1)], 'gold'); c.ball(11.6, 14, 4.6, 4, 'skin', 2); [c.limb([(12 + i * 1.8, 12.4 + i, 1.4, 4), (15 + i * 2, 8.6 + i * 1.6, 1.1, 4)], 'skin') for i in range(4)]; c.limb([(9, 12, 1.5, 4), (8.6, 7.6, 1.2, 4)], 'skin'); star(c, 16, 5, 4.6, HOT, 8, 4, .34)


@icon('divine-smite')
def _(c): blade(c, 5, 20, 19, 5, 1.9, HOT, guard=4); star(c, 18, 6, 5.6, 'white', 8, 4, .26)


@icon('hold', 'paralyze', 'restrain')
def _(c): [(c.ball(12 + d * 6, 12, 4.6, 5, 'iron', 0), c.ball(12 + d * 6, 12, 2.6, 3, DARK, 6, rz=.4)) for d in (-1, 1)]; [c.ball(9.4 + i * 2.6, 12 + (i % 2) * .6, 1.4, 1.1, 'steel', 7) for i in range(3)]; c.limb([(3, 17, 1.4, 5), (9, 17, 1.4, 5)], 'darksteel'); c.limb([(15, 17, 1.4, 5), (21, 17, 1.4, 5)], 'darksteel')


@icon('charm', 'taunt')
def _(c): heart(c, 12, 12.6, 9, Mat('#d85a90', spec=.6, dither=.2)); c.limb([(4, 18, .8, 9), (20, 6, .8, 9)], 'gold'); c.poly([(17.6, 5), (22, 3.6), (20.6, 8)], 'gold', 10, bevel=.8)


@icon('nature', 'grove', 'thorns')
def _(c): c.poly([(4, 20), (3.4, 11), (8, 4.6), (20.6, 2.6), (19.6, 13), (14, 19)], GRN, 0, bevel=2.4, dome=.8); c.limb([(3, 21.6, 1, 7), (9, 14.6, .8, 9), (17, 6, .4, 8)], 'linen'); [c.limb([(9 + i * 3, 14.4 - i * 3.2, .5, 9), (13 + i * 2.4, 15 - i * 3, .3, 8)], 'linen') for i in range(3)]


@icon('illusion', 'mirror')
def _(c): [(c.ball(12 + d * 4.4, 9, 3, 3.4, m, z), c.poly([(12 + d * 4.4 - 4, 21), (12 + d * 4.4 - 3, 13), (12 + d * 4.4 + 3, 13), (12 + d * 4.4 + 4, 21)], m, z, bevel=1.4)) for d, m, z in ((-1, BLUE, 0), (1, ICE, 3))]


@icon('misty-step', 'dodge', 'cloudstep')
def _(c): [c.limb([(x, y, .4, 1), (x + 6, y - .6, 2, 2), (x + 10, y + .6, .8, 1)], ICE) for x, y in ((3, 8), (8, 13), (4, 18))]; [c.limb([(x + 9, y, 1, 2), (x + 11, y - 2.4, .8, 2), (x + 8.4, y - 3.4, .4, 2)], ICE) for x, y in ((3, 8), (9, 13))]


@icon('time')
def _(c): [c.poly([(5, y), (19, y), (19, y + 2.6), (5, y + 2.6)], 'gold', 4, bevel=.9) for y in (1.4, 20)]; c.poly([(7, 4), (17, 4), (12.6, 12), (17, 20), (7, 20), (11.4, 12)], ICE, 0, bevel=1.6, dome=.5); c.poly([(9, 7), (15, 7), (12, 11.4)], YEL, 6, bevel=.8); c.poly([(8.4, 19.6), (15.6, 19.6), (12, 15.4)], YEL, 6, bevel=.8)


I['end-turn'] = I['time']


@icon('summon', 'spirit-beast')
def _(c): c.poly([(12, 1), (21.6, 17.6), (2.4, 17.6)], VIO, 0, bevel=1.8); c.poly([(12, 23), (2.4, 6.4), (21.6, 6.4)], VIO, 1, bevel=1.8); c.ball(12, 12, 4, 4, DARK, 4); c.ball(12, 12, 1.8, 1.8, HOT, 9)


@icon('ward', 'aegis', 'defense', 'patient')
def _(c): shieldp(c, 12, 11.4, 9, BLUE, 'gold'); star(c, 12, 11, 4.6, HOT, 10, 4, .34)


@icon('brace')
def _(c): shieldp(c, 12, 11.4, 9, 'wood', 'steel'); c.ball(12, 11, 3, 3, 'steel', 6)


@icon('windup')
def _(c): c.ball(12, 12, 9, 9, FLAME, 0); c.ball(12, 12, 6, 6, HOT, 6); c.poly([(10.8, 6), (13.2, 6), (12.8, 13.4), (11.2, 13.4)], DARK, 14, bevel=.3); c.ball(12, 16.4, 1.3, 1.3, DARK, 14)


@icon('disrupt', 'stun')
def _(c): [star(c, x, y, r, YEL, 5) for x, y, r in ((12, 7, 6.4), (5.4, 16.6, 5), (18.6, 16.6, 5))]


@icon('power-attack')
def _(c): star(c, 12, 17, 8, FLAME, 0, 8, .5); star(c, 12, 17, 4.8, HOT, 3, 8, .5); blade(c, 12, .8, 12, 18.6, 2.3, guard=5, z=6)


@icon('hunters-mark', 'mark')
def _(c):
    d = np.hypot(c.X - 12, c.Y - 12)
    for r in (9, 4.6): k = (d - r) / 1.3; c._put(np.abs(k) <= 1, 1.4 * np.sqrt(np.clip(1 - k * k, 0, 1)), (c.X - 12) / (d + .1) * k, (c.Y - 12) / (d + .1) * k, 0 * d + .7, RED)
    c.ball(12, 12, 1.6, 1.6, HOT, 4); [c.limb([(12 + 8 * a, 12 + 8 * b, 1, 4), (12 + 11 * a, 12 + 11 * b, 1, 4)], RED) for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0))]


@icon('stunning-strike')
def _(c): I['fists'](c); star(c, 18, 6, 5, HOT, 14, 4, .3)


@icon('blind')
def _(c): I['intel'](c); c.limb([(4, 20, 1.3, 20), (20, 4, 1.3, 20)], RED)


@icon('cascade', 'spellpower')
def _(c): [star(c, x, y, r, m, z, 4, .36) for x, y, r, m, z in ((8, 15, 7, VIO, 0), (16, 8, 6.6, BLUE, 4), (18, 18.4, 4, 'white', 6))]


@icon('signature')
def _(c): star(c, 12, 12, 11, 'gold', 0, 8, .6); c.ball(12, 12, 4.6, 4.6, VIO, 5)


@icon('fortune')
def _(c): [c.ball(12 + 4.4 * a, 10 + 4.4 * b, 4, 4, GRN, 2) for a, b in ((-1, -.4), (1, -.4), (0, -1.6 + .2), (0, .9))]; c.limb([(12, 13, 1, 1), (13.6, 22, .9, 1)], 'green'); c.ball(12, 10, 1.4, 1.4, HOT, 8)


# ---------------------------------------------------------------- places and menus
@icon('descend')
def _(c): c.poly([(3, 22), (3, 10), (6, 4), (12, 1.6), (18, 4), (21, 10), (21, 22)], 'stone', 0, bevel=2); c.poly([(6, 22), (6, 11), (8, 7), (12, 5.4), (16, 7), (18, 11), (18, 22)], DARK, 3, bevel=.2); [c.limb([(x, 7, .7, 5), (x, 14, .7, 5)], 'iron') for x in (8.6, 12, 15.4)]; c.poly([(9, 16.4), (15, 16.4), (12, 21.4)], FLAME, 6, bevel=1)


@icon('codex')
def _(c): c.poly([(3, 4), (18, 2.6), (20.6, 5), (20.6, 21), (5.4, 22), (3, 20)], 'linen', 0, bevel=1); c.poly([(3, 4), (17.4, 2.6), (17.4, 19.6), (3, 21)], 'red', 3, bevel=1.4); skull(c, 10.4, 10.6, 3.8, 'gold', z=7); c.limb([(5, 4, .8, 6), (5, 20.4, .8, 6)], 'gold')


@icon('spells')
def _(c): c.poly([(3, 4), (18, 2.6), (20.6, 5), (20.6, 21), (5.4, 22), (3, 20)], 'linen', 0, bevel=1); c.poly([(3, 4), (17.4, 2.6), (17.4, 19.6), (3, 21)], 'violet', 3, bevel=1.4); star(c, 10.4, 11.4, 5.4, 'gold', 7, 4, .36); c.limb([(5, 4, .8, 6), (5, 20.4, .8, 6)], 'gold')


@icon('glossary')
def _(c): c.poly([(5, 5), (17, 4), (17.6, 20), (5.6, 21)], 'linen', 0, bevel=1); [c.limb([(7.6, y, .5, 3), (14.4, y - .4, .5, 3)], 'darkwood') for y in (9, 12, 15, 18)]; c.limb([(10, 18, .5, 6), (15, 9, .9, 7)], 'white'); c.poly([(13.6, 12), (15, 5), (22, .8), (20.6, 7.4), (16, 12)], 'white', 6, bevel=1.4)


@icon('deeds')
def _(c): c.poly([(5.6, 3), (18.4, 3), (16.6, 11.6), (13.6, 14), (10.4, 14), (7.4, 11.6)], 'gold', 2, bevel=1.8, dome=.8); [c.limb([(12 + d * 6, 4.6, 1, 0), (12 + d * 10, 5.6, 1, 0), (12 + d * 8.4, 10, 1, 0), (12 + d * 5, 11, 1, 0)], 'gold') for d in (-1, 1)]; c.limb([(12, 13, 1.4, 1), (12, 18, 1.4, 1)], 'gold'); c.poly([(7, 18), (17, 18), (18.4, 22), (5.6, 22)], 'darkwood', 3, bevel=1.2)


@icon('relics')
def _(c): c.poly([(6, 3.6), (18, 3.6), (22.4, 9.6), (12, 22), (1.6, 9.6)], VIO, 0, bevel=1.8, dome=.4); c.poly([(8.4, 9.6), (15.6, 9.6), (12, 20)], Mat('#b07ae0', spec=.6, dither=.2), 4, bevel=1); c.poly([(8.4, 9), (15.6, 9), (14.4, 4.4), (9.6, 4.4)], Mat('#d0a8f4', spec=.6, dither=.2), 4, bevel=.8)


@icon('pack')
def _(c): c.ball(12, 14, 8.6, 8, 'leather', 0); c.poly([(5, 9), (19, 9), (18, 15.4), (12, 17), (6, 15.4)], 'fur', 5, bevel=1.6, dome=.4); c.limb([(8, 8, 1.2, 2), (9.4, 3, 1.2, 2), (14.6, 3, 1.2, 2), (16, 8, 1.2, 2)], 'leather'); c.poly([(10.4, 13.4), (13.6, 13.4), (13.6, 18.4), (10.4, 18.4)], 'gold', 10, bevel=.9)


@icon('souls', 'change')
def _(c): [(c.ball(x, y, 5.6, 6.8, m, z), [c.ball(x + d * 2.1, y - 1, 1.2, .9, DARK, z + 7) for d in (-1, 1)], c.limb([(x - 2, y + 3 + s, .5, z + 6), (x, y + 3.6 - s * .6 + .4, .5, z + 6), (x + 2, y + 3 + s, .5, z + 6)], DARK)) for x, y, m, z, s in ((16, 9.6, VIO, 0, .8), (8, 13.6, 'bone', 6, -.8))]


@icon('sound')
def _(c): c.poly([(2.6, 9), (7, 9), (12.4, 4), (12.4, 20), (7, 15), (2.6, 15)], 'gold', 0, bevel=1.6); [c.limb([(13 + r * math.cos(a), 12 + r * math.sin(a), .9, 1) for a in (-.7, -.3, .3, .7)], 'linen') for r in (3.4, 7.4)]


@icon('muted')
def _(c): c.poly([(2.6, 9), (7, 9), (12.4, 4), (12.4, 20), (7, 15), (2.6, 15)], 'iron', 0, bevel=1.6); [c.limb([(15, 12 - d * 3.4, 1.1, 2), (21.6, 12 + d * 3.4, 1.1, 2)], RED) for d in (-1, 1)]


@icon('settings')
def _(c): [c.limb([(12, 12, 2, 0), (12 + 9.6 * math.cos(a), 12 + 9.6 * math.sin(a), 1.9, 0)], 'bronze') for a in (i * math.pi / 4 for i in range(8))]; c.ball(12, 12, 7, 7, 'bronze', 1, rz=3); c.ball(12, 12, 3, 3, DARK, 7, rz=.4)


@icon('feedback')
def _(c): c.limb([(4, 21, .4, 3), (9, 14, 1, 4)], 'linen'); c.poly([(7, 16), (8, 7.4), (20.6, 1.8), (19, 12), (11, 17)], 'white', 2, bevel=1.8, dome=.6); c.limb([(7, 17, .5, 7), (18, 5, .4, 8)], 'iron')


@icon('locked')
def _(c): c.limb([(7.4, 12, 1.5, 0), (7.4, 6.6, 1.5, 0), (12, 3, 1.5, 0), (16.6, 6.6, 1.5, 0), (16.6, 12, 1.5, 0)], 'iron'); c.poly([(4, 11), (20, 11), (20, 21.6), (4, 21.6)], 'bronze', 3, bevel=1.8); c.ball(12, 15, 1.7, 1.7, DARK, 7, rz=.3); c.poly([(11.2, 15), (12.8, 15), (13.2, 19), (10.8, 19)], DARK, 7, bevel=.2)


@icon('abandon')
def _(c): haft(c, 5, 23, 5, 1.6, 'wood', 1.1); c.poly([(5.6, 3), (12, 4.4), (21, 3), (19, 8.4), (21, 14), (12, 15), (5.6, 13.6)], 'white', 1, bevel=1.2, dome=.3)


@icon('ledger', 'quirk')
def _(c): c.ball(12, 12, 9.6, 9.6, 'darksteel', 0, rz=3); flame(c, 12, 18.6, 1.1, SOUL, Mat('#f0ffff', dither=.1), 5)


@icon('blessing')
def _(c): star(c, 12, 11, 9.4, HOT, 0, 4, .34); star(c, 19, 19, 4, 'gold', 4, 4, .34); star(c, 4.6, 18.6, 3, 'gold', 4, 4, .34)


@icon('favour')
def _(c): c.limb([(3, 5, 1.1, 2), (4.4, 11, 1.9, 2), (9, 16.4, 2.9, 2), (15, 16, 3.9, 2), (19.4, 10, 4.8, 2)], 'bone'); c.limb([(16.6, 6.4, 1.2, 7), (23, 9.6, 1.2, 7)], 'gold'); c.limb([(9.4, 13, 1, 7), (8.6, 20, 1, 7)], 'gold'); c.ball(3, 4.4, 1.7, 1.7, 'gold', 4); c.limb([(9, 20.4, .6, 6), (12, 22.4, .6, 6), (16.4, 20.4, .6, 6)], 'red')


@icon('grudge')
def _(c): c.poly([(4, 8), (18, 5.6), (20.6, 18.4), (6.4, 21.6)], 'linen', 0, bevel=1.2, dome=.3); [c.limb([(8.4 + i * .6, 12.6 + i * 3, .6, 3), (15 + i * .6, 11.4 + i * 3, .6, 3)], DARK) for i in range(2)]; blade(c, 21, 1.6, 11, 15.4, 1.6, grip='red', guard=3, z=6); drop(c, 11, 18.4, 2.2, RED, 7)


@icon('hone')
def _(c): c.poly([(3, 9), (21, 9), (17, 13), (15, 13), (15, 17), (19, 21.4), (5, 21.4), (9, 17), (9, 13)], 'darksteel', 0, bevel=1.8); blade(c, 5, 8.4, 21, 3, 1.4, guard=2.4, z=5)


@icon('dice')
def _(c): P = [(12 + 10.6 * math.sin(i * math.pi / 3), 12 - 10.6 * math.cos(i * math.pi / 3)) for i in range(6)]; c.poly(P, RED, 0, bevel=1.6); c.poly([(12, 5.4), (18, 16), (6, 16)], Mat('#e0484a', spec=.4, dither=.2), 3, bevel=1); c.poly([P[0], (12, 5.4), (18, 16), P[1]], Mat('#a81e24', dither=.2), 2, bevel=.6)


def draw(n):
    c = Canvas(N, N, 3); I[n](c); im = c.render(outline=True); return im.crop((PAD, PAD, PAD + N, PAD + N))


if __name__ == '__main__':
    names = sorted(I); C = 16; rows = -(-len(names) // C); at = Image.new('RGBA', (C * N, rows * N))
    for i, n in enumerate(names): at.paste(draw(n), (i % C * N, i // C * N))
    out = pathlib.Path('src/assets/icons'); out.mkdir(parents=True, exist_ok=True); at.quantize(256, method=2, dither=0).save(out / 'icons.png', optimize=True); (out / 'icons.json').write_text(json.dumps(dict(size=N, cols=C, rows=rows, names=names)) + '\n'); print(len(names), 'icons', (out / 'icons.png').stat().st_size // 1024, 'KB')
    if '--sheet' in sys.argv: bg = Image.new('RGBA', at.size, (31, 24, 18, 255)); bg.alpha_composite(at); bg.resize((at.width * 4, at.height * 4), 0).convert('RGB').save(sys.argv[sys.argv.index('--sheet') + 1])
