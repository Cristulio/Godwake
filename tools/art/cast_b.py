"""Asylum, the deep, the fallen city, the siege and the giants."""
from kit import *
from cast_a import bones, HOB
C = {}


def H(id_, **k):
    meta = {m: k.pop(m) for m in ('hover',) if m in k}
    C[id_] = (lambda p, k=k: hum(p, **k), meta)


def B(id_, **k): C[id_] = (lambda p, k=k: beast(p, **k), {})
def S(id_, **k): C[id_] = (lambda p, k=k: spider(p, **k), {})
def D(id_, **k): C[id_] = (lambda p, k=k: dragon(p, **k), {})
def G(id_, **k): C[id_] = (lambda p, k=k: golem(p, **k), {})


def cast(id_, **meta):
    def deco(fn): C[id_] = (fn, meta); return fn
    return deco


def orb(c, h, color, r=3.4, g=12): c.ball(h[0] - 3, h[1] - 3, r, r, Mat(color, glow=True, dither=.1), 17); c.glow(h[0] - 3, h[1] - 3, g, color, .9)


# ------------------------------------------------------------ dragons and their kin
D('abazigal', W=184, Ht=136, m='#2f5a9a', belly='#b8c4d8', wing='#24447c', wingb='#3a6ab4', eye='#c8f4ff', breath='#8ad8ff', horn=20, S=1.08, seed=41, spine=Mat('#8ab0e0'), post=lambda c, s: [c.line(s.head[0] + 10 - i * 9, s.head[1] - 14 + i * 7, s.head[0] + 4 - i * 9, s.head[1] - 8 + i * 7, '#c8f4ff') for i in range(3)])
D('nizidramaniiyt', W=184, Ht=134, m='#38343e', belly='#6a5a4c', wing='#2a2430', wingb='#4c4452', eye='#b8f04a', breath='#a8e03a', horn=22, S=1.05, seed=42, spine='oldbone')
D('blue-wyrmling', W=92, Ht=68, m='#4a80c8', belly='#c8d0dc', wing='#386ab0', eye='#ffe06a', breath='#9adcff', horn=9, S=.5, span=46, seed=43, spine=None)
D('stormscale-drake', W=134, Ht=98, m='#4c6a80', belly='#a8b0b0', wing='#3a5468', wingb='#6a8aa0', eye='#ffe06a', breath='#ffe88a', horn=13, S=.78, span=46, seed=44, spine=Mat('#e0b84a'))
DRG = Mat('#8a3426', tex='scale', dither=.25)
H('half-dragon-reaver', W=112, Ht=88, H=70, w=1.2, hunch=.2, stance=1.3, seed=45, legs=DRG, boot='darksteel', digi=False, torso=DRG, plate='darksteel', trim='gold', skirt='darkleather', belt='leather', pre=lambda c, s: tail(c, s, DRG, 26, 4), hd=lambda c, s: h_lizard(c, s, DRG, L=9, frill=DRG), arm=DRG, armr=3.2, pad='darksteel', padr=5.6, aclaws=None, ba=('grip', 'fwd'), wpn=W_(sword, 52, -2, L=32, w=3, serr=True))
ABS = Mat('#5a7a34', dither=.3); ABT = Mat('#8a2a2a', dither=.3)
H('spined-abishai', W=108, Ht=86, H=62, hunch=.3, seed=46, legs=ABS, boot=None, digi=True, claws='#e8d8b0', torso=ABS, pre=lambda c, s: (wings(c, s, Mat('#3f5a2a', dither=.3), 30, 25), tail(c, s, ABS, 26, 3, 'bone')), hd=lambda c, s: h_demon(c, s, ABS, eye='#ffe04a', horn=10), arm=ABS, aclaws='bone', fa=('claw', 'thrust'), ba=('claw', 'fwd'), post=lambda c, s: spikes(c, [(s.chest[0] + 7 + i, s.chest[1] - 7 + i * 5, 35 - i * 18, 8, 1.8) for i in range(4)]))
H('throne-abishai', W=118, Ht=96, H=70, w=1.1, hunch=.2, seed=47, legs=ABT, boot=None, digi=True, claws='#e8d8b0', torso=ABT, plate='gold', belt='gold', skirt='black', pre=lambda c, s: (wings(c, s, Mat('#5a1c28', dither=.3), 34, 28), tail(c, s, ABT, 26, 3.2, 'gold')), hd=lambda c, s: (h_demon(c, s, ABT, eye='#ffd04a', horn=12, hornm='black'), crown_(c, s, tall=3)), arm=ABT, pad='gold', aclaws='bone', ba=('claw', 'fwd'), wpn=W_(spear, 62, 3, up=30, down=18, head=10, w=3, barbs=True, tip='gold'))

# ------------------------------------------------------------ the asylum
COAT = Mat('#b8b0a0', dither=.25)
H('asylum-director', W=112, Ht=94, H=78, w=1.0, seed=48, robe=Mat('#3a3c4a'), flare=1.3, tabard=COAT, tab=.5, belt='leather', cape=None, hd=lambda c, s: (h_human(c, s, 'paleskin', hair=Mat('#c8c4bc'), eye='#8af0ff', brow='#6a6460', glow=.5), c.ball(s.head[0] - 5, s.head[1] - 1, 2.6, 2.6, 'gold', 14, rz=1), c.ball(s.head[0] - 5, s.head[1] - 1, 1.6, 1.6, Mat('#8af0ff', glow=True), 16, rz=.5)), arm='paleskin', sleeve=Mat('#3a3c4a'), cuff='white', glove=Mat('#6a2028'), wide=0, fa=('cast', 'fwd'), ba=('low', 'fwd'), off=W_(dagger, 10, 0, L=12), wpn=lambda c, s, h: (c.glow(h[0] - 4, h[1] - 2, 15 if s.st else 9, '#8af0ff', .8)), post=lambda c, s: motes(c, s, '#8af0ff', 6, 28, 3))
APR = Mat('#a89a84', dither=.3)
H('asylum-fleshwright', W=106, Ht=84, H=68, w=1.25, belly=1.15, hunch=.3, seed=49, legs='darkleather', boot='darkleather', torso=Mat('#5a5560'), tabard=APR, tab=.68, belt='leather', hd=lambda c, s: (h_human(c, s, 'paleskin', eye='#8a3a2a'), c.poly([(s.head[0] - 9, s.head[1] + 1), (s.head[0] + 3, s.head[1]), (s.head[0] + 2, s.head[1] + 7), (s.head[0] - 7, s.head[1] + 8)], 'linen', 15, dome=.6), c.limb([(s.head[0] - 7, s.head[1] - 5, 1.4, 13), (s.head[0] + 6, s.head[1] - 5, 1.4, 13)], 'leather')), arm='paleskin', armr=3.2, sleeve=Mat('#5a5560'), glove=Mat('#7a2028'), ba=('low', 'fwd'), off=W_(dagger, 5, 0, L=9), fa=('ready', 'thrust'), wpn=lambda c, s, h: saw(c, h, s), post=lambda c, s: [c.ball(s.chest[0] - 4 + dx, s.chest[1] + dy, r, r * .8, Mat('#8a1c22', dither=.2), 14, rz=.6) for dx, dy, r in ((0, 6, 2.6), (5, 12, 2), (1, 18, 2.4), (-1, 25, 1.6))])


