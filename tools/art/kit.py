"""Templates. hum() covers anything on two legs; the rest cover beasts, spiders, dragons, orbs and blobs."""
import math
from sculpt import *
from sculpt import _hex
from rig import *
import rig

VOID = Mat('#120c14', dither=0, ramp_=[(10, 6, 12)] * 3 + [(16, 10, 18)] * 2 + [(24, 15, 24)] * 2)


def mm(x, **k):
    return x if isinstance(x, Mat) else (M[x] if x in M else Mat(x, **k))


# ---------------------------------------------------------------- monster heads
def h_goblin(c, s, skin, eye='#ffd23a', nose=6, tusks=False, brow='#26320f'):
    f, k = s.f, s.k; s.skull(skin, jaw=1.15); x, y = s.head
    if nose: c.limb([(x + f * 4 * k, y + 1 * k, 2 * k, 11), (x + f * (4 + nose) * k, y + 3 * k, 1.3 * k, 11)], skin)
    eyes(c, x - f * 1, round(y - 1.5 * k), f, eye, gap=5, glow=.35, brow=brow)
    for i in range(7): c.px(x + f * (i + .5), y + 5 * k, INK if i % 2 else '#efe2b8')
    if tusks:
        for i in (1, 6): c.limb([(x + f * i * k, y + 5.5 * k, 1.1 * k, 12), (x + f * (i + .6) * k, y + 2 * k, .5 * k, 12)], 'bone')


def h_brute(c, s, skin, eye='#ff5a2a', maw=True, brow=INK, tusks=True):
    f, k, r = s.f, s.k, s.hr; s.skull(skin, jaw=1.35, rx=1.08); x, y = s.head
    c.ball(x + f * r * .8, y + r * .35, r * .55, r * .42, skin, 9, rz=3)
    c.px(x + f * r * 1.2, y + r * .1, INK); c.px(x + f * r * .95, y + r * .1, INK)
    eyes(c, x - f * .5, round(y - r * .28), f, eye, gap=max(4, round(r * .7)), glow=.3, brow=brow)
    if maw:
        n = int(r * 1.35)
        for i in range(n): c.px(x + f * (i + r * .05), y + r * .78, INK)
        for i in (1, n - 2): c.px(x + f * (i + r * .05), y + r * .78 + (-1 if tusks else 1), '#f0e4c0'); c.px(x + f * (i + r * .05), y + r * .78 + (-2 if tusks else 0), '#f0e4c0')


def h_skull(c, s, m='bone', eye='#ff9a3a', jaw=.9, glow=.35, crack=False):
    f, k, r = s.f, s.k, s.hr; s.skull(m, jaw=jaw, neck=False); x, y = s.head
    c.limb([(*s.neck, 1.6 * k, 1), (x - f * k, y + 2 * k, 1.6 * k, 2)], m)
    for ex in (x + f * r * .05, x + f * r * .78):
        c.ball(ex, y - .1 * r, r * .3, r * .32, VOID, 13, rz=.3)
        if eye: c.px(ex - .5, y - .5, eye); c.glow(ex, y, 3.2 * k, eye, glow)
    c.px(x + f * r * .55, y + r * .38, INK)
    n = int(r * 1.1)
    for i in range(n): c.px(x + f * (r * .0 + i), y + r * .82, INK if i % 2 else '#efe2b8')
    if crack: c.line(x - f * 2, y - r, x, y - r * .4, '#4a3a30')


def h_ghoul(c, s, skin, eye='#d8f07a', hair=None):
    f, k, r = s.f, s.k, s.hr; s.skull(skin, jaw=.95, ry=1.05); x, y = s.head
    for ex in (x + f * r * .1, x + f * r * .8): c.ball(ex, y - .12 * r, r * .26, r * .24, VOID, 13, rz=.3); c.px(ex - .5, y - .8, eye); c.glow(ex, y, 3, eye, .4)
    n = int(r * 1.15)
    for i in range(n):
        for j in range(2): c.px(x + f * (r * .05 + i), y + r * .5 + j, INK)
        if i % 2 == 0: c.px(x + f * (r * .05 + i), y + r * .5, '#e8dcae'); 
        else: c.px(x + f * (r * .05 + i), y + r * .5 + 2, '#e8dcae')
    if hair: s.hair(hair, long=9, wild=0)


def h_demon(c, s, skin, eye='#ffd23a', horn=9, hornm='bone', out=.7, curl=.2, maw=True):
    f, k, r = s.f, s.k, s.hr; s.skull(skin, jaw=1.1); x, y = s.head
    c.ball(x + f * r * .75, y + r * .3, r * .42, r * .34, skin, 9.5, rz=2.4)
    s.horns(hornm, L=horn, out=out, curl=curl); s.ears(skin, 6, .5)
    eyes(c, x - f * .5, round(y - r * .22), f, eye, gap=max(4, round(r * .65)), glow=.55, brow=INK)
    if maw:
        for i in range(int(r)): c.px(x + f * (i + r * .1), y + r * .72, INK if i % 2 else '#f4e8c4')