def saw(c, h, s):
    d = Dir(-1, 5 if s.st else 40); c.limb([(*d.at(h, -3), 1.6, 14), (*d.at(h, 3), 1.6, 14)], 'wood')
    c.poly([d.at(h, 3, -3), d.at(h, 24, -1.5), d.at(h, 24, 1.5), d.at(h, 3, 3)], 'steel', 14)
    for i in range(9): c.poly([d.at(h, 4 + i * 2.2, 2.4), d.at(h, 5 + i * 2.2, 4.8), d.at(h, 6 + i * 2.2, 2.4)], 'steel', 14)


BBN = Mat('#b8a890', dither=.3)
H('bonebound-test-subject', W=100, Ht=80, H=66, w=1.05, hunch=.5, stance=1.3, seed=50, legs=Mat('#8a7a72', dither=.4), boot=None, torso=Mat('#9a8078', dither=.4), skirt='linen', skirtL=9, hd=lambda c, s: (h_human(c, s, Mat('#a8948a'), eye='#ffcf6a', mouth='#5a2020'), c.limb([(s.head[0] - 7, s.head[1] - 4, 1.2, 14), (s.head[0] + 6, s.head[1] - 5, 1.2, 14)], 'iron')), arm=Mat('#9a8078', dither=.4), cuff='iron', aclaws='bone', fa=('claw', 'thrust'), ba=('fwd', 'aim'), post=lambda c, s: (spikes(c, [(s.chest[0] + 6, s.chest[1] - 6, 50, 11, 2.2), (s.chest[0] + 8, s.chest[1], 20, 9, 2), (s.sh_f[0] - 3, s.sh_f[1] - 3, 100, 9, 2)]), [c.limb([(s.chest[0] - 6, s.chest[1] - 2 + i * 4, .9, 12), (s.chest[0] + 3, s.chest[1] - 1 + i * 4, .9, 12)], 'bone') for i in range(3)]))
H('mad-mage-prisoner', W=98, Ht=80, H=64, hunch=.35, seed=51, robe=Mat('#8a7f6c'), flare=1.25, belt='wood', buckle=None, hd=lambda c, s: h_human(c, s, 'paleskin', hair=Mat('#a8a098'), long=10, beard=Mat('#a8a098'), wild=6, eye='#d080ff', brow='#8a8078', glow=.6, old=True), arm='paleskin', sleeve=Mat('#8a7f6c'), wide=4, cuff='iron', fa=('cast', 'fwd'), ba=('cast', 'aim'), wpn=lambda c, s, h: orb(c, h, '#d080ff', 2.6, 14 if s.st else 10), post=lambda c, s: (chain(c, s.sh_f[0] - 10, s.sh_f[1] + 6, s.sh_f[0] + 2, s.sh_f[1] + 20), motes(c, s, '#ff80c8', 9, 27, 5)))


@cast('gibbering-husk')
def gibbering_husk(p):
    m = Mat('#a8776c', dither=.4, tex='grit')
    def mouths(c, s):
        x, y = s.chest
        for dx, dy, r in ((-4, 2, 3.4), (4, 8, 2.8), (-6, 12, 2.6), (3, -4, 2.4)):
            c.ball(x + dx, y + dy, r + .6, r * .7 + .4, Mat('#7a2a30', dither=.1), 13, rz=.5); c.ball(x + dx, y + dy, r - .6, max(1, r * .5), VOID, 15, rz=.3)
            for i in range(int(r * 1.6)): c.px(x + dx - r * .7 + i, y + dy - r * .5, '#f0e4c0') if i % 2 == 0 else None
        for dx, dy in ((0, -8), (7, 1), (-2, 17), (-8, -3)): c.ball(x + dx, y + dy, 1.8, 1.8, 'white', 13, rz=1); c.px(x + dx - 1, y + dy, INK)
    return hum(p, W=106, Ht=80, H=66, w=1.4, belly=1.3, hunch=.7, stance=1.4, seed=52, legs=m, boot=None, legr=3.8, torso=m, hd=lambda c, s: h_ghoul(c, s, m, eye='#ffe06a'), arm=m, armr=3.4, fa=('claw', 'thrust'), ba=('claw', 'aim'), aclaws='bone', post=mouths)


BRO = Mat('#4a5a52', dither=.3)
H('mind-flayer-fragment', W=100, Ht=84, H=68, seed=53, hover=5, float_=5, robe=Mat('#4a2a58'), flare=1.2, fade=(14, 0), tabard=Mat('#6a3a6a'), tab=.4, belt='gold', hd=lambda c, s: flayer(c, s, Mat('#8a6a94', dither=.3)), arm=Mat('#8a6a94', dither=.3), sleeve=Mat('#4a2a58'), wide=5, aclaws='black', fa=('cast', 'fwd'), ba=('cast', 'aim'), post=lambda c, s: motes(c, s, '#ff9af0', 9, 26, 2))


def flayer(c, s, skin, eye='#ffb0ff'):
    f = s.f; x, y = s.head; r = s.hr
    c.limb([(*s.neck, 3, 1), (x, y, 4, 3)], skin); c.ball(x - f * 1, y - 2.5, r * 1.12, r * 1.2, skin, 7); c.robe([(y + 2, x - 9, x + 9), (y + 9, x - 12, x + 11)], Mat('#4a2a58'), 0, depth=3, folds=2)
    for i in range(4):
        sw = 3 if s.st else 0; bx = x + f * (i * 2.4 - 1)
        c.limb([(bx, y + 3, 1.7, 12 - i), (bx + f * (1 + sw), y + 8, 1.5, 12 - i), (bx + f * (2 + sw * 2), y + 13 - sw, 1, 12 - i), (bx + f * (0 + sw * 3), y + 16 - sw * 1.5, .5, 12 - i)], skin)
    eyes(c, x, round(y - 1), f, eye, gap=5, glow=.9, brow=INK)


@cast('mind-leech', hover=8)
def mind_leech(p):
    c = Canvas(74, 50, 54); st = p == 'strike'; b = 1 if p == 'breath' else 0; cx, cy = 40 - (8 if st else -3 if p == 'hurt' else 0), 20 + b; m = Mat('#b07a94', dither=.3)
    c.ball(cx, cy, 11, 9, m, 0)
    for i in range(5): c.limb([(cx - 8 + i * 4, cy - 6 + abs(i - 2), 1.8, 8), (cx - 7 + i * 4, cy - 1, 1.6, 9), (cx - 9 + i * 4, cy + 4, 1.5, 8)], Mat('#c88aa4', dither=.2))
    for i in range(5):
        bx = cx - 6 + i * 3.4; w = (b * 2 - 1) * (1 if i % 2 else -1); c.limb([(bx, cy + 6, 1.7, 4), (bx + w - (5 if st else 0), cy + 13, 1.4, 4), (bx - w * 2 - (12 if st else 0), cy + 19 - (3 if st else 0), .6, 4)], m)
    c.ball(cx - 8, cy + 3, 3.4, 3, VOID, 9, rz=.5); c.px(cx - 9, cy + 2, '#ff70d0'); c.px(cx - 8, cy + 2, '#ff70d0'); c.glow(cx - 8, cy + 3, 7, '#ff70d0', .8)
    return c.render()


ABR = Mat('#8a6f86', dither=.4, tex='grit')


@cast('sphere-aberration')
def sphere_aberration(p):
    c = Canvas(98, 78, 55); st = p == 'strike'; b = 1 if p == 'breath' else 0; cx, cy = 52 - (6 if st else -4 if p == 'hurt' else 0), 44 + b; gy = 75
    for i, (dx, dy, r) in enumerate(((0, 0, 17), (-9, 10, 12), (10, 9, 13), (3, -14, 11), (-6, -9, 9))): c.ball(cx + dx, cy + dy, r, r * .92, ABR, i % 3)
    for dx, sg in ((-14, -1), (-4, -1), (6, 1), (16, 1)): c.limb([(cx + dx * .6, cy + 12, 4, 2), (cx + dx, cy + 20, 3, 3), (cx + dx + sg * 3, gy - 1.5, 2, 3)], ABR)
    r = 24 if st else 13; c.limb([(cx - 8, cy - 8, 4, 8), (cx - 8 - r, cy - 14 + (10 if st else 0), 3, 8), (cx - 12 - r * 1.5, cy - 4 + (4 if st else 8), 1, 8)], ABR); c.poly([(cx - 10 - r * 1.35, cy - 7), (cx - 24 - r * 1.35, cy + 2), (cx - 9 - r * 1.35, cy + 1)], 'bone', 10)
    for dx, dy, rr in ((-6, -2, 4.4), (6, -13, 3.2), (9, 5, 2.8), (-12, 9, 2.6), (1, 10, 2.2)): c.ball(cx + dx, cy + dy, rr, rr, 'white', 17, rz=2); c.ball(cx + dx - rr * .3, cy + dy, rr * .45, rr * .5, Mat('#c03a5a', dither=.1), 20, rz=1); c.px(cx + dx - rr * .3, cy + dy, INK)
    for i in range(8): c.px(cx + 1 + i, cy + 17 - (i % 2), '#f0e4c0'); c.px(cx + 1 + i, cy + 18, INK)
    return c.render()


# ------------------------------------------------------------ the drow deeps
DS = Mat('#5b5270', dither=.3); DH = Mat('#d8d4dc', dither=.2); DA = Mat('#43345e', spec=.4, gloss=14, dither=.2)


def drow_head(c, s, eye='#ff5a6a', long=16, wild=0): h_human(c, s, DS, hair=DH, long=long, eye=eye, brow='#c8c4d0', mouth='#2a1c34', ears=DS, wild=wild)


def drow(**k):
    d = dict(W=100, Ht=82, H=65, w=.95, legs=Mat('#2c2440'), boot='black', torso=DA, plate=DA, skirt=Mat('#2c2440'), belt='violet', hd=lambda c, s: drow_head(c, s), arm=DS, sleeve=DA, pad=DA, cuff='darksteel'); d.update(k); return d


H('drow-warrior', **drow(seed=56, ba=('guard', 'grip'), off=lambda c, s, h: shield(c, h, 'round', 7.5, z=2, face=DA, rim='darksteel', boss='violet'), wpn=W_(sword, 50, 2, L=26, w=1.8, curve=2)))
H('drow-crossbowman', **drow(seed=57, cape=Mat('#33284c'), hd=lambda c, s: (drow_head(c, s), s.hood(Mat('#33284c'), void=False, z=5)), fa=('fwd', 'aim'), ba=('fwd', 'fwd'), wpn=lambda c, s, h: crossbow(c, h, -1, 3 if s.st else -8)))
H('petrified-ambusher', **drow(seed=58, legs='stone', boot='stone', torso='stone', plate='stone', skirt='stone', belt=None, sleeve='stone', pad='stone', cuff='stone', arm='stone', hunch=.2, hd=lambda c, s: (h_human(c, s, 'stone', hair='stone', long=12, eye='#ff5a6a', brow='#4a4440', mouth='#2a2420', ears='stone', glow=.4)), wpn=W_(sword, 45, 0, L=24, w=2, blade='stone', hilt='stone'), post=lambda c, s: (c.line(s.chest[0] - 5, s.chest[1] - 6, s.chest[0] + 1, s.chest[1] + 2, '#ff8a9a'), c.line(s.chest[0] + 1, s.chest[1] + 2, s.chest[0] - 2, s.chest[1] + 9, '#c04a6a'), c.ball(s.sh_f[0] - 5, s.sh_f[1] + 9, 3, 3, DS, 13))))
H('drow-war-priestess', **drow(seed=59, H=70, Ht=86, legs=None, plate='black', robe=Mat('#4a2458'), flare=1.35, belt='gold', skirt=None, hd=lambda c, s: (drow_head(c, s, long=20), crown_(c, s, 'steel', gem='#c060ff', tall=6)), sleeve=None, pad='black', ba=('cast', 'fwd'), off=lambda c, s, h: c.glow(h[0] - 2, h[1] - 2, 11, '#c060ff', .8), fa=('ready', 'swing'), wpn=W_(mace, 55, -3, L=19, r=3.6, head='black', haft='steel'), post=lambda c, s: spidersign(c, s.chest[0] - 1, s.chest[1] + 2)))


def spidersign(c, x, y, col='#e8b84a'):
    c.art(x - 3, y - 2, ['g..g..g', '.g.g.g.', '..ggg..', '.g.g.g.', 'g..g..g'], {'g': col})


H('drow-matron-mother', **drow(W=124, Ht=108, seed=60, H=82, legs=None, plate=None, torso='black', robe=Mat('#2c1838'), flare=1.7, tabard=Mat('#7a2a6a'), tab=.4, belt='gold', skirt=None, cape=Mat('#5a2050'), pre=lambda c, s: legs_halo(c, s), hd=lambda c, s: (drow_head(c, s, eye='#ff3a5a', long=30), crown_(c, s, 'gold', gem='#ff3a5a', n=7, tall=9)), sleeve=Mat('#2c1838'), wide=8, pad='gold', cuff='gold', ba=('cast', 'fwd'), off=lambda c, s, h: orb(c, h, '#ff4a8a', 2.8, 13), fa=('ready', 'thrust'), wpn=lambda c, s, h: (staff(c, h, -1, 84 if not s.st else 25, up=30, down=36, wood='black', orb='#c060ff'), spidersign(c, h[0], h[1] - 18)), post=lambda c, s: spidersign(c, s.chest[0] - 1, s.chest[1] + 1)))