def h_lizard(c, s, skin, eye='#ffd23a', L=9, horn=True, frill=None, open_=False):
    f, k, r = s.f, s.k, s.hr; s.skull(skin, jaw=.9); x, y = s.head
    d = 2.6 * k if (open_ or s.st) else 0
    c.limb([(x + f * r * .2, y + r * .55 + d, r * .42, 7), (x + f * (r * .3 + L * .85 * k), y + r * .66 + d * 1.4, 1.5 * k, 7)], skin)
    if d: 
        for i in range(int(L * .7 * k)): c.px(x + f * (r * .7 + i), y + r * .55 + d * .4, '#8a2020')
    c.limb([(x + f * r * .1, y, r * .72, 8), (x + f * (r * .3 + L * k), y + r * .30, 2.1 * k, 9)], skin)
    c.px(x + f * (r * .3 + (L + .6) * k), y + r * .12, INK)
    for i in range(int(L * .8 * k)):
        if i % 2 == 0: c.px(x + f * (r * .6 + i), y + r * .58 + d * .2, '#efe2b8')
    ex = x + f * r * .42; c.px(ex, y - r * .32, eye); c.px(ex + f, y - r * .32, eye); c.px(ex, y - r * .32 - 1, INK); c.px(ex + f, y - r * .32 - 1, INK); c.glow(ex + .5, y - r * .3, 3.5, eye, .35)
    if horn: s.horns('bone', L=6, out=-.2, up=.5, r=1.4)
    if frill: 
        for i in range(4): c.poly([(x - f * r * .3 * i * .6, y - r * .8 + i * 3 * k), (x - f * (r * .9 + 4 * k), y - r * 1.2 + i * 4 * k), (x - f * r * .7, y - r * .3 + i * 3 * k)], frill, 3)


def h_mask(c, s, m='white', eye=INK, mouth='#8a1f2a', smile=1, hood=None, glow=None, trim=None):
    f, k, r = s.f, s.k, s.hr; x, y = s.head
    if hood: s.hood(hood, void=False)
    else: s.skull('black')
    c.ball(x + f * r * .22, y + r * .08, r * .84, r * 1.05, m, 12, rz=3)
    for ex in (x + f * r * .02, x + f * r * .7):
        c.px(ex - 1, y - r * .1, eye); c.px(ex, y - r * .1, eye); c.px(ex - .5, y - r * .1 - 1, eye)
        if glow: c.glow(ex, y - r * .1, 4, glow, .6)
    for i in range(5): c.px(x + f * (r * .0 + i), y + r * .62 - (smile if i in (0, 4) else 0), mouth)
    if trim: c.limb([(x + f * r * .22 - r * .8, y - r * .5, 1, 14), (x + f * r * .22 + r * .8, y - r * .5, 1, 14)], trim)


def h_void(c, s, hood='black', eye='#9fe8ff', peak=4, glow=.9): s.hood(hood, eye=eye, peak=peak, glow=glow)


def h_stone(c, s, m='stone', eye='#8fe6c8', glow=.7, jaw=True):
    f, k, r = s.f, s.k, s.hr; x, y = s.head
    c.poly([(x - r * .95, y - r * .8), (x + r * .8, y - r * .95), (x + r * 1.05, y + r * .3), (x + r * .7, y + r * 1.0), (x - r * .8, y + r * .95), (x - r * 1.1, y)], m, 8, bevel=r * .55, dome=.5)
    c.limb([(x + f * r * -.3, y - r * .28, 1.3 * k, 13), (x + f * r * 1.0, y - r * .2, 1.3 * k, 13)], m)
    eyes(c, x - f * .5, round(y), f, eye, gap=max(3, round(r * .6)), glow=glow)
    if jaw:
        for i in range(int(r * .9)): c.px(x + f * i, y + r * .6, INK)


def h_human(c, s, skin='skin', hair=None, long=0, beard=None, eye='#6a4a2a', wild=0, crown=None, scar=False, ears=None, old=False, brow='#3a2218', glow=0, mouth='#7a3a30'):
    s.skull(skin, jaw=.92); x, y = s.head; human_face(c, x, y, s.f, skin, eye, brow, beard, mouth, scar=scar, old=old)
    if glow: c.glow(x + s.f * 3, y, 6, eye, glow)
    if hair: s.hair(hair, long=long, wild=wild)
    if ears: s.ears(ears, 7, .5, z=9)
    if crown: crown_(c, s, crown)