def legs_halo(c, s, m='black', n=3, L=26, tip='gold'):
    x, y = s.chest
    for sd in (-1, 1):
        for i in range(n):
            a = math.radians(20 + i * 28); kx, ky = x + sd * L * .8 * math.cos(a), y - L * .9 * math.sin(a) - 4; ex, ey = x + sd * L * 1.25 * math.cos(a - .5), y - L * .5 * math.sin(a) + 2
            c.limb([(x + sd * 3, y, 2, -14), (kx, ky, 1.6, -13), (ex, ey, .5, -13)], mm(m)); c.ball(kx, ky, 1.9, 1.9, mm(tip), -11)


H('sendai-handmaiden', **drow(seed=61, H=66, legs=None, plate=None, robe=Mat('#5a2a4a'), flare=1.3, belt='gold', skirt=None, hd=lambda c, s: (drow_head(c, s, long=18), s.hood(Mat('#5a2a4a'), void=False, z=5)), sleeve=Mat('#5a2a4a'), pad=None, fa=('high', 'thrust'), wpn=lambda c, s, h: scourge(c, h, s), ba=('low', 'fwd')))


def scourge(c, h, s):
    c.limb([(h[0], h[1], 1.4, 14), (h[0] - (8 if s.st else 4), h[1] - (1 if s.st else 7), 1.3, 14)], 'black'); q = (h[0] - (8 if s.st else 4), h[1] - (1 if s.st else 7))
    for i in range(3):
        e = (q[0] - (17 if s.st else 8), q[1] + (i * 6 - 6 if s.st else i * 5 + 2)); c.limb([(*q, 1.2, 14), ((q[0] + e[0]) / 2, q[1] + i * 3 - 5, 1.2, 14), (*e, 1.6, 15)], Mat('#5a8a4a', dither=.2)); c.px(e[0] - 1, e[1] - 1, '#ff5a3a')


H('sendai', **drow(W=130, Ht=108, seed=62, H=80, legs=None, plate='black', torso='black', robe=Mat('#1f1c30'), flare=1.6, tabard=Mat('#8a1f3a'), tab=.38, belt='gold', skirt=None, cape=Mat('#3a1c44'), pre=lambda c, s: legs_halo(c, s, n=4, L=30, tip='red'), hd=lambda c, s: (drow_head(c, s, eye='#ff3a4a', long=34), crown_(c, s, 'black', gem='#ff3a4a', n=5, tall=11)), sleeve=None, pad='gold', padr=5.6, cuff='gold', ba=('cast', 'aim'), off=lambda c, s, h: orb(c, h, '#ff3a5a', 3.4, 16), wpn=W_(sword, 55, 3, L=30, w=2, curve=4, blade='black', hilt='gold', glow='#ff3a5a'), post=lambda c, s: (spidersign(c, s.chest[0] - 1, s.chest[1] + 1, '#ff5a6a'), motes(c, s, '#ff5a7a', 7, 34, 4))))


def drider_up(big):
    def f(c, s):
        x, y = s.chest; t = Fig(c, x - 5, y + (18 if big else 12), H=62 if big else 46, f=-1, pose=s.pose, w=1.0, strike=.7)
        t.torso(DA); t.plate(DA, 'violet') if big else None
        drow_head(c, t, long=14)
        h = t.arm('b', 'fwd', DS, z=2, strike='fwd'); 
        if big: shield(c, h, 'round', 7, z=4, face='black', rim='violet')
        h = t.arm('f', 'ready', DS, z=14, strike='thrust', pad=DA if big else None); spear(c, h, -1, 5 if s.st else 40, up=20 if big else 13, down=12, z=16, head=8 if big else 6, tip=Mat('#c8a0f0', spec=.6))
    return f


S('drider', W=126, Ht=104, m='#3a3048', ab='#2c2438', r=11, abr=18, H=24, legL=29, seed=63, upper=drider_up(True), hourglass='#c04ae0')
S('driderling', W=96, Ht=76, m='#4a3a58', ab='#3a2c48', r=8, abr=11, H=17, legL=20, seed=64, upper=drider_up(False), legr=1.3)
S('cavern-hunting-spider', W=120, Ht=74, m='#4a4038', ab='#5a4c3c', r=11, abr=15, H=26, legL=32, eye='#8af0c0', seed=65, legr=2, mark=lambda c, x, y, r: [c.limb([(x - 8 + i * 5, y - 8, 1, r + 2), (x - 6 + i * 5, y + 5, 1, r + 2)], Mat('#8a7a5a')) for i in range(4)])
S('spider-broodmother', W=140, Ht=94, m='#33222a', ab='#4a2430', r=14, abr=25, H=30, legL=35, eye='#ff4a3a', seed=66, legr=2.4, hourglass='#ff3a2a', post=lambda c, s: [(c.ball(s.hip[0] + dx, s.hip[1] + dy, 4, 4, Mat('#d8ccb0', dither=.2), 30, rz=2), c.px(s.hip[0] + dx, s.hip[1] + dy, '#6a3a2a')) for dx, dy in ((8, -14), (14, -6), (1, -18), (16, 4))])
KT = Mat('#5a7a7c', tex='scale', dither=.25)
H('kuo-toa-deepguard', W=102, Ht=80, H=62, w=1.15, hunch=.4, stance=1.35, head=1.2, seed=67, legs=KT, boot=None, claws='#c8d8c0', torso=KT, plate='bronze', skirt=Mat('#6a5a3a'), belt='leather', hd=lambda c, s: fish(c, s, KT), arm=KT, ba=('guard', 'grip'), off=lambda c, s, h: shield(c, h, 'round', 9, z=2, face=Mat('#c8a890'), rim='bronze', boss='bone'), wpn=W_(spear, 62, 2, up=27, down=18, head=8, w=2, barbs=True, tip='bronze'))


def fish(c, s, m, eye='#ffe04a'):
    x, y = s.head; r = s.hr; f = s.f; c.limb([(*s.neck, 4.5, 1), (x, y, 5, 3)], m); c.ball(x + f * 1, y, r * 1.2, r * .95, m, 7); c.ball(x + f * r * .8, y + r * .3, r * .7, r * .5, m, 9)
    c.poly([(x - f * 2, y - r * .7), (x - f * r * 1.4, y - r * 1.7), (x - f * r * 1.5, y + r * .2)], Mat('#8a4a4a', dither=.2), 6, bevel=1.2)
    c.ball(x + f * r * .3, y - r * .35, 2.8, 2.8, Mat(eye, dither=.1), 14, rz=1.6); c.px(x + f * r * .3, y - r * .35, INK); c.px(x + f * r * .3, y - r * .35 - 1, INK)
    for i in range(int(r * 1.2)): c.px(x + f * (r * .2 + i), y + r * .55, INK if i % 3 else '#e8ecd0')


@cast('gloaming-eye', hover=14)
def gloaming_eye(p):
    c = Canvas(76, 62, 68); st = p == 'strike'; b = 1 if p == 'breath' else 0; cx, cy = 40 - (6 if st else -3 if p == 'hurt' else 0), 32 + b; m = Mat('#5a4a68', dither=.4, tex='grit')
    for i in range(6): a = math.radians(200 + i * 28); c.limb([(cx + 9 * math.cos(a), cy + 9 * math.sin(a), 1.7, -2), (cx + 17 * math.cos(a + .12 * (b * 2 - 1)), cy + 17 * math.sin(a), 1.2, -2), (cx + 22 * math.cos(a), cy + 22 * math.sin(a + .1), 1.4, -2)], m); c.px(cx + 22 * math.cos(a) - .5, cy + 22 * math.sin(a + .1) - .5, '#ffb0ff')
    c.ball(cx, cy, 14, 13, m, 0); r = 9.4 if st else 7.6
    c.ball(cx - 4, cy, r + .8, r, 'white', 9, rz=3); c.ball(cx - 6, cy, r * .56, r * .6, Mat('#a040e0', glow=True, dither=.2), 13, rz=2); c.ball(cx - 6.5, cy, r * .2, r * .45, VOID, 16, rz=.5); c.px(cx - 8, cy - 3, '#ffffff'); c.glow(cx - 6, cy, 20 if st else 13, '#b050ff', .7)
    for i in range(5): c.px(cx - 6 + i * 3, cy + 10, '#e8dcae'); c.px(cx - 6 + i * 3, cy + 11, '#e8dcae')
    return c.render()


# ------------------------------------------------------------ the coven
VSK = Mat('#c0b4b8', dither=.2)
H('bodhi-spawn', W=118, Ht=94, H=74, w=.95, seed=69, legs=None, robe=Mat('#5a1426'), flare=1.35, torso='black', plate=None, belt='gold', cape=Mat('#1c1420'), hd=lambda c, s: (h_human(c, s, VSK, hair=Mat('#1c1620'), long=26, eye='#ff2a3a', brow='#1c1218', mouth='#a01428', glow=.6), c.px(s.head[0] - 4, s.head[1] + 5, '#ffffff'), c.px(s.head[0] - 2, s.head[1] + 5, '#ffffff'), c.poly([(s.neck[0] - 7, s.neck[1] + 3), (s.neck[0] - 11, s.neck[1] - 7), (s.neck[0] - 3, s.neck[1])], 'red', 2), c.poly([(s.neck[0] + 5, s.neck[1] + 3), (s.neck[0] + 12, s.neck[1] - 9), (s.neck[0] + 10, s.neck[1] + 5)], 'red', 2)), arm=VSK, sleeve=Mat('#5a1426'), wide=5, aclaws='black', fa=('claw', 'thrust'), ba=('cast', 'aim'), post=lambda c, s: motes(c, s, '#ff2a4a', 9, 32, 5))
B('shadow-hound', W=104, Ht=62, H=29, L=35, m=Mat('#2c2638', tex='fur', dither=.4), chest=9.5, rump=7, eye='#c090ff', spine=Mat('#43385a'), fade=(9, 0), post=lambda c, s: motes(c, s, '#8a60d0', 8, 26, 3, .7), seed=70)
RAK = Mat('#c87a2c', dither=.4)
H('rakshasa', W=112, Ht=90, H=72, w=1.1, seed=71, robe=Mat('#5a1f5a'), flare=1.35, tabard=Mat('#d0a040', dither=.2), tab=.35, belt='gold', hd=lambda c, s: tiger(c, s, RAK), arm=RAK, sleeve=Mat('#5a1f5a'), wide=6, cuff='gold', aclaws='bone', pad='gold', padr=4.6, fa=('cast', 'thrust'), ba=('cast', 'fwd'), off=lambda c, s, h: orb(c, h, '#ff9a3a', 3, 14))


def tiger(c, s, m):
    x, y = s.head; r = s.hr; f = s.f; s.skull(m, jaw=1.1, rx=1.08); c.ball(x + f * r * .75, y + r * .4, r * .5, r * .42, Mat('#e8d8b8', dither=.1), 10, rz=2.6)
    for sd, z in ((-f, 9), (f * .5, 4)): c.ball(x + sd * r * .7, y - r * .85, 2.8, 2.8, m, z)
    for i in range(3): c.line(x - f * (1 - i * 3), y - r * .9 + abs(i - 1), x - f * (1 - i * 3), y - r * .5, '#2a1410'); c.line(x - f * (r * .9 - i), y - 1 + i * 3, x - f * (r * .4), y + i * 3, '#2a1410')
    eyes(c, x, round(y - r * .1), f, '#b8f04a', gap=5, glow=.6, brow=INK); c.px(x + f * r * 1.1, y + r * .1, '#7a2a2a'); c.px(x + f * r * .95, y + r * .1, '#7a2a2a'); c.px(x + f * r * .7, y + r * .8, '#ffffff'); c.px(x + f * r * 1.05, y + r * .8, '#ffffff')


# ------------------------------------------------------------ the fallen elven city
ELF = Mat('#d0b890', dither=.2); LEAF = Mat('#4a6a44', spec=.3, dither=.2)


def elf(**k):
    d = dict(W=104, Ht=84, H=67, w=.92, legs=Mat('#3c4a38'), boot='darkleather', torso=LEAF, plate=LEAF, trim='gold', skirt=Mat('#6a4a70'), belt='gold', hd=lambda c, s: h_human(c, s, ELF, hair=Mat('#c8a858'), long=14, eye='#d070ff', brow='#8a6a3a', ears=ELF, glow=.5), arm=ELF, sleeve=LEAF, pad='gold', padr=4, cuff='leather', post=lambda c, s: motes(c, s, '#c070ff', 5, 24, 3)); d.update(k); return d