def crown_(c, s, m='gold', gem='#c02030', n=5, tall=5):
    x, y = s.head; r, k = s.hr, s.k; yy = y - r * .62
    for i in range(n):
        t = -1 + 2 * i / (n - 1); px_ = x + t * r * 1.0
        c.poly([(px_ - 1.9 * k, yy + 1), (px_, yy - (tall + (2 if i == n // 2 else 0)) * k), (px_ + 1.9 * k, yy + 1)], m, 14 - abs(t) * 3, bevel=1)
    c.limb([(x - r * 1.08, yy + .5, 1.4 * k, 12), (x, yy + 1.2, 1.4 * k, 15), (x + r * 1.08, yy + .5, 1.4 * k, 12)], m)
    if gem: c.px(x + s.f * 1, yy + 1, gem); c.px(x + s.f * 2, yy + 1, gem)


def halo(c, s, m='gold', r=11, broken=False, z=-14):
    x, y = s.head; n = 26
    for i in range(n):
        if broken and i in (3, 4, 5, 11): continue
        a, b = math.radians(i * 360 / n), math.radians((i + 1) * 360 / n)
        c.limb([(x + r * math.cos(a), y - 1 + r * math.sin(a), 1.1, z), (x + r * math.cos(b), y - 1 + r * math.sin(b), 1.1, z)], m)


# ---------------------------------------------------------------- body parts
def wings(c, s, m, span=30, up=22, kind='bat', z=-13, bone=None, droop=0, far=True):
    f, k = s.f, s.k; x, y = s.chest; y -= 3 * k
    flap = -10 if s.st else 4 if s.hu else 0
    for sd, zz, sc in ((-f, z, 1.0), (f, z - 3, .72)) if far else ((-f, z, 1.0),):
        tip = (x + sd * span * sc * k, y - (up + flap - droop) * k); el = (x + sd * span * .48 * sc * k, y - (up * 1.05 + flap - droop) * k)
        if kind == 'bat':
            low = [(x + sd * span * t * sc * k, y + (14 - 16 * t + (5 if i % 2 else -3) - flap * .4) * k) for i, t in enumerate((1.02, .82, .64, .44, .26, .08))]
            c.poly([(x, y), el, tip] + low, m, zz, bevel=2, tilt=(sd * .25, -.1))
            for i in (1, 3): c.limb([(*el, 1.2 * k, zz + 1), (*low[i], .6 * k, zz + 1)], bone or m)
            c.limb([(x, y, 2 * k, zz + 1), (*el, 1.7 * k, zz + 2), (*tip, .7 * k, zz + 1)], bone or m)
        else:
            for tier, (L0, r, dz) in enumerate(((1.0, 2.5, 0), (.6, 2.3, 3), (.33, 2.1, 6))):
                n = 10 - tier
                for j in range(n):
                    t = j / (n - 1); ox, oy = el[0] + (x - el[0]) * t * .85, el[1] + (y - el[1]) * t * .85
                    an = math.radians(-34 + 122 * t ** .75 + (6 if flap else 0) - droop); L = span * (.86 - .34 * t) * L0 * sc * k
                    dx, dy = sd * math.cos(an), math.sin(an); w = (r + (.5 if tier == 0 else 0)) * k * (1 - .15 * t)
                    c.limb([(ox, oy, w * .7, zz + dz - t * 2), (ox + dx * L * .55, oy + dy * L * .55, w, zz + dz + .6 - t * 2), (ox + dx * L - sd * L * .05, oy + dy * L + L * .09, w * .35, zz + dz - 1 - t * 2)], m)
            c.limb([(x, y, 2.6 * k, zz + 8), ((x + el[0]) / 2, (y + el[1]) / 2 - 2 * k, 2.9 * k, zz + 9), (*el, 2.4 * k, zz + 8)], m)


def tail(c, s, m, L=24, r=3, tip=None, z=-8, up=6):
    f, k = s.f, s.k; x, y = s.hip; sw = 5 if s.st else 0
    p = [(x - f * 3 * k, y, r * k, z), (x - f * L * .45 * k, y + 13 * k, r * .8 * k, z), (x - f * L * .85 * k, y + (11 - sw) * k, r * .55 * k, z), (x - f * L * 1.1 * k, y + (11 - up - sw) * k, r * .25 * k, z)]
    c.limb(p, m)
    if tip: q = p[-1]; c.poly([(q[0] - f * 5 * k, q[1] - 5 * k), (q[0] + 2 * k, q[1] - 2 * k), (q[0] - f * k, q[1] + 3 * k)], tip, z + 1)


def spikes(c, pts, m='bone', z=5):
    for x, y, a, L, w in pts:
        d = Dir(1, a); c.poly([d.at((x, y), 0, -w), d.at((x, y), L), d.at((x, y), 0, w)], m, z, bevel=1)


def motes(c, s, color, n=7, r=20, seed=1, a=.8, size=1):
    x, y = s.chest
    for i in range(n):
        t = (i * 137.5 + seed * 40) % 360; rr = r * (.65 + .5 * ((i * 7 + seed) % 5) / 5); p = (x + rr * math.cos(math.radians(t)), y + rr * .9 * math.sin(math.radians(t)) - (1 if s.pose == 'breath' else 0))
        for j in range(size): c.px(p[0] + j, p[1], color, a)
        c.glow(p[0] + .5, p[1] + .5, 3, color, .35)


def chain(c, x0, y0, x1, y1, m='iron', z=12, sag=4):
    n = max(3, int(math.hypot(x1 - x0, y1 - y0) / 2.6))
    for i in range(n + 1):
        t = i / n; c.ball(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * math.sin(math.pi * t), 1.3, 1.3 if i % 2 else .8, m, z)


# ---------------------------------------------------------------- the two-legged template
def hum(pose, W=88, Ht=84, cx=None, H=62, f=-1, w=1.0, hunch=0, lean=0, head=1.0, legs_=1.0, stance=1.0, seed=1, strike=1.0,
        legs=None, legr=3.3, boot='leather', knee=None, claws=None, digi=False, torso='linen', belly=1.0, chest=1.0,
        plate=None, trim=None, robe=None, flare=1.5, folds=3.2, tabard=None, tab=.6, skirt=None, skirtL=11, belt=None, buckle='gold', sash=None, cape=None, capeL=None,
        hd=None, arm='skin', sleeve=None, wide=0, glove=None, cuff=None, pad=None, padr=4.8, armr=2.7, aclaws=None,
        fa=('ready', 'thrust'), ba=('low', None), wpn=None, off=None, pre=None, post=None, fade=None, float_=0, shade=0.0):
    c = Canvas(W, Ht, seed); cx = cx if cx is not None else W * .56 if f < 0 else W * .44
    if float_: c.oy = -float_ + (1 if pose == 'breath' else 0)
    s = Fig(c, cx, Ht - 3, H=H, f=f, pose=pose, w=w, hunch=hunch, lean=lean, head=head, legs=legs_, stance=stance, strike=strike)
    Q = lambda m: None if m is None else mm(m)
    if pre: pre(c, s)
    if cape: s.cape(Q(cape), L=capeL, seed=seed)
    if legs: s.legs(Q(legs), Q(boot), r=legr, digi=digi, knee=Q(knee), claws=claws, bare=boot is None)
    if robe:
        k = s.k; s.robe(Q(robe), flare, folds=folds, hem=1.4, seed=seed, z=1)
        if fade: 
            pass
    if torso: s.torso(Q(torso), belly=belly, chest=chest)
    if skirt: s.skirt(Q(skirt), skirtL, 1.3, hem=1, seed=seed)
    if tabard: s.robe(Q(tabard), tab, z=5, waist=tab * .9, folds=1.4, seed=seed + 1, to=5)
    if plate: s.plate(Q(plate), Q(trim))
    if sash: s.sash(Q(sash))
    if belt: s.belt(Q(belt), Q(buckle), z=12 if tabard else 8)
    if hd: hd(c, s)
    fp, fs = fa if isinstance(fa[0], str) or fa[1] is None or isinstance(fa[1], str) else fa
    a, sl = Q(arm), Q(sleeve)
    hb = s.arm('b', ba[0], a, sleeve=sl, strike=ba[1], glove=Q(glove), cuff=Q(cuff), r=armr, wide=wide, pad=Q(pad), padr=padr * .9, claws=aclaws)
    if off: off(c, s, hb)
    hf = s.arm('f', fp, a, sleeve=sl, strike=fs, glove=Q(glove), cuff=Q(cuff), r=armr, wide=wide, pad=Q(pad), padr=padr, claws=aclaws)
    if wpn: wpn(c, s, hf)
    if post: post(c, s)
    if fade:
        k0, k1 = s.gy - fade[0], s.gy - fade[1]
        c.fade = np.minimum(c.fade, np.clip((k1 + c.oy - c.Y) / (k1 - k0 + 1e-6), 0, 1))
    return c.render(shade=shade)


def W_(fn, idle=50, strike=5, hurt=None, **k):
    """A held weapon whose angle follows the pose."""
    return lambda c, s, h: fn(c, h, s.f, strike if s.st else (hurt if hurt is not None and s.hu else idle), **k)


# ---------------------------------------------------------------- beasts
def beast(pose, W=96, Ht=62, H=30, L=36, f=-1, m='fur', belly=None, legm=None, headm=None, seed=1, chest=9.5, rump=7.5, neck=(10, 7), hr=6.2, snout=9, snr=3.2, tailL=20, tailr=2.4, tailup=8,
          ear=5, eye='#ffb52a', mane=None, spine=None, claws='#d8caa0', jaw='#8a2020', legr=2.6, ribs=False, glow=None, post=None, pre=None, fade=None, wing=None, horn=0, head2=None, shade=0.0, hoof=False):
    c = Canvas(W, Ht, seed); gy = Ht - 3; m = mm(m); legm = mm(legm or m); headm = mm(headm or m)
    br = 1 if pose == 'breath' else 0; st, hu = pose == 'strike', pose == 'hurt'
    sh = 9 if st else -4 if hu else 0; cx = W * .55 if f < 0 else W * .45
    fr = (cx + f * (L * .42 + sh), gy - H + br - (3 if st else 0)); bk = (cx - f * (L * .45 - (3 if st else 0)), gy - H * .94 + br * .5)
    s = type('S', (), dict(chest=fr, hip=bk, f=f, k=1, st=st, hu=hu, pose=pose, gy=gy, cx=cx, c=c))()
    if pre: pre(c, s)
    if wing: wings(c, s, mm(wing[0]), *wing[1:])
    t = tailup + (6 if st else 0)
    c.limb([(*bk, tailr + 1.4, -3), (bk[0] - f * tailL * .4, bk[1] - 1, tailr, -3), (bk[0] - f * tailL * .8, bk[1] - t * .6, tailr * .75, -3), (bk[0] - f * tailL, bk[1] - t * 1.2, .7, -3)], m)
    lx = 7 if st else 0
    for (ax, ay), z, dx, front in (((fr[0] + f * 1, fr[1] + 3), -7, f * (3 + lx), 1), ((bk[0] + f * 4, bk[1] + 3), -7, f * 3, 0), ((fr[0] - f * 3, fr[1] + 4), 5, f * (-2 + lx), 1), ((bk[0] - f * 1, bk[1] + 3), 5, -f * 1, 0)):
        fx = ax + dx; q = 1.0
        if front: kn = (ax - f * 1 + dx * .3, (ay + gy) / 2)
        else: kn = (ax + f * 3.2 + dx * .3, ay + (gy - ay) * .42)
        an = (fx - f * (2.6 if not front else .4), gy - 5.5)
        c.limb([(ax, ay, legr + 2.6, z), (*kn, legr + .3, z + 1), (*an, legr * .62, z), (fx, gy - 1.6, legr * .7, z)], legm)
        if not hoof: c.ball(fx + f * 1.6, gy - 1.6, 3.4, 1.7, legm, z + 1)
        for i in range(3): c.px(fx + f * (2.6 + i * 1.2), gy - 1, claws)
    mid = ((fr[0] + bk[0]) / 2, (fr[1] + bk[1]) / 2 + (0 if not ribs else -1.5))
    c.limb([(*bk, rump, 0), (*mid, (chest + rump) / 2 * (.92 if not ribs else .72), 1), (*fr, chest, 1)], m)
    if belly: c.limb([(bk[0], bk[1] + rump * .5, rump * .55, 4), (fr[0], fr[1] + chest * .5, chest * .58, 5)], mm(belly))
    if ribs:
        for i in range(4): xx = fr[0] - f * (4 + i * 4); c.limb([(xx, fr[1] - 4, .8, 9), (xx - f * 1.5, fr[1] + 4, .8, 9)], 'oldbone')
    nx, ny = fr[0] + f * neck[0], fr[1] - neck[1] + (4 if st else 0)
    c.limb([(fr[0] + f * 1, fr[1] - 2, chest * .78, 2), (nx, ny, hr * .86, 4)], headm)
    if mane:
        for i in range(9):
            t = i / 8; bx, by = fr[0] - f * (6 - 14 * t), fr[1] - chest * .55 - neck[1] * t * .9
            c.poly([(bx - 3, by + 2), (bx - f * (5 + (i % 3)), by - 6 - (i % 2) * 2), (bx + 3, by + 1)], mm(mane), 4 + t)
    c.ball(nx, ny, hr, hr * .92, headm, 6)
    s.head = (nx, ny); s.hr = hr; c.face = (nx + f * 5, ny, hr * 1.25)
    if head2: head2(c, s)
    else:
        d = 3.4 if st else .8
        c.limb([(nx + f * hr * .35, ny + hr * .42 + d * .5, snr * .8, 5), (nx + f * (hr * .4 + snout * .85), ny + hr * .55 + d, snr * .45, 5)], headm)
        for i in range(int(snout * .9)):
            c.px(nx + f * (hr * .55 + i), ny + hr * .5 + d * .5, jaw)
            if i % 2 == 0: c.px(nx + f * (hr * .55 + i), ny + hr * .36 + (1 if d > 2 else 0), '#efe2b8')
        c.limb([(nx + f * hr * .3, ny + .4, snr * 1.15, 8), (nx + f * (hr * .5 + snout), ny + hr * .22, snr * .62, 8)], headm)
        c.px(nx + f * (hr * .5 + snout + snr * .4), ny + hr * .1, INK); c.px(nx + f * (hr * .5 + snout + snr * .4) - f, ny + hr * .1, INK)
        for i in (0, 1): c.px(nx + f * (hr * .35 + i), ny - hr * .32, eye)
        c.px(nx + f * hr * .35, ny - hr * .32 - 1, INK); c.px(nx + f * (hr * .35 + 1), ny - hr * .32 - 1, INK); c.glow(nx + f * hr * .4, ny - hr * .3, 4, eye, .4)
    if ear:
        for sd, z in ((1, 11), (-1, 2)): c.poly([(nx - f * hr * (.2 + .3 * sd), ny - hr * .6), (nx - f * (hr * .6 + 1 + sd), ny - hr * .8 - ear), (nx - f * hr * (.8 + .2 * sd), ny - hr * .25)], headm, z)
    if horn:
        for sd, z in ((0, 11), (2.5, 2)): c.limb([(nx - f * (hr * .2 - sd), ny - hr * .7, 1.6, z), (nx - f * (hr * .8 + horn * .5 - sd), ny - hr * 1.0 - horn * .5, 1.1, z), (nx - f * (hr * .8 + horn - sd), ny - hr * 1.0 - horn * .6, .4, z)], 'bone')
    if spine:
        for i in range(8):
            t = i / 7; bx, by = bk[0] + (fr[0] - bk[0]) * t, bk[1] + (fr[1] - bk[1]) * t - (rump + (chest - rump) * t) * .9
            c.poly([(bx - 2.2, by + 2), (bx - f * 2.5, by - 5 - 2 * math.sin(t * math.pi)), (bx + 2.2, by + 2)], mm(spine), 3)
    if post: post(c, s)
    if fade: c.fade = np.clip((gy - fade[1] - c.Y) / (fade[0] - fade[1] + 1e-6), 0, 1)
    return c.render(shade=shade)


def spider(pose, W=100, Ht=66, m='#3a2a2c', ab=None, r=11, abr=15, H=22, eye='#ff4a3a', legL=24, f=-1, seed=2, mark=None, legm=None, legr=1.7, upper=None, post=None, hourglass=None, hair=True, fangs=True):
    c = Canvas(W, Ht, seed); gy = Ht - 3; m = mm(m, dither=.6, tex='fur' if hair else None); ab = mm(ab, dither=.6, tex='fur' if hair else None) if ab else m; legm = mm(legm) if legm else m
    br = 1 if pose == 'breath' else 0; st, hu = pose == 'strike', pose == 'hurt'
    cx = W * .5 + f * (6 if st else -4 if hu else 0); cy = gy - H + br - (4 if st else 0)
    ax = cx - f * (r + abr * .72); ay = cy - abr * .38
    for i, (dx, lift) in enumerate(((1.0, 1.05), (.5, 1.2), (-.25, 1.2), (-.95, 1.0))):
        for z, far in ((-6, 1), (7, 0)):
            sx = cx + f * (4 - i * 2.6); ex = cx + f * dx * legL * (1.15 if not far else 1.0) + f * (4 * far) + (f * 6 if st and i == 0 else 0)
            ky = cy - legL * .55 * lift + 3 * far; kx = (sx + ex) / 2 + f * dx * 5
            fy = gy - (9 if st and i == 0 else 0)
            c.limb([(sx, cy + 1, legr * 1.25, z), (kx, ky, legr * 1.1, z), (ex, (ky + fy) / 2 + 4, legr * .8, z), (ex + f * dx * 2, fy, .55, z)], legm)
            c.ball(kx, ky, legr * 1.35, legr * 1.2, legm, z + 1)
    c.ball(ax, ay, abr * 1.08, abr * .92, ab, 1, rot=f * 14)
    if hourglass: c.poly([(ax - 3, ay - 5), (ax + 3, ay - 5), (ax, ay)], mm(hourglass), abr + 3); c.poly([(ax, ay - 1), (ax + 3, ay + 4), (ax - 3, ay + 4)], mm(hourglass), abr + 3)
    if mark: mark(c, ax, ay, abr)
    c.ball(cx, cy, r, r * .82, m, 3)
    s = type('S', (), dict(chest=(cx, cy), hip=(ax, ay), f=f, k=1, st=st, hu=hu, pose=pose, gy=gy, cx=cx, c=c, r=r))()
    if not upper: c.face = (cx + f * r * .9, cy, r * .9)
    if upper: upper(c, s)
    else:
        hx, hy = cx + f * r * .92, cy - 1; c.ball(hx, hy, r * .55, r * .5, m, 8)
        for i, (ex, ey) in enumerate(((1, -2), (3, -2), (0, 0), (2, 0), (4, 0), (3, -4))): c.px(hx + f * ex, hy + ey, eye)
        c.glow(hx + f * 2, hy - 1, 6, eye, .5)
        if fangs:
            for z, o in ((10, 0), (5, 2)): c.limb([(hx + f * (2 + o), hy + r * .35, 1.7, z), (hx + f * (4 + o), hy + r * .7 + 2, 1.1, z), (hx + f * (2.4 + o), hy + r + 3, .5, z)], 'bone')
    if post: post(c, s)
    return c.render()


def dragon(pose, W=170, Ht=130, m='#3f7a35', belly='#c0a860', wing='#5a8a3a', wingb=None, eye='#ffd23a', f=-1, seed=4, S=1.0, horn=16, breath=None, spine='bone', legs4=True, crown=None, cx=None, span=52, post=None):
    c = Canvas(W, Ht, seed); gy = Ht - 3; m = mm(m, tex='scale', dither=.3, spec=.15); belly = mm(belly, dither=.3); wm = mm(wing, dither=.35); wb = mm(wingb or wing)
    br = 1 if pose == 'breath' else 0; st, hu = pose == 'strike', pose == 'hurt'
    cx = cx or W * .56; b = (cx, gy - 34 * S + br); ch = (cx + f * (15 + (5 if st else -3 if hu else 0)) * S, gy - 44 * S + br)
    s = type('S', (), dict(chest=(ch[0] - f * 6 * S, ch[1] - 2 * S), hip=b, f=f, k=S, st=st, hu=hu, pose=pose, gy=gy, cx=cx, c=c))()
    wings(c, s, wm, span=span, up=38, z=-16, bone=wb)
    c.limb([(*b, 12 * S, -4), (cx - f * 20 * S, gy - 20 * S, 8 * S, -4), (cx - f * 38 * S, gy - 9 * S, 5 * S, -3), (cx - f * 54 * S, gy - 9 * S, 3 * S, -3), (cx - f * 64 * S, gy - (17 if not st else 24) * S, 1 * S, -3)], m)
    q = (cx - f * 65 * S, gy - (19 if not st else 26) * S); c.poly([(q[0] - f * 6 * S, q[1] - 5 * S), (q[0] + f * 3 * S, q[1] - 2 * S), (q[0] - f * 1 * S, q[1] + 6 * S)], spine if spine else m, 0)
    for z, dx, far in ((-8, 6, 1), (7, 0, 0)):
        hx = b[0] - f * (3 - dx) * S; fx = hx + f * 7 * S
        c.limb([(hx, b[1] + 5 * S, 11 * S if not far else 9 * S, z), (hx + f * 8 * S, gy - 17 * S, 6 * S, z + 1), (hx - f * 1 * S, gy - 8 * S, 3.6 * S, z), (fx - f * 3 * S, gy - 2.6 * S, 3 * S, z)], m); c.ball(fx, gy - 2.4 * S, 6 * S, 2.6 * S, m, z + 1)
        for i in range(3): c.limb([(fx + f * (2 + i * 2) * S, gy - 2 * S, 1.2 * S, z + 4), (fx + f * (5 + i * 2.2) * S, gy - .8, .6 * S, z + 4)], 'bone')
    c.limb([(*b, 15 * S, 0), (*ch, 13.5 * S, 1)], m); c.limb([(b[0] + f * 6 * S, b[1] + 7 * S, 8 * S, 6), (ch[0] + f * 5 * S, ch[1] + 4 * S, 9 * S, 7)], belly)
    if legs4:
        for z, o in ((-8, 5), (8, 0)):
            a = (ch[0] + f * (1 + o) * S, ch[1] + 7 * S); lift = 13 * S if (st and z > 0) else 0; ft = (a[0] + f * (9 + (8 if lift else 0)) * S, gy - 2 * S - lift)
            c.limb([(*a, 6 * S, z), ((a[0] - f * 3 * S), (a[1] + ft[1]) / 2, 4 * S, z + 1), (ft[0] - f * 3 * S, ft[1] - 3 * S, 2.8 * S, z)], m); c.ball(*ft, 4.6 * S, 2.2 * S, m, z + 1)
            for i in range(3): c.limb([(ft[0] + f * (1 + i * 1.8) * S, ft[1], 1.1 * S, z + 4), (ft[0] + f * (4 + i * 2) * S, ft[1] + 1.4 * S, .5 * S, z + 4)], 'bone')
    n1 = (ch[0] + f * 9 * S, ch[1] - 18 * S); hd = (ch[0] + f * (20 + (9 if st else 0)) * S, ch[1] - (30 - (12 if st else 0)) * S)
    c.limb([(*ch, 11 * S, 2), (*n1, 7.5 * S, 3), (*hd, 6 * S, 5)], m); c.limb([(ch[0] + f * 6 * S, ch[1] - 2 * S, 7 * S, 6), (n1[0] + f * 3.5 * S, n1[1], 4.6 * S, 7)], belly)
    d = 6 * S if st else 1.5 * S
    c.limb([(hd[0] + f * 1 * S, hd[1] + 4 * S + d * .4, 3.6 * S, 5), (hd[0] + f * 17 * S, hd[1] + 6.5 * S + d, 1.6 * S, 5)], m)
    if st:
        for i in range(int(12 * S)): c.px(hd[0] + f * (4 * S + i), hd[1] + 6 * S + d * .45, '#8a2020'); c.px(hd[0] + f * (4 * S + i), hd[1] + 5 * S + d * .45, '#5a1418')
    c.ball(*hd, 7.4 * S, 6.4 * S, m, 7); c.limb([(hd[0] + f * 3 * S, hd[1] + .6 * S, 5 * S, 9), (hd[0] + f * 19 * S, hd[1] + 3.2 * S, 2.8 * S, 9)], m); c.ball(hd[0] + f * 19 * S, hd[1] + 1.6 * S, 2.2 * S, 1.8 * S, m, 11)
    for i in range(int(14 * S)):
        if i % 3 == 0: c.px(hd[0] + f * (5 * S + i), hd[1] + 6.2 * S, '#f4e8c4'); c.px(hd[0] + f * (5 * S + i), hd[1] + 7 * S, '#f4e8c4')
    c.px(hd[0] + f * 20 * S, hd[1] + 1.4 * S, INK)
    ex = hd[0] + f * 3 * S
    for i in range(3): c.px(ex + f * i, hd[1] - 2 * S, eye); c.px(ex + f * i, hd[1] - 2 * S - 1, INK)
    c.glow(ex + f, hd[1] - 2 * S, 6 * S, eye, .6)
    for o, z in ((0, 14), (4, 3)): c.limb([(hd[0] - f * (2 - o) * S, hd[1] - 5 * S, 2.6 * S, z), (hd[0] - f * (10 - o) * S, hd[1] - 9 * S, 2 * S, z), (hd[0] - f * (horn - o) * S, hd[1] - 8 * S - horn * .4 * S, .5 * S, z)], 'bone')
    if spine:
        for i in range(12):
            t = i / 11; P = [hd, n1, ch, b, (cx - f * 24 * S, gy - 18 * S)]; q = t * 4; j = min(3, int(q)); u = q - j; rr = [6, 7.5, 12, 14, 8]
            x = P[j][0] + (P[j + 1][0] - P[j][0]) * u; y = P[j][1] + (P[j + 1][1] - P[j][1]) * u; r0 = (rr[j] + (rr[j + 1] - rr[j]) * u) * S
            nxn = -f * .75 if j < 2 else -f * .1; c.poly([(x + nxn * r0 - 2.4 * S, y - r0 * (.55 if j < 2 else .9)), (x + nxn * (r0 + 6 * S) - f * 2 * S, y - r0 * (.9 if j < 2 else 1) - 6 * S), (x + nxn * r0 + 2.4 * S, y - r0 * (.75 if j < 2 else .9))], mm(spine), -2)
    c.face = (hd[0] + f * 7 * S, hd[1] + 2, 11 * S)
    if breath and st:
        m0 = (hd[0] + f * 21 * S, hd[1] + 8 * S)
        for i in range(5): c.glow(m0[0] + f * i * 5, m0[1] + i * 1.5, (5 + i * 2.4) * S, breath, .8)
    if post: s.head = hd; post(c, s)
    return c.render()


def golem(pose, W=120, Ht=104, H=88, m='stone', joint=None, core=None, eye='#8fe6c8', w=1.0, f=-1, seed=6, hd=None, fist=1.0, post=None, pre=None, wpn=None, moss=None, cx=None):
    c = Canvas(W, Ht, seed); m = mm(m); joint = mm(joint) if joint else mm('darksteel'); k = H / 88; gy = Ht - 3
    br = 1 if pose == 'breath' else 0; st, hu = pose == 'strike', pose == 'hurt'; cx = cx or W * .56
    lx = (-7 if f < 0 else 7) if st else (4 if f < 0 else -4) if hu else 0
    B = lambda x, y, hw, hh, z, sk=0, t=.8: c.poly([(x - hw * t * k + sk * k, y - hh * k), (x + hw * t * k + sk * k, y - hh * k), (x + hw * k, y - hh * .45 * k), (x + hw * .92 * k, y + hh * .6 * k), (x + hw * .62 * k, y + hh * k), (x - hw * .62 * k, y + hh * k), (x - hw * .92 * k, y + hh * .6 * k), (x - hw * k, y - hh * .45 * k)], m, z, bevel=min(hw, hh) * .42 * k, dome=.45)
    hipy = gy - 31 * k + br * .5; chx, chy = cx + lx * .8, gy - 55 * k + br
    s = type('S', (), dict(chest=(chx, chy), hip=(cx, hipy), head=(chx + f * 7 * k, chy - 21 * k), hr=7.2 * k, neck=(chx + f * 5 * k, chy - 14 * k), f=f, k=k, st=st, hu=hu, pose=pose, gy=gy, cx=cx, c=c))(); c.face = (*s.head, s.hr * 1.2)
    if pre: pre(c, s)
    for dx, z in ((f * 10 + (f * 7 if st else 0), -5), (-f * 9 - (f * 5 if st else 0), 3)):
        x = cx + dx * k; c.limb([(cx + dx * .7 * k, hipy, 4.2 * k, z - 7), (x, gy - 14 * k, 3.2 * k, z - 7)], joint)
        B(cx + dx * .82 * k, hipy + 7 * k, 7.4, 7.5, z); B(x + f * k, gy - 7.2 * k, 9, 7.2, z + 3, t=.72)
    c.limb([(cx, hipy, 7 * k, -12), (chx, chy, 8 * k, -12), (*s.neck, 4 * k, -4)], joint)
    B(cx + lx * .2, hipy - 2 * k, 10.5, 6, 2, t=.9); B(chx, chy, 19 * w, 15, 5, t=.78); B(chx - f * 1 * k, chy + 14.5 * k, 12.5 * w, 5, 3, t=.95)
    if core: c.ball(chx + f * 4 * k, chy + 1 * k, 4.6 * k, 4.8 * k, joint, 16, rz=1.5); c.ball(chx + f * 4 * k, chy + 1 * k, 3.4 * k, 3.6 * k, Mat(core, glow=True, dither=.1), 18, rz=2); c.glow(chx + f * 4 * k, chy + k, 17 * k, core, .6)
    (hd or (lambda c, s: h_stone(c, s, m, eye)))(c, s)
    hands = []
    for sd, z in ((1, -9), (-1, 10)):
        near = sd < 0; sx = chx + f * sd * (17 if near else 15) * w * k; sy = chy - 7 * k
        if st and near: ex, ey, hx, hy = sx + f * 15 * k, sy + 7 * k, sx + f * 33 * k, sy + 11 * k
        else: ex, ey, hx, hy = sx + f * (1 if near else 4) * k, sy + 16 * k, sx + f * (5 if near else 9) * k, sy + 31 * k
        c.limb([(sx, sy, 4.6 * k, z), (ex, ey, 3.8 * k, z), (hx, hy, 3.8 * k, z)], joint)
        B(sx, sy - 2 * k, 9.4, 8.4, z + 5); B((ex + hx) / 2, (ey + hy) / 2 - k, 6.6, 7.4, z + 3); B(hx, hy + 3 * k, 8 * fist, 7 * fist, z + 6, t=.72); hands.append((hx, hy + 3 * k))
    if moss:
        for i in range(8): c.ball(chx + (-17 + i * 4.8) * k * w, chy - (15 - abs(i - 3.5) * .8) * k, 3.4 * k, 1.9 * k, mm(moss), 14)
    if wpn: wpn(c, s, hands[1])
    if post: post(c, s)
    return c.render()