H('suldanessellar-archer', **elf(seed=72, cape=Mat('#4a3a5a'), fa=('draw', 'draw'), ba=('fwd', 'aim'), off=lambda c, s, h: bow(c, h, -1, r=20, drawn=.75 if s.st else .35, z=4)))
H('suldanessellar-bladesinger', **elf(seed=73, sash=Mat('#8a4aa0'), hd=lambda c, s: h_human(c, s, ELF, hair=Mat('#8a3a28'), long=20, eye='#d070ff', brow='#5a2a1a', ears=ELF, glow=.5), ba=('cast', 'fwd'), off=lambda c, s, h: c.glow(h[0] - 2, h[1] - 2, 11, '#c070ff', .8), wpn=W_(sword, 48, 4, L=30, w=1.7, curve=3, glow='#c070ff')))
H('suldanessellar-warpriest', **elf(seed=74, H=72, Ht=90, w=1.08, legs=None, robe=Mat('#4c5a48'), flare=1.3, tabard=Mat('#7a4a8a'), tab=.42, skirt=None, plate='gold', hd=lambda c, s: (h_human(c, s, ELF, hair=Mat('#b8b4a8'), long=16, eye='#d070ff', ears=ELF, glow=.5), s.helm('gold', 'cap'), [c.poly([(s.head[0] + sd * 6, s.head[1] - 5), (s.head[0] + sd * 14, s.head[1] - 14), (s.head[0] + sd * 8, s.head[1] - 1)], 'gold', 10 if sd > 0 else 4) for sd in (-1, 1)]), ba=('guard', 'grip'), off=lambda c, s, h: shield(c, h, 'kite', 9, z=2, face=LEAF, rim='gold'), fa=('ready', 'swing'), wpn=W_(mace, 55, -2, L=20, r=4, head='gold')))
BARK = Mat('#6a4c34', tex='grain', dither=.4)


def leafcrown(c, s, m, n=9, r=8, z=9, seed=0):
    x, y = s.head
    for i in range(n): a = math.radians(20 + i * 140 / (n - 1)); c.ball(x + r * math.cos(a) * 1.15, y - 2 - r * math.sin(a), 3.6, 2.8, m, z + (i % 3), rot=i * 40)


H('defiled-dryad', W=100, Ht=84, H=66, w=.88, seed=75, robe=Mat('#5a4a3a', tex='grain', dither=.3), flare=1.25, torso=BARK, hd=lambda c, s: (h_human(c, s, Mat('#8a9a6a', dither=.3), eye='#e04aa0', brow='#3a3a20', glow=.6), leafcrown(c, s, Mat('#8a4a2a', dither=.3))), arm=BARK, aclaws='wood', fa=('claw', 'thrust'), ba=('cast', 'aim'), post=lambda c, s: (motes(c, s, '#e04aa0', 7, 26, 2), [c.limb([(s.cx + i * 7, s.gy - 3, 1.6, 6), (s.cx + i * 11, s.gy - 1, .8, 6)], 'wood') for i in (-2, -1, 1, 2)]))


@cast('defiled-treant')
def treant(p):
    c = Canvas(150, 134, 76); st, hu = p == 'strike', p == 'hurt'; b = 1 if p == 'breath' else 0; cx = 82 - (6 if st else -4 if hu else 0); gy = 131; m = Mat('#54402e', tex='grain', dither=.4); lf = Mat('#6a3a3a', dither=.4); lf2 = Mat('#4c4a2c', dither=.4)
    for i, (dx, r) in enumerate(((-26, 5), (-12, 7), (10, 7), (26, 5))): c.limb([(cx + dx * .35, gy - 34, r + 4, -2 + i % 2), (cx + dx * .7, gy - 14, r + 1, i % 2), (cx + dx * 1.3, gy - 2, r * .5, i % 2)], m)
    c.limb([(cx, gy - 26, 17, 0), (cx + 2, gy - 52 + b, 15, 0), (cx - 2, gy - 78 + b, 16, 0)], m)
    for sd, z in ((1, -8), (-1, 10)):
        sh = (cx + sd * 12, gy - 74 + b); e = (cx + sd * (32 if not (st and sd < 0) else 36), gy - 62 + b); h = (cx + sd * (40 if not (st and sd < 0) else 62), gy - 36 + b - (16 if st and sd < 0 else 0))
        c.limb([(*sh, 8, z), (*e, 6, z), (*h, 4.5, z)], m)
        for i in (-1, 0, 1): c.limb([(*h, 2.6, z), (h[0] + sd * 7 + i * 3, h[1] + 7 + i * 3 * sd, 1.6, z), (h[0] + sd * 10 + i * 6, h[1] + 15, .5, z)], m)
    for i, (dx, dy, r) in enumerate(((-22, -96, 13), (0, -108, 16), (22, -98, 14), (-34, -84, 10), (34, -86, 11), (10, -92, 12), (-10, -94, 12))): c.ball(cx + dx, gy + dy + b, r, r * .78, lf if i % 2 else lf2, -6 + i, tex=None) if False else c.ball(cx + dx, gy + dy + b, r, r * .78, lf if i % 2 else lf2, -6 + i)
    fx, fy = cx - 6, gy - 66 + b
    for ex in (fx - 6, fx + 5): c.ball(ex, fy, 3.4, 2.6, VOID, 17, rz=.4); c.px(ex - 1, fy, '#ff5aa0'); c.px(ex, fy, '#ff5aa0'); c.glow(ex, fy, 9, '#ff3a90', .9)
    c.limb([(fx - 9, fy - 5, 1.8, 17), (fx - 2, fy - 3, 1.6, 17)], m); c.limb([(fx + 2, fy - 3, 1.6, 17), (fx + 9, fy - 6, 1.8, 17)], m)
    c.poly([(fx - 8, fy + 9), (fx - 3, fy + 7), (fx + 1, fy + 10), (fx + 7, fy + 7), (fx + 5, fy + (17 if st else 14)), (fx - 5, fy + (18 if st else 14))], VOID, 17)
    for i, (dx, dy) in enumerate(((3, 28), (-8, 40), (9, 18))): c.ball(cx + dx, gy - 74 + dy, 3.6, 3, Mat('#c04a80', glow=True, dither=.2), 17, rz=1); c.glow(cx + dx, gy - 74 + dy, 9, '#ff3a90', .5)
    return c.render()


G('palace-golem', m=Mat('#b0b4a0', tex='grit', dither=.4), joint=Mat('#4a5a44'), core='#b060ff', eye='#d080ff', moss='moss', H=90, W=132, Ht=108, seed=77, hd=lambda c, s: (h_stone(c, s, Mat('#b0b4a0', tex='grit', dither=.4), '#d080ff'), crown_(c, s, 'gold', gem=None, n=5, tall=5)))
SMR = Mat('#6a645c', dither=.5)
H('gravesmoke-revenant', W=104, Ht=86, H=68, hover=5, seed=78, float_=4, robe=Mat('#4a4844', dither=.4), flare=1.3, fade=(20, 0), torso=None, pre=lambda c, s: bones(c, s, legs=False), cape=Mat('#33312f'), hd=lambda c, s: (h_skull(c, s, eye='#ff8a3a'), s.hood(Mat('#4a4844', dither=.4), void=False, z=5)), arm='bone', sleeve=Mat('#4a4844', dither=.4), wide=5, armr=2, aclaws='bone', fa=('claw', 'thrust'), ba=('cast', 'fwd'), post=lambda c, s: [c.glow(s.cx - 20 + i * 8, s.gy - 4 - (i % 3) * 5, 9, '#8a8078', .35) for i in range(6)])
H('burning-dead', W=98, Ht=82, H=64, torso=None, seed=79, pre=lambda c, s: (bones(c, s, Mat('#5a4238', dither=.3)), flames(c, s.chest[0], s.chest[1] + 4, 13, 9)), hd=lambda c, s: (h_skull(c, s, Mat('#6a5042', dither=.3), eye='#fff0a0', glow=.8), flames(c, s.head[0] + 1, s.head[1] - 5, 7, 5, z=2)), arm=Mat('#5a4238', dither=.3), armr=1.7, aclaws='bone', fa=('claw', 'thrust'), ba=('claw', 'aim'), post=lambda c, s: motes(c, s, '#ffb04a', 10, 24, 1))


def flames(c, x, y, w, n=7, h=11, z=-6, col=('#c8401c', '#ff9a2a', '#ffe88a')):
    a, b2, d = (Mat(q, glow=True, dither=.15) for q in col)
    for i in range(n):
        t = -1 + 2 * i / max(1, n - 1); hh = h * (1.25 - abs(t) * .7) * (.75 + .5 * ((i * 3) % 4) / 4); px_ = x + t * w
        c.poly([(px_ - 2.8, y), (px_ - 1.6 + (i % 2), y - hh * .6), (px_ + (1.5 if i % 2 else -1.5), y - hh), (px_ + 2.8, y)], a if i % 2 else b2, z + (i % 2)); 
        if abs(t) < .6: c.poly([(px_ - 1.4, y), (px_, y - hh * .55), (px_ + 1.4, y)], d, z + 2)
    c.glow(x, y - h * .4, w * 1.8, col[1], .55)


# ------------------------------------------------------------ the siege
H('gromnir-defender', W=108, Ht=86, H=68, w=1.25, stance=1.25, seed=80, legs='darkleather', boot='iron', torso='darkleather', plate='rust', skirt='leather', belt='leather', cape=Mat('#4a3a34'), hd=lambda c, s: (h_human(c, s, Mat('#7a8a5a', dither=.2), hair=Mat('#2a2420'), beard=Mat('#2a2420'), eye='#ffcf4a', scar=True), [c.limb([(s.head[0] - 6 + i * 4, s.head[1] + 5, 1, 15), (s.head[0] - 6 + i * 4, s.head[1] + 2, .5, 15)], 'bone') for i in (0, 1)], s.helm('iron', 'cap')), arm=Mat('#7a8a5a', dither=.2), armr=3.2, pad='rust', padr=5.8, cuff='iron', ba=('guard', 'grip'), off=lambda c, s, h: shield(c, h, 'round', 9.5, z=2, face='wood', rim='iron'), wpn=W_(sword, 52, 0, L=28, w=2.4, blade='iron', hilt='iron'))
H('saradush-marauder', W=100, Ht=82, H=64, w=1.05, seed=81, legs=Mat('#4a3f38'), boot='leather', torso='leather', plate=None, skirt='leather', belt='darkleather', sash='red', hd=lambda c, s: (h_human(c, s, 'skin', eye='#6a4a2a', scar=True), s.helm('iron', 'nasal')), arm='skin', sleeve='linen', cuff='leather', pad='leather', ba=('low', 'fwd'), off=lambda c, s, h: staff(c, h, -1, 100, up=10, down=5, z=2, orb='#ff8a2a', orbr=2.6), wpn=W_(axe, 48, 0, L=20))
FGS = Mat('#8a3a2a', dither=.35); FGB = Mat('#e0702a', glow=True, dither=.3)


def giant(**k):
    d = dict(W=140, Ht=122, H=102, w=1.35, stance=1.3, legs='darkleather', boot='iron', legr=3.8, torso=FGS, plate='darksteel', skirt='darkleather', belt='leather', hd=lambda c, s: h_human(c, s, FGS, hair=FGB, beard=FGB, wild=5, eye='#ffe04a', brow='#e0702a', glow=.4), arm=FGS, armr=3.6, pad='darksteel', padr=5.8, cuff='iron'); d.update(k); return d


H('fire-giant', **giant(seed=82, ba=('grip', 'fwd'), wpn=W_(sword, 55, -2, L=44, w=4, blade='darksteel', hilt='iron')))
H('fire-giant-shaman', **giant(seed=83, H=96, Ht=120, legs=None, robe=Mat('#5a2a20'), flare=1.35, plate=None, torso=FGS, tabard=Mat('#c05a24', dither=.2), tab=.36, skirt=None, pad='fur', hd=lambda c, s: (h_human(c, s, FGS, beard=FGB, eye='#ffe04a', brow='#e0702a', glow=.6), h_antlers(c, s)), ba=('cast', 'fwd'), off=lambda c, s, h: (flames(c, h[0] - 2, h[1], 5, 5, 12, z=4)), fa=('ready', 'thrust'), wpn=lambda c, s, h: staff(c, h, -1, 82 if not s.st else 25, up=36, down=44, top='skull', orb=None)))


def h_antlers(c, s, m='oldbone'):
    x, y = s.head; k = s.k
    for sd in (-1, 1): c.limb([(x + sd * 6 * k, y - 5 * k, 2 * k, 12), (x + sd * 12 * k, y - 11 * k, 1.6 * k, 12), (x + sd * 11 * k, y - 19 * k, .7 * k, 12)], m); c.limb([(x + sd * 11 * k, y - 11 * k, 1.3 * k, 12), (x + sd * 18 * k, y - 14 * k, .6 * k, 12)], m)
    c.ball(x, y - 6 * k, 7 * k, 3 * k, m, 13)


H('fire-giant-warlord', **giant(seed=84, H=108, W=156, Ht=130, w=1.42, cape=Mat('#6a1c18'), plate='black', trim='gold', knee='gold', skirt='red', belt='gold', pad='black', padr=6.6, cuff='gold', hd=lambda c, s: (h_human(c, s, FGS, beard=FGB, eye='#ffe04a', brow='#e0702a', glow=.5), s.helm('black', 'horned', trim='gold')), ba=('low', 'fwd'), fa=('ready', 'swing'), wpn=W_(axe, 58, -2, L=40, double=True, size=1.9, back=16, head='darksteel')))
H('yaga-shura', **giant(seed=85, H=116, W=172, Ht=142, w=1.5, cape=Mat('#3a1414'), plate='darksteel', trim='gold', knee='gold', skirt='black', belt='gold', pad='darksteel', padr=7, cuff='gold', hd=lambda c, s: (h_human(c, s, FGS, beard=FGB, wild=6, hair=FGB, eye='#fff0a0', brow='#ff9a3a', glow=.8), crown_(c, s, 'black', gem='#ffb04a', tall=7)), ba=('low', 'fwd'), fa=('ready', 'swing'), wpn=W_(hammer, 58, -4, L=44, w=9, h=13, back=18, head='black', core='#ff7a2a'), post=lambda c, s: (c.poly([(s.chest[0] - 6, s.chest[1] - 7), (s.chest[0] + 3, s.chest[1] - 8), (s.chest[0] + 5, s.chest[1] + 3), (s.chest[0] - 1, s.chest[1] + 9), (s.chest[0] - 8, s.chest[1] + 2)], VOID, 17), c.glow(s.chest[0] - 1, s.chest[1], 16, '#ff6a2a', .8), motes(c, s, '#ffb04a', 14, 50, 3))))
HGS = Mat('#9a7a5c', dither=.35)
H('half-giant-siegebreaker', W=130, Ht=106, H=88, w=1.45, hunch=.2, stance=1.35, seed=86, legs='leather', boot='iron', legr=4, torso=HGS, plate='iron', skirt='darkleather', belt='leather', sash='iron', hd=lambda c, s: (h_human(c, s, HGS, beard=Mat('#4a3020'), eye='#6a4a2a', scar=True), s.helm('iron', 'cap')), arm=HGS, armr=4, pad='iron', padr=6.4, cuff='iron', ba=('grip', 'fwd'), fa=('ready', 'swing'), wpn=W_(hammer, 55, -4, L=34, w=8, h=10, back=14, head='iron'))
H('ashen-marshal', W=122, Ht=100, H=82, w=1.18, stance=1.2, seed=87, cape=Mat('#5a4a44'), legs='darksteel', boot='darksteel', knee='bronze', torso='darksteel', plate='darksteel', trim='bronze', skirt=Mat('#4a3c38'), belt='bronze', hd=lambda c, s: (h_skull(c, s, Mat('#a89a8a'), eye='#ff7a2a', glow=.8), s.helm('darksteel', 'cap', trim='bronze'), c.limb([(s.head[0], s.head[1] - 9, 2, 9), (s.head[0] + 6, s.head[1] - 15, 2.6, 9), (s.head[0] + 14, s.head[1] - 11, 1.2, 9)], Mat('#c0502a', dither=.2))), arm='darksteel', pad='bronze', padr=6, cuff='bronze', glove='black', ba=('fwd', 'fwd'), off=lambda c, s, h: banner(c, h, s, '#8a2a1c'), wpn=W_(sword, 55, 2, L=34, w=2.8, blade='darksteel', glow='#ff7a2a'), post=lambda c, s: motes(c, s, '#ff9a4a', 12, 36, 2))


def banner(c, h, s, col='#8a2a1c'):
    c.limb([(h[0], s.gy - 2, 1.2, -9), (h[0], h[1] - 42, 1.2, -9)], 'wood'); c.poly([(h[0], h[1] - 40), (h[0] + 20, h[1] - 38), (h[0] + 17, h[1] - 28), (h[0] + 21, h[1] - 18), (h[0], h[1] - 17)], Mat(col, dither=.2), -11, dome=.4); c.ball(h[0], h[1] - 43, 2.2, 2.2, 'bronze', -8)


CNS = Mat('#5c4c46', dither=.4, tex='grit')
H('ember-conscript', W=98, Ht=80, H=62, seed=88, legs=CNS, boot='iron', torso=CNS, plate='iron', skirt=Mat('#4a3a34'), belt='darkleather', hd=lambda c, s: (h_skull(c, s, CNS, eye='#ff9a3a', glow=.8), s.helm('iron', 'nasal')), arm=CNS, pad='iron', ba=('guard', 'grip'), off=lambda c, s, h: shield(c, h, 'round', 7.5, z=2, face='iron', rim='rust'), wpn=W_(sword, 45, 0, L=22, blade='rust'), post=lambda c, s: (c.glow(s.chest[0], s.chest[1] + 3, 9, '#ff7a2a', .6), motes(c, s, '#ff9a4a', 6, 20, 2)))
H('pyre-chaplain', W=104, Ht=88, H=68, seed=89, robe=Mat('#3c302e'), flare=1.4, tabard=Mat('#a03c1c', dither=.2), tab=.42, belt='bronze', hd=lambda c, s: (s.hood(Mat('#3c302e'), eye='#ff9a3a', peak=4), flames(c, s.head[0] + 2, s.head[1] - 7, 6, 5, 9, z=-3)), arm=CNS, sleeve=Mat('#3c302e'), wide=5, ba=('cast', 'fwd'), off=lambda c, s, h: flames(c, h[0] - 1, h[1], 4, 4, 10, z=4), fa=('ready', 'swing'), wpn=lambda c, s, h: censer(c, h, s))


def censer(c, h, s, col='#ff8a2a', m='bronze'):
    e = (h[0] - (16 if s.st else 3), h[1] + (8 if s.st else 16)); chain(c, h[0], h[1], e[0], e[1], m, sag=1); c.ball(e[0], e[1] + 4, 4.4, 4, mm(m), 14); c.ball(e[0], e[1] + 1, 2.4, 1.6, mm(m), 16)
    for i in (-2, 0, 2): c.px(e[0] + i, e[1] + 4, col)
    c.glow(e[0], e[1] + 4, 10, col, .7); [c.glow(e[0] + 3 + i * 4, e[1] - 3 - i * 5, 5, '#b0a090', .3) for i in range(3)]


H('slagbound-legionary', W=106, Ht=86, H=68, w=1.2, seed=90, legs='darksteel', boot='darksteel', torso='darksteel', plate=Mat('#4a3c3c', tex='lava', dither=.3), skirt='darksteel', belt='iron', hd=lambda c, s: s.helm('darksteel', 'great', eye='#ff9a3a'), arm='darksteel', pad='darksteel', padr=6, cuff='iron', ba=('guard', 'grip'), off=lambda c, s, h: shield(c, h, 'tower', 9.5, z=2, face=Mat('#5a3a30', tex='lava'), rim='darksteel'), wpn=W_(spear, 55, 2, up=30, down=20, head=9, w=2.6, tip=Mat('#ff9a3a', glow=True)))
G('slag-colossus', m=Mat('#4a3a38', tex='lava', dither=.4), joint=Mat('#c04a1c', glow=True, dither=.2), core='#ffb04a', eye='#ffe08a', H=104, W=152, Ht=124, w=1.08, fist=1.2, seed=91, post=lambda c, s: motes(c, s, '#ffb04a', 14, 48, 2))
B('cinderwake-hound', W=106, Ht=66, H=29, L=36, m=Mat('#4a3632', tex='fur', dither=.4), chest=10, rump=7.5, eye='#ffe08a', mane=Mat('#e0601c', glow=True, dither=.2), post=lambda c, s: (c.glow(s.chest[0], s.chest[1] - 9, 16, '#ff7a2a', .5), motes(c, s, '#ffb04a', 8, 26, 2)), seed=92)
