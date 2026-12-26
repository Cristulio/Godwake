"""The slayer, the archive, the masquerade, the wheel, the throne and the gods."""
from kit import *
from cast_a import bones
from cast_b import orb, flames, chain, censer, legs_halo, banner, DS
C = {}


def H(id_, **k):
    meta = {m: k.pop(m) for m in ('hover',) if m in k}
    C[id_] = (lambda p, k=k: hum(p, **k), meta)


def B(id_, **k): C[id_] = (lambda p, k=k: beast(p, **k), {})
def G(id_, **k): C[id_] = (lambda p, k=k: golem(p, **k), {})


def cast(id_, **meta):
    def deco(fn): C[id_] = (fn, meta); return fn
    return deco


# ------------------------------------------------------------ the slayer and god-blood
SLY = Mat('#5a2028', tex='chain', dither=.3, spec=.3, gloss=12)


def slayer(m, eye, sz=88, arms4=False, **k):
    def spk(c, s):
        kk = s.k; spikes(c, [(s.chest[0] + (7 + i) * kk, s.chest[1] + (-8 + i * 5) * kk, 40 - i * 16, (13 - i) * kk, 2.6 * kk) for i in range(5)] + [(s.sh_f[0] + 2, s.sh_f[1] - 3 * kk, 75, 11 * kk, 2.4 * kk), (s.sh_f[0] - 2, s.sh_f[1] - 3 * kk, 105, 9 * kk, 2.2 * kk)], z=6)
    def head(c, s):
        x, y = s.head; r = s.hr; kk = s.k; s.skull(m, jaw=1.25); c.ball(x - r * .8, y + r * .35, r * .62, r * .46, m, 9, rz=3)
        s.horns('bone', L=11, out=.5, curl=-.4); spikes(c, [(x + 1, y - r, 80, 9 * kk, 2 * kk), (x + r * .6, y - r * .6, 45, 9 * kk, 2 * kk)])
        eyes(c, x, round(y - r * .2), -1, eye, gap=round(r * .6), glow=.9, brow=INK)
        for i in range(int(r * 1.5)): c.px(x - i, y + r * .75, '#f4e8c4' if i % 2 else INK); c.px(x - i, y + r * .75 + 1, INK if i % 2 else '#f4e8c4')
    d = dict(H=sz, W=round(sz * 1.6), Ht=round(sz * 1.18), w=1.2, hunch=.55, stance=1.4, legs=m, boot=None, digi=True, claws='#e8dcc0', torso=m, chest=1.1, belly=.75, arm=m, armr=3.1, aclaws='bone', hd=head, fa=('claw', 'thrust'), ba=('claw', 'aim'), pre=lambda c, s: tail(c, s, m, 26, 3, 'bone'), post=spk); d.update(k); return d


H('ascendant-slayer', **slayer(SLY, '#ffd04a', 96, seed=101))
H('slayer-echo', **slayer(Mat('#4a3a5a', tex='chain', dither=.4), '#d0a0ff', 86, seed=102, shade=-.02))
H('slayer-shade', **slayer(Mat('#33304a', dither=.35), '#a0c0ff', 70, seed=103, fade=(18, 0)))
B('slayer-hound', W=112, Ht=70, H=31, L=37, m=Mat('#5a2430', tex='chain', dither=.3), chest=11, rump=8, eye='#ffd04a', spine='bone', horn=8, seed=104, snout=10, snr=3.8)
BLD = Mat('#a01c28', spec=.6, gloss=14, dither=.2, span=1.05); BLG = Mat('#d02c34', glow=True, dither=.2)


@cast('bhaal-essence-mote', hover=12)
def essence_mote(p):
    c = Canvas(80, 72, 105); st = p == 'strike'; b = 1 if p == 'breath' else 0; cx, cy = 42 - (7 if st else -3 if p == 'hurt' else 0), 36 + b
    for i in range(7): a = math.radians(i * 51 + 10 * b); r1 = 21 if not st else 25; c.limb([(cx + 9 * math.cos(a), cy + 9 * math.sin(a), 3, -2), (cx + 16 * math.cos(a + .35), cy + 16 * math.sin(a + .35), 2, -2), (cx + r1 * math.cos(a + .7), cy + r1 * math.sin(a + .7), .6, -2)], BLD)
    c.ball(cx, cy, 13, 13, BLD, 0); c.poly([(cx - 8, cy - 8), (cx + 6, cy - 8), (cx + 7, cy + 1), (cx + 3, cy + 4), (cx + 3, cy + 9), (cx - 5, cy + 9), (cx - 5, cy + 4), (cx - 9, cy + 1)], Mat('#e8c8a0', dither=.2), 13, bevel=2, dome=.6)
    for ex in (cx - 5, cx + 2): c.ball(ex, cy - 1, 2.4, 2.6, VOID, 22, rz=.4); c.px(ex - .5, cy - 1, '#ff3a3a')
    for i in range(4): c.px(cx - 4 + i * 2, cy + 8, INK)
    c.glow(cx, cy, 26, '#ff2a3a', .45); return c.render()


H('blood-fiend', W=130, Ht=104, H=86, w=1.2, hunch=.35, stance=1.3, seed=106, legs=BLD, boot=None, digi=True, torso=BLD, hd=lambda c, s: h_demon(c, s, BLD, eye='#ffe0a0', horn=12, hornm='black'), arm=BLD, armr=3, aclaws='black', fa=('claw', 'thrust'), ba=('claw', 'aim'),
  post=lambda c, s: (s.arm('f', 'high', BLD, r=2.8, claws='black', z=6, strike='fwd'), s.arm('b', 'high', BLD, r=2.8, claws='black', strike='high'), [c.limb([(s.cx - 14 + i * 9, s.gy - 1, 3, 4), (s.cx - 8 + i * 9, s.gy - 1, 1.4, 4)], BLD) for i in range(4)]))


@cast('godsblood-welter')
def welter(p):
    c = Canvas(126, 92, 107); st = p == 'strike'; b = 1 if p == 'breath' else 0; gy = 89; cx = 66 - (7 if st else -3 if p == 'hurt' else 0)
    c.ball(cx, gy - 8, 40, 11, BLD, 0, cut=lambda X, Y: Y < gy + .1); c.limb([(cx + 4, gy - 10, 26, 0), (cx, gy - 34 + b, 19, 1), (cx - 5, gy - 54 + b, 11, 2), (cx - 12, gy - 68 + b, 4, 3)], BLD)
    for dx, h, w in ((-24, 26, 5), (24, 32, 6), (34, 17, 4), (-34, 14, 4)): e = 15 if st and dx < 0 else 0; c.limb([(cx + dx, gy - 8, w, 3), (cx + dx * 1.15 - e, gy - h * .7, w * .7, 3), (cx + dx * 1.02 - e * 2, gy - h + e * .4, w * .35, 3)], BLD)
    for dx, dy, r in ((-10, -38, 6), (7, -30, 5), (-3, -20, 5.4), (15, -16, 4), (-20, -13, 4)):
        c.ball(cx + dx, gy + dy, r, r * 1.2, Mat('#7a1420', dither=.1), 25, rz=1)
        for ex in (-r * .45, r * .45): c.px(cx + dx + ex, gy + dy - 1, '#ffd0a0'); c.px(cx + dx + ex, gy + dy - 2, '#ffd0a0')
        c.ball(cx + dx, gy + dy + r * .55, r * .4, r * .4, VOID, 28, rz=.2)
    c.glow(cx - 2, gy - 30, 32, '#ff3040', .4); return c.render()


H('essence-warden', W=112, Ht=90, H=72, seed=108, robe=Mat('#5a1c24'), flare=1.45, tabard=Mat('#c8a058', dither=.2), tab=.36, belt='gold', hd=lambda c, s: (s.hood(Mat('#5a1c24'), eye='#ff6a5a', peak=4), halo(c, s, 'gold', 13)), arm='paleskin', sleeve=Mat('#5a1c24'), wide=6, fa=('ready', 'thrust'), wpn=lambda c, s, h: (staff(c, h, -1, 84 if not s.st else 25, up=28, down=32, orb='#ff3a3a', orbr=4)), ba=('cast', 'fwd'), off=lambda c, s, h: (c.ball(h[0] - 2, h[1] - 2, 4, 2.4, 'gold', 4), c.ball(h[0] - 2, h[1] - 3.4, 3, 1.2, BLG, 6)))
H('murder-herald', W=112, Ht=90, H=72, seed=109, robe=Mat('#241a22'), flare=1.4, tabard=Mat('#8a1c24'), tab=.4, belt='iron', cape=Mat('#4a1c24'), hd=lambda c, s: (s.hood(Mat('#241a22'), void=False, peak=6), c.ball(s.head[0] - 2, s.head[1], 5.4, 6, 'bone', 13, rz=3), [c.ball(s.head[0] + dx, s.head[1] - 1, 1.7, 1.8, VOID, 19, rz=.3) for dx in (-4.4, .4)], [c.px(s.head[0] - 5 + i * 2, s.head[1] + 4, INK) for i in range(4)], c.glow(s.head[0] - 2, s.head[1] - 1, 6, '#ff3a3a', .6)), arm='bone', armr=1.8, sleeve=Mat('#241a22'), wide=6, fa=('ready', 'swing'), wpn=lambda c, s, h: censer(c, h, s, '#ff3a3a', 'black'), ba=('low', 'fwd'), off=W_(dagger, 20, 0, L=13, serr=True, hilt='iron'))
H('melissan', W=124, Ht=108, H=82, w=.92, hover=6, float_=5, seed=110, legs=None, robe=Mat('#8a1a2c'), flare=1.5, tabard=Mat('#201620'), tab=.34, belt='gold', cape=Mat('#3a1420'), pre=lambda c, s: halo(c, s, 'gold', 17), hd=lambda c, s: (h_human(c, s, 'paleskin', hair=Mat('#2a1a20'), long=32, eye='#ffb04a', brow='#2a1418', mouth='#a02030', glow=.7), crown_(c, s, 'gold', gem='#ff3a3a', n=5, tall=8)), arm='paleskin', sleeve=Mat('#8a1a2c'), wide=8, pad='gold', padr=4.6, cuff='gold', fa=('cast', 'thrust'), ba=('cast', 'aim'), wpn=lambda c, s, h: orb(c, h, '#ff3a3a', 3.4, 18 if s.st else 13), off=lambda c, s, h: orb(c, h, '#ffb04a', 2.6, 12), post=lambda c, s: (motes(c, s, '#ff5a4a', 12, 38, 3), c.ball(s.chest[0] - 1, s.chest[1] + 1, 2.6, 2.6, Mat('#ff3a3a', glow=True), 14)))


@cast('heart-ember', hover=12)
def heart_ember(p):
    c = Canvas(66, 60, 111); b = 1 if p in ('breath', 'strike') else 0; cx, cy = 35 - (5 if p == 'strike' else -2 if p == 'hurt' else 0), 36; r = 10 + b * 1.2; m = Mat('#5a2420', tex='lava', dither=.3)
    flames(c, cx, cy - 3, 11, 7, 16 + b * 3, z=-5); c.ball(cx - 4, cy - 2, r * .82, r * .8, m, 1); c.ball(cx + 4.5, cy - 1, r * .74, r * .74, m, 0); c.poly([(cx - 11.5, cy), (cx + 11, cy + 1), (cx + 2, cy + 14)], m, 1, dome=.8)
    c.limb([(cx + 2, cy - 8, 2.2, 6), (cx + 4, cy - 15, 1.8, 6), (cx + 9, cy - 16, 1.2, 6)], m); c.ball(cx - 3, cy + 1, 3.4, 3.4, Mat('#ffc05a', glow=True, dither=.1), 11, rz=2); c.glow(cx, cy, 20 + b * 4, '#ff7a2a', .6); return c.render()


H('avatar-of-wrath', W=150, Ht=124, H=104, w=1.4, hunch=.4, stance=1.35, seed=112, legs=Mat('#7a1c1c', tex='lava', dither=.2), boot=None, digi=True, claws='#ffd08a', legr=3.8, torso=Mat('#7a1c1c', tex='lava', dither=.2), hd=lambda c, s: (h_brute(c, s, Mat('#9a2420', dither=.2), eye='#ffe04a'), s.horns('black', L=15, out=.9, curl=.5, r=2.4), flames(c, s.head[0] + 2, s.head[1] - 9, 8, 6, 16, z=-2)), arm=Mat('#9a2420', dither=.2), armr=4, aclaws=None, glove='black', cuff='black', pad='black', padr=6.4, fa=('ready', 'thrust'), ba=('guard', 'aim'), post=lambda c, s: (spikes(c, [(s.sh_f[0], s.sh_f[1] - 9, 95, 11, 3), (s.sh_f[0] + 6, s.sh_f[1] - 6, 60, 10, 3)], z=16), c.glow(s.chest[0], s.chest[1], 30, '#ff4a1a', .4), motes(c, s, '#ff9a3a', 12, 46, 2)))
FAT = Mat('#8a7a3a', dither=.4, tex='scale')


@cast('hoarding-fiend-of-greed')
def greed(p):
    def coins(c, s):
        r = np.random.default_rng(5)
        for i in range(46):
            a = r.random() * 6.28; q = r.random() ** .6; x, y = s.chest[0] + 21 * q * math.cos(a) + 3, s.chest[1] + 10 + 22 * q * math.sin(a); c.ball(x, y, 2.3, 1.7, 'gold', 13 + (1 - q) * 7, rz=1)
        for dx, dy, col in ((-9, 2, '#e03a4a'), (6, 14, '#3aa0e0'), (-3, 24, '#4ad07a')): c.ball(s.chest[0] + dx, s.chest[1] + dy, 2.6, 2.4, Mat(col, spec=.9), 23)
    return hum(p, W=136, Ht=104, H=86, w=1.75, belly=1.55, hunch=.45, stance=1.6, legs_=.75, seed=113, legs=FAT, boot=None, claws='#e8d8b0', legr=4.4, torso=FAT, hd=lambda c, s: (h_demon(c, s, FAT, eye='#ffe04a', horn=9), crown_(c, s, 'gold', gem='#e03a4a', tall=6)), arm=FAT, armr=4.2, aclaws='gold', cuff='gold', fa=('claw', 'thrust'), ba=('fwd', 'aim'), post=coins)


@cast('devourer-of-selfishness')
def devourer(p):
    c = Canvas(156, 120, 114); st, hu = p == 'strike', p == 'hurt'; b = 1 if p == 'breath' else 0; cx, gy = 84 - (6 if st else -4 if hu else 0), 117; m = Mat('#4a3052', dither=.4, tex='grit'); g = Mat('#a03a50', dither=.2)
    c.ball(cx, gy - 42 + b, 47, 43, m, 0, cut=lambda X, Y: Y < gy + .1)
    for sd, z in ((1, -6), (-1, 20)):
        e = 22 if st and sd < 0 else 0; c.limb([(cx + sd * 34, gy - 50, 9, z), (cx + sd * 52 - e, gy - 32, 7, z), (cx + sd * (50 if not e else 74), gy - 8 - e * .6, 6, z)], m)
        for i in range(4): c.limb([(cx + sd * (50 if not e else 74) + (i - 1.5) * 4, gy - 5 - e * .6, 2.4, z + 3), (cx + sd * (52 if not e else 78) + (i - 1.5) * 5, gy - 1 - e * .6 + (4 if e else 0), .8, z + 3)], 'bone')
    mh = 25 if st else 17; my = gy - 32 + b; c.ball(cx - 12, my, 30, mh + 2, g, 28, rz=3); c.ball(cx - 12, my, 27, mh, VOID, 33, rz=.6)
    c.ball(cx - 8, my + mh * .55, 14, 6, Mat('#d05a6a', spec=.6), 35, rz=3, cut=lambda X, Y: Y < my + mh * .92)
    for i in range(11):
        t = -1 + 2 * i / 10; x = cx - 12 + t * 26; dy = mh * math.sqrt(max(0, 1 - t * t * .95)); L = 9 if i % 2 else 6
        c.poly([(x - 2.4, my - dy), (x, my - dy + L), (x + 2.4, my - dy)], 'bone', 38, bevel=1); c.poly([(x - 2.4, my + dy), (x + 1, my + dy - L), (x + 2.4, my + dy)], 'bone', 38, bevel=1)
    for dx, dy, r in ((-20, -66, 5), (-4, -72, 4), (10, -68, 5.4), (-31, -58, 3), (23, -58, 3.4), (3, -61, 2.6)): c.ball(cx + dx, gy + dy + b, r, r, 'white', 34, rz=2); c.ball(cx + dx - r * .35, gy + dy + b, r * .5, r * .55, Mat('#e0a020', dither=.1), 37, rz=1); c.px(cx + dx - r * .35, gy + dy + b, INK)
    return c.render()


# ------------------------------------------------------------ the trials
@cast('mirror-of-pride')
def mirror_pride(p):
    c = Canvas(104, 114, 115); st = p == 'strike'; b = 1 if p == 'breath' else 0; cx, gy = 54 - (4 if st else -3 if p == 'hurt' else 0), 111; cy = gy - 55
    n = 40; ring = [(cx + 27 * math.cos(i * 6.283 / n), cy + 42 * math.sin(i * 6.283 / n), 4.2 + (1 if i % 5 == 0 else 0), 6) for i in range(n + 1)]; c.limb(ring, 'gold')
    for i in range(0, n, 5): x, y, _, _ = ring[i]; c.ball(x, y, 5.4, 5.4, 'gold', 8)
    c.ball(cx, cy, 25, 40, Mat('#1e2233', dither=.2, ramp_=[(12, 14, 26), (17, 20, 36), (24, 29, 50), (33, 42, 68), (52, 68, 98), (96, 122, 156), (180, 206, 226)], spec=.5, gloss=6), 2, rz=2)
    for i in range(26): c.px(cx - 14 + i * .55, cy - 26 + i, '#8ab0d0', .7); c.px(cx - 10 + i * .5, cy - 26 + i, '#5a7a9a', .6)
    e = 7 if st else 0; s = Fig(c, cx - 1 - e, cy + 34, H=56, f=-1, pose=p, w=.95); sm = Mat('#5a7aa8', glow=True, dither=.4); z0 = c.z; s.torso(sm, z=9); s.legs(sm, None); s.skull(sm, z=14); crown_(c, s, 'gold', gem=None, tall=5); h = s.arm('f', 'ready', sm, strike='thrust', z=16); sword(c, h, -1, 55 if not st else 5, L=20, blade=sm, hilt='gold', z=18); eyes(c, s.head[0], s.head[1] - 1, -1, '#e8f8ff', gap=4, glow=.9)
    for sd in (-1, 1): c.limb([(cx + sd * 14, gy - 14, 3.4, 4), (cx + sd * 22, gy - 2, 3, 4)], 'gold'); c.ball(cx + sd * 25, gy - 2, 5, 2.4, 'gold', 6)
    crownp = [(cx - 14, cy - 42), (cx - 17, cy - 54), (cx - 7, cy - 48), (cx, cy - 58), (cx + 7, cy - 48), (cx + 17, cy - 54), (cx + 14, cy - 42)]; c.poly(crownp, 'gold', 9, bevel=2.4); c.ball(cx, cy - 47, 2.8, 2.8, Mat('#c03a6a', spec=.9), 13); return c.render()


H('wraith-of-fear', W=116, Ht=96, H=80, hunch=.35, hover=6, float_=5, seed=116, robe=Mat('#3f4458', dither=.35), flare=1.45, fade=(24, 0), hd=lambda c, s: (s.hood(Mat('#3f4458', dither=.35), peak=5, void=True), c.ball(s.head[0] - 3, s.head[1] + 3, 2.6, 4.4, Mat('#c8d8e0', dither=.2), 14, rz=.5), c.ball(s.head[0] - 3, s.head[1] + 3, 1.6, 3.2, VOID, 16, rz=.3), eyes(c, s.head[0], s.head[1] - 3, -1, '#e0f4ff', gap=4, glow=1)), arm='paleskin', armr=2, sleeve=Mat('#3f4458', dither=.35), wide=9, aclaws='bone', fa=('cast', 'thrust'), ba=('cast', 'aim'), post=lambda c, s: motes(c, s, '#a0c8e0', 10, 34, 5, .7))
H('deathless-penitent', W=98, Ht=80, H=64, hunch=.45, seed=117, legs=Mat('#8a8074', dither=.3), boot=None, torso=Mat('#8a8074', dither=.3), chest=.9, skirt='linen', skirtL=16, belt='wood', buckle=None, hd=lambda c, s: (h_human(c, s, Mat('#8a8074', dither=.3), eye='#c8f0d0', glow=.4), c.limb([(s.head[0] - 6, s.head[1] - 1, 1.7, 14), (s.head[0], s.head[1] - 1.6, 1.8, 15), (s.head[0] + 6, s.head[1] - 2, 1.7, 13)], 'linen')), arm=Mat('#8a8074', dither=.3), fa=('high', 'thrust'), wpn=lambda c, s, h: [c.limb([(h[0], h[1], 1.2, 14), (h[0] - (13 if s.st else 5), h[1] - (4 if s.st else 4) + i * 2, 1, 14), (h[0] - (24 if s.st else 9), h[1] + (i * 5 - 5 if s.st else 6 + i * 3), .8, 14)], 'leather') for i in range(3)], ba=('cross', 'fwd'), post=lambda c, s: [c.line(s.chest[0] - 5, s.chest[1] - 4 + i * 4, s.chest[0] + 3, s.chest[1] - 2 + i * 4, '#8a2028') for i in range(3)])
H('threadbare-penitent', W=98, Ht=82, H=64, hunch=.5, seed=118, robe=Mat('#7a6c5c', dither=.35, tex='grit'), flare=1.3, belt='wood', buckle=None, hd=lambda c, s: s.hood(Mat('#7a6c5c', dither=.35, tex='grit'), eye='#f0e0b0', peak=2, glow=.5), arm='dead', sleeve=Mat('#7a6c5c', dither=.35, tex='grit'), wide=5, fa=('claw', 'thrust'), ba=('claw', 'aim'), aclaws='bone', post=lambda c, s: [c.line(s.cx - 12 + i * 5, s.gy - 14 + (i % 3) * 5, s.cx - 17 + i * 6, s.gy - 2, '#e8c878') for i in range(6)])
H('deathless-ascendant', W=112, Ht=92, H=74, w=1.08, seed=119, legs='bone', boot='gold', torso=Mat('#7a7264', dither=.3), plate='bronze', trim='gold', skirt=Mat('#4a4668'), belt='gold', cape=Mat('#4a4668'), pre=lambda c, s: halo(c, s, 'gold', 13, broken=True), hd=lambda c, s: h_skull(c, s, eye='#c8f0d0', glow=.8, crack=True), arm='bone', armr=2.4, pad='bronze', cuff='gold', ba=('low', 'fwd'), wpn=W_(sword, 52, 0, L=30, w=2.6, blade='bronze'), post=lambda c, s: motes(c, s, '#c8f0d0', 9, 30, 3))

# ------------------------------------------------------------ the wheel
WH = Mat('#c8bca8', dither=.25); TH = '#ffe6a0'


def wheel(c, x, y, r, m='gold', z=-14, spokes=8, a0=0, w=1.8):
    n = 36; c.limb([(x + r * math.cos(i * 6.283 / n), y + r * math.sin(i * 6.283 / n), w, z) for i in range(n + 1)], m)
    for i in range(spokes): a = a0 + i * 6.283 / spokes; c.limb([(x, y, w * .7, z), (x + (r + 3) * math.cos(a), y + (r + 3) * math.sin(a), w * .6, z)], m)
    c.ball(x, y, w * 2.2, w * 2.2, m, z + 1)


def spin(s): return {'idle': 0, 'breath': .2, 'strike': .6, 'hurt': -.2}[s.pose]


H('apostle-of-stillness', W=108, Ht=94, H=76, hover=5, float_=4, seed=120, robe=Mat('#8a94a0', dither=.25), flare=1.4, tabard='white', tab=.4, belt='steel', pre=lambda c, s: halo(c, s, 'steel', 14), hd=lambda c, s: (h_human(c, s, 'paleskin', hair='white', long=8, eye='#e8f4ff', glow=.6), c.line(s.head[0] - 6, s.head[1] + 4, s.head[0] - 1, s.head[1] + 4, '#5a3a40'), [c.px(s.head[0] - 6 + i * 2, s.head[1] + 3 + (i % 2) * 2, '#5a3a40') for i in range(3)]), arm='paleskin', sleeve=Mat('#8a94a0', dither=.25), wide=7, fa=((8, 6), (9, -3)) and ('cast', 'fwd'), ba=('cross', 'aim'), post=lambda c, s: motes(c, s, '#e8f4ff', 9, 32, 4))
H('axle-warden', W=140, Ht=116, H=92, w=1.4, stance=1.3, seed=121, legs=Mat('#5a5048'), boot='bronze', legr=4, torso=Mat('#7a6a58', dither=.3), plate='bronze', skirt='darkleather', belt='gold', pre=lambda c, s: wheel(c, s.chest[0] + 7, s.chest[1] - 4, 33, 'bronze', a0=spin(s), w=2.6), hd=lambda c, s: (s.helm('bronze', 'great', eye=TH)), arm=Mat('#7a6a58', dither=.3), armr=4, pad='bronze', padr=6.6, cuff='bronze', ba=('grip', 'fwd'), fa=('ready', 'swing'), wpn=W_(hammer, 58, -3, L=32, w=6, h=9, back=14, head='bronze'))
H('cycle-revenant', W=102, Ht=84, H=67, hunch=.2, seed=122, hover=4, float_=3, robe=Mat('#6a7a8c', dither=.35), flare=1.2, fade=(20, 0), torso=None, pre=lambda c, s: bones(c, s, Mat('#a8b8c8', dither=.3), legs=False), hd=lambda c, s: h_mask(c, s, Mat('#c8d0d8', dither=.2), eye='#3a4a6a', mouth='#6a7a8c', smile=0, hood=Mat('#6a7a8c', dither=.35), glow='#a0d0ff'), arm=Mat('#a8b8c8', dither=.3), armr=2, sleeve=Mat('#6a7a8c', dither=.35), wide=5, aclaws='bone', fa=('claw', 'thrust'), ba=('cast', 'aim'))
H('cycle-shepherd', W=110, Ht=92, H=70, seed=123, robe=WH, flare=1.45, tabard=Mat('#5a7a8a'), tab=.38, belt='wood', hd=lambda c, s: s.hood(WH, eye='#c8f8ff', peak=3), arm='dead', sleeve=WH, wide=6, fa=('ready', 'thrust'), wpn=lambda c, s, h: (staff(c, h, -1, 86 if not s.st else 35, up=30, down=32, top='crook', wood='wood')), ba=('cast', 'fwd'), off=lambda c, s, h: c.glow(h[0] - 2, h[1] - 2, 12, '#a0f0ff', .8), post=lambda c, s: motes(c, s, '#c8f8ff', 9, 30, 6))
H('fate-spinner', W=112, Ht=90, H=70, w=.95, seed=124, hover=5, float_=4, robe=Mat('#4a3f78'), flare=1.45, tabard=Mat('#c8a858', dither=.2), tab=.3, belt='gold', pre=lambda c, s: (wheel(c, s.chest[0] + 9, s.chest[1] - 2, 20, 'wood', a0=spin(s), w=1.5)), hd=lambda c, s: (s.hood(Mat('#4a3f78'), eye=TH, peak=2)), arm='dead', sleeve=Mat('#4a3f78'), wide=6, fa=('cast', 'fwd'), ba=('cast', 'aim'), post=lambda c, s: [c.line(s.sh_f[0] - 13, s.sh_f[1] - 4 + i, s.chest[0] + 9 + 18 * math.cos(i * 1.4), s.chest[1] - 2 + 18 * math.sin(i * 1.4), TH, .8) for i in range(4)] + [c.glow(s.sh_f[0] - 15, s.sh_f[1] - 4, 9, TH, .7)])
H('karmic-echo', W=104, Ht=84, H=67, hover=4, float_=3, seed=125, robe=Mat('#5a6aa0', glow=True, dither=.5), flare=1.2, fade=(26, 0), torso=Mat('#7a8ac0', glow=True, dither=.4), pre=lambda c, s: [c.ball(s.head[0] + 5 + i * 6, s.head[1] + 1 + i * 2, 5.5 - i * .5, 6 - i * .5, Mat('#4a5a90', glow=True, dither=.5), -9 - i * 2) for i in range(3)], hd=lambda c, s: (s.skull(Mat('#b8c8f0', glow=True, dither=.3)), eyes(c, s.head[0], s.head[1] - 1, -1, INK, gap=4), c.ball(s.head[0] - 3, s.head[1] + 4, 1.6, 2.2, VOID, 16, rz=.3)), arm=Mat('#9aa8e0', glow=True, dither=.4), fa=('cast', 'thrust'), ba=('cast', 'aim'), post=lambda c, s: (c.glow(s.chest[0], s.chest[1], 28, '#8aa0ff', .4), motes(c, s, '#c8d8ff', 9, 30, 2)))
H('loom-apostle', W=112, Ht=92, H=72, seed=126, robe=Mat('#8a5a3a', dither=.25), flare=1.45, tabard=Mat('#e0d0a8', dither=.2), tab=.44, belt='gold', pre=lambda c, s: ([c.limb([(s.chest[0] + sd * 16, s.chest[1] + 24, 1.6, -14), (s.chest[0] + sd * 16, s.chest[1] - 24, 1.6, -14)], 'wood') for sd in (-1, 1)], c.limb([(s.chest[0] - 19, s.chest[1] - 22, 1.8, -13), (s.chest[0] + 19, s.chest[1] - 22, 1.8, -13)], 'wood'), [c.line(s.chest[0] - 13 + i * 3, s.chest[1] - 21, s.chest[0] - 13 + i * 3, s.chest[1] - 6, TH, .6) for i in range(10)]), hd=lambda c, s: s.hood(Mat('#8a5a3a', dither=.25), eye=TH, peak=3), arm='dead', sleeve=Mat('#8a5a3a', dither=.25), wide=6, fa=('cast', 'fwd'), ba=('cast', 'aim'), wpn=lambda c, s, h: (c.limb([(h[0] - 9, h[1] - 6, .9, 16), (h[0] + 5, h[1] + 4, .9, 16)], 'bone'), c.glow(h[0] - 3, h[1] - 3, 11, TH, .8)))
HSK = Mat('#8a7f8c', dither=.35)
H('reborn-husk', W=92, Ht=76, H=62, hunch=.6, head=1.05, stance=1.3, seed=127, legs=HSK, boot=None, torso=HSK, chest=.85, skirt='linen', skirtL=7, hd=lambda c, s: (s.skull(HSK, jaw=.9), c.ball(s.head[0] - 3, s.head[1] + 3, 2.4, 3, VOID, 14, rz=.3), eyes(c, s.head[0], s.head[1] - 2, -1, '#d8e8ff', gap=4, glow=.5)), arm=HSK, armr=2.3, fa=('claw', 'thrust'), ba=('fwd', 'aim'), post=lambda c, s: [c.line(s.chest[0] + 4 + i, s.chest[1] - 4 + i * 5, s.chest[0] + 16 + i * 3, s.chest[1] - 15 + i * 3, TH, .7) for i in range(3)])
H('the-unwound', W=108, Ht=84, H=70, hunch=.4, stance=1.3, seed=128, legs=Mat('#c8a878', dither=.3, tex='chain'), boot=None, legr=2.6, torso=Mat('#c8a878', dither=.3, tex='chain'), chest=.85, hd=lambda c, s: (s.skull(Mat('#c8a878', dither=.3, tex='chain')), c.ball(s.head[0] - 2, s.head[1], 4, 4.6, VOID, 13, rz=.4), c.px(s.head[0] - 4, s.head[1] - 1, TH), c.px(s.head[0], s.head[1] - 1, TH), c.glow(s.head[0] - 2, s.head[1], 7, TH, .6)), arm=Mat('#c8a878', dither=.3, tex='chain'), armr=2.2, fa=('claw', 'thrust'), ba=('claw', 'aim'), post=lambda c, s: [c.limb([(x, y, 1, 13), (x + dx * .5, y + dy * .3, .8, 13), (x + dx, y + dy, .5, 13)], Mat('#e0c898', dither=.2)) for x, y, dx, dy in ((s.sh_f[0], s.sh_f[1], 15, 20), (s.sh_f[0] + 1, s.sh_f[1] + 3, 9, 28), (s.hip[0] + 4, s.hip[1], 15, 22), (s.head[0] + 5, s.head[1], 14, 10), (s.hip[0], s.hip[1], 8, 26))])
VWD = Mat('#2a2c48', dither=.3)
G('void-warden', m=Mat('#33365a', dither=.3, spec=.2), joint=Mat('#1a1828', dither=.2), core='#a0d8ff', eye='#e0f4ff', H=98, W=144, Ht=118, w=1.05, seed=129, pre=lambda c, s: halo(c, s, 'steel', 19, broken=True), post=lambda c, s: motes(c, s, '#c8e8ff', 16, 46, 7))


@cast('witness-mote', hover=16)
def witness(p):
    c = Canvas(60, 50, 130); st = p == 'strike'; b = 1 if p == 'breath' else 0; cx, cy = 32 - (5 if st else -2 if p == 'hurt' else 0), 26 + b
    for sd in (-1, 1): c.limb([(cx + sd * 6, cy, 2.4, -3), (cx + sd * 13, cy - 7 + b * 3, 1.8, -3), (cx + sd * 20, cy - 3 + b * 3, .6, -3)], 'gold'); c.limb([(cx + sd * 6, cy + 2, 2, -4), (cx + sd * 14, cy + 4, .7, -4)], 'gold')
    c.ball(cx, cy, 9, 9, 'gold', 0); c.ball(cx - 2, cy, 6.6, 5.4 if not st else 6.4, 'white', 6, rz=3); c.ball(cx - 3.4, cy, 3, 3.2, Mat('#3a9ae0', glow=True, dither=.1), 9, rz=2); c.px(cx - 4, cy, INK); c.px(cx - 5, cy - 2, '#ffffff'); c.glow(cx - 3, cy, 12 if not st else 18, '#7ac8ff', .6); return c.render()


# ------------------------------------------------------------ the masquerade
def masq(col, cape_, **k):
    m = Mat(col, dither=.22); d = dict(W=104, Ht=86, H=69, w=.95, seed=131, legs='black', boot='black', robe=None, torso=m, plate=None, skirt=m, skirtL=20, belt='gold', cape=Mat(cape_, dither=.2), hd=lambda c, s: h_mask(c, s, 'white', hood=m, trim='gold'), arm='white', sleeve=m, cuff='white', glove='white', pad=None); d.update(k); return d


H('masque-wisp', **masq('#7a4a8a', '#3a2a5a', seed=131, hover=6, float_=5, legs=None, robe=Mat('#7a4a8a', dither=.35), flare=1.2, skirt=None, fade=(26, 0), wpn=W_(sword, 40, 2, L=25, w=1.1), post=lambda c, s: motes(c, s, '#e0a0ff', 7, 26, 3)))
H('veilsworn-courtier', **masq('#8a3a5a', '#c0a060', seed=132, hd=lambda c, s: (h_mask(c, s, Mat('#e8d8c0', dither=.15), hood=Mat('#8a3a5a', dither=.22), trim='gold'), c.robe([(s.head[1] + 1, s.head[0] - 8, s.head[0] + 4), (s.head[1] + 12, s.head[0] - 10, s.head[0] + 4)], Mat('#d8a0b8', dither=.5), 11, depth=1, folds=3), [c.limb([(s.head[0] + 2 + i * 2, s.head[1] - 7, 1.4, 4), (s.head[0] + 4 + i * 4, s.head[1] - 17 + i * 3, 1.8, 4)], Mat('#d8a0b8', dither=.2)) for i in range(3)]), fa=('cast', 'thrust'), wpn=lambda c, s, h: [c.poly([(h[0], h[1]), (h[0] - 12 + i * 2.6, h[1] - 9 - i * 1.5), (h[0] - 9 + i * 2.8, h[1] - 11 - i * 1.2)], Mat('#d8b04a' if i % 2 else '#8a3a5a', dither=.1), 15 + i * .1, bevel=1) for i in range(6)]))
H('masquerade-warden', **masq('#3a5a6a', '#8a2a3a', seed=133, H=74, Ht=94, W=112, w=1.1, plate='gold', pad='gold', padr=5, hd=lambda c, s: (h_mask(c, s, 'gold', hood=Mat('#3a5a6a', dither=.22), mouth=INK), s.horns(Mat('#d8a0b8', dither=.2), L=10, out=.6)), ba=('low', 'fwd'), wpn=W_(spear, 74, 4, up=34, down=26, head=11, w=3.4, tip='gold')))
H('pale-favourite', **masq('#d8d0d4', '#a02a4a', seed=134, w=.88, legs=None, robe=Mat('#d8d0d4', dither=.2), flare=1.45, skirt=None, hd=lambda c, s: (h_mask(c, s, 'white', mouth='#c02a3a', hood=None), s.hair(Mat('#e8e0d0', dither=.2), long=26), c.ball(s.head[0] + 6, s.head[1] - 5, 3, 3, Mat('#c02a4a', dither=.2), 14)), fa=('cast', 'thrust'), ba=('cast', 'aim'), aclaws='white', wide=5))
H('glasswright-duelist', **masq('#4a7a8a', '#2a4a5a', seed=135, hd=lambda c, s: h_mask(c, s, Mat('#a8d8e0', spec=.8, gloss=20, dither=.1), hood=Mat('#4a7a8a', dither=.22), mouth='#2a5a6a', glow='#a0f0ff'), pad=Mat('#a8d8e0', spec=.8, dither=.1), stance=1.3, ba=('back', 'back'), wpn=W_(sword, 38, 2, L=32, w=1.6, blade=Mat('#a8e8f0', spec=1, gloss=20, dither=.1), glow='#a0f0ff')))
H('mask-chamberlain', **masq('#5a1f3a', '#1f1424', seed=136, H=88, W=126, Ht=112, w=1.15, legs=None, robe=Mat('#5a1f3a', dither=.22), flare=1.55, skirt=None, tabard=Mat('#d0a850', dither=.2), tab=.34, pad='gold', padr=5, hd=lambda c, s: (h_mask(c, s, 'gold', mouth=INK, hood=Mat('#5a1f3a', dither=.22)), crown_(c, s, 'gold', gem='#c02a4a', n=7, tall=10)), fa=('ready', 'thrust'), wpn=lambda c, s, h: staff(c, h, -1, 86 if not s.st else 30, up=36, down=42, wood='gold', orb='#ffd0e8', orbr=4), ba=('cast', 'fwd'), post=lambda c, s: [c.ball(s.chest[0] + 22 + i * 4, s.chest[1] - 14 + i * 13, 4, 5, m_, -8, rz=2) or [c.px(s.chest[0] + 20.4 + i * 4 + e * 3, s.chest[1] - 15 + i * 13, INK) for e in (0, 1)] for i, m_ in enumerate((mm('white'), mm('gold'), mm('white')))]))
H('the-hollow-pretender', **masq('#23202e', '#6a5a2a', seed=137, H=78, W=116, Ht=100, w=1.02, legs=None, robe=Mat('#23202e', dither=.22), flare=1.45, skirt=None, plate='gold', hd=lambda c, s: (s.hood(Mat('#23202e', dither=.22), eye=None, peak=3), crown_(c, s, 'gold', gem=None, tall=6), c.glow(s.head[0] - 2, s.head[1], 8, '#4a3a7a', .6)), fa=('high', 'thrust'), wpn=lambda c, s, h: (c.ball(h[0] - 4, h[1] + 1, 4.4, 5.6, 'white', 16, rz=2), [c.px(h[0] - 6 + e * 4, h[1], INK) for e in (0, 1)], c.px(h[0] - 4, h[1] + 4, '#8a1f2a')), ba=('low', 'fwd'), off=W_(sword, 20, 2, L=22, w=1.6)))
H('mirror-double', W=104, Ht=86, H=68, w=1.02, stance=1.2, seed=138, cape=Mat('#6a90a8', dither=.35), legs=Mat('#8ab0c0', spec=.7, dither=.2), boot=Mat('#8ab0c0', spec=.7, dither=.2), torso=Mat('#8ab0c0', spec=.7, dither=.2), plate=Mat('#a8d0dc', spec=.9, dither=.2), skirt=Mat('#6a90a8', dither=.35), hd=lambda c, s: (s.skull(Mat('#a8d0dc', spec=.9, dither=.2)), eyes(c, s.head[0], s.head[1] - 1, -1, '#ffffff', gap=4, glow=.9), c.line(s.head[0] - 5, s.head[1] - 6, s.head[0] + 1, s.head[1] + 5, '#3a5a6a')), arm=Mat('#a8d0dc', spec=.9, dither=.2), pad=Mat('#a8d0dc', spec=.9, dither=.2), wpn=W_(sword, 52, 3, L=27, w=2.2, blade=Mat('#c8f0f8', spec=1, dither=.1), hilt=Mat('#6a90a8')), post=lambda c, s: [c.line(s.chest[0] - 6 + i * 4, s.chest[1] - 6 + i * 3, s.chest[0] - 1 + i * 3, s.chest[1] + 5 + i * 3, '#3a5a6a') for i in range(3)])

# ------------------------------------------------------------ the drowned archive
DRN = Mat('#5a7a78', dither=.35); WET = Mat('#2f4a52', dither=.3); PG = Mat('#c8bc98', dither=.2)


def page(c, x, y, a, z=12, w=4.2, h=5.4, lines=True):
    d = Dir(1, a); c.poly([d.at((x, y), -w, -h), d.at((x, y), w, -h), d.at((x, y), w, h), d.at((x, y), -w, h)], PG, z, bevel=.6)
    if lines:
        for i in (-1, 0, 1): p, q = d.at((x, y), -w * .55, i * 2.2), d.at((x, y), w * .55, i * 2.2); c.line(p[0], p[1], q[0], q[1], '#5a4a3a')


def archive(**k):
    d = dict(W=104, Ht=86, H=68, robe=WET, flare=1.35, tabard=Mat('#4a6a5a'), tab=.42, belt='bronze', hd=lambda c, s: s.hood(WET, eye='#8affe0', peak=3), arm=DRN, sleeve=WET, wide=5, post=lambda c, s: [c.line(s.cx - 12 + i * 6, s.gy - 8, s.cx - 12 + i * 6, s.gy - 3 + i % 2, '#8ad0c8', .8) for i in range(5)]); d.update(k); return d


H('brine-archivist', **archive(seed=139, H=74, Ht=92, ba=('cast', 'fwd'), off=lambda c, s, h: book(c, (h[0] - 1, h[1]), 'teal', z=2, open_=True), fa=('ready', 'thrust'), wpn=lambda c, s, h: (staff(c, h, -1, 82 if not s.st else 30, up=24, down=32, orb='#8affe0', orbr=2.8)), pad='bronze', padr=4))
H('drowned-acolyte', **archive(seed=140, hunch=.3, hd=lambda c, s: h_ghoul(c, s, DRN, eye='#8affe0', hair=Mat('#2a4a3a')), aclaws='bone', fa=('claw', 'thrust'), ba=('cast', 'aim')))
H('ink-drowned-scholar', **archive(seed=141, robe=Mat('#2a2434', dither=.3), tabard=PG, tab=.36, sleeve=Mat('#2a2434', dither=.3), hd=lambda c, s: (h_human(c, s, Mat('#7a7a86', dither=.3), hair='black', long=12, eye='#e8e0ff', brow=INK, glow=.5), [c.line(s.head[0] - 5 + i * 5, s.head[1], s.head[0] - 5 + i * 5, s.head[1] + 5 + i * 2, INK) for i in (0, 1)]), fa=('ready', 'thrust'), wpn=lambda c, s, h: (c.limb([(h[0] + 2, h[1] + 3, .8, 15), (h[0] - 11, h[1] - (1 if s.st else 10), .8, 15)], 'bone'), c.limb([(h[0] + 1, h[1] + 1, 1, 15), (h[0] + 8, h[1] + (0 if s.st else 9), 2, 15)], 'white')), ba=('fwd', 'fwd'), off=lambda c, s, h: book(c, (h[0], h[1]), 'black', z=2, open_=True)))


@cast('drowned-custodian')
def custodian(p):
    def post(c, s): chain(c, s.hip[0] - 9, s.hip[1], s.hip[0] + 9, s.hip[1] + 1, 'bronze', 16, 5); [c.limb([(s.hip[0] - 6 + i * 4, s.hip[1] + 5, .9, 16), (s.hip[0] - 6 + i * 4, s.hip[1] + 13, .9, 16)], 'bronze') for i in range(3)]; [c.line(s.cx - 22 + i * 7, s.gy - 10, s.cx - 22 + i * 7, s.gy - 2 - i % 2, '#8ad0c8', .8) for i in range(7)]
    return hum(p, W=140, Ht=112, H=94, w=1.35, belly=1.25, hunch=.4, seed=142, robe=WET, flare=1.5, tabard=Mat('#5a6a4a'), tab=.4, belt='bronze', cape=Mat('#3a5a4a', dither=.3), hd=lambda c, s: (h_ghoul(c, s, DRN, eye='#8affe0', hair=Mat('#2a4a3a')), [c.limb([(s.head[0] - 6 + i * 3, s.head[1] + 5, 1.6, 12), (s.head[0] - 7 + i * 3.4, s.head[1] + 13, 1.4, 12), (s.head[0] - 5 + i * 3, s.head[1] + 20, .6, 12)], Mat('#3f5a42', dither=.3)) for i in range(4)]), arm=DRN, armr=3.6, sleeve=WET, wide=8, pad='bronze', padr=6, aclaws='bone', ba=('low', 'fwd'), off=lambda c, s, h: lantern(c, h, '#8affe0', z=2, r=4), fa=('claw', 'thrust'), post=post)


H('drowned-mnemonic', **archive(seed=143, hover=5, float_=5, robe=Mat('#4a6a80', dither=.4), fade=(24, 0), sleeve=Mat('#4a6a80', dither=.4), tabard=None, hd=lambda c, s: (s.skull(Mat('#a8c8c8', dither=.3)), s.hair(Mat('#3a5a6a', dither=.3), long=24), [c.ball(s.head[0] + dx, s.head[1] - 1, 1.6, 2, VOID, 14, rz=.3) for dx in (-4, 1)], [c.line(s.head[0] + dx, s.head[1] + 1, s.head[0] + dx, s.head[1] + 8, '#8affe0') for dx in (-4, 1)]), fa=('cast', 'thrust'), ba=('cast', 'aim'), post=lambda c, s: ([page(c, s.chest[0] + 26 * math.cos(a), s.chest[1] - 6 + 24 * math.sin(a), a * 40, z=-6, w=3, h=3.8) for a in (0.2, 1.1, 2.6, 3.8, 5.0)], motes(c, s, '#8affe0', 6, 28, 2))))


@cast('page-wraith', hover=8)
def page_wraith(p):
    c = Canvas(96, 86, 144); st = p == 'strike'; b = 1 if p == 'breath' else 0; cx, cy = 52 - (8 if st else -4 if p == 'hurt' else 0), 42 + b; r = np.random.default_rng(3)
    c.robe([(cy - 20, cx - 6, cx + 7), (cy - 6, cx - 13, cx + 14), (cy + 14, cx - 10, cx + 11), (cy + 34, cx - 3, cx + 3)], PG, -6, depth=6, folds=2, hem=2, sway=5 if st else 0)
    for i in range(46):
        t = i / 46; a = i * 2.4 + b * .1; rad = 3 + 13 * math.sin(math.pi * min(1, .22 + t * .9)); page(c, cx + rad * math.cos(a) * (1.0 if not st else 1.2) - (8 * t if st else 0), cy - 22 + t * 56, a * 57 + 20, z=8 * math.sin(a) + 2, w=4 - t, h=5.2 - t * 1.6, lines=i % 2 == 0)
    c.ball(cx - 4, cy - 12, 6.4, 7.4, VOID, 13, rz=1); eyes(c, cx - 4, cy - 13, -1, '#8affe0', gap=4, glow=1); c.ball(cx - 6, cy - 7, 1.6, 2, Mat('#8affe0', glow=True), 15, rz=.3)
    if st: [page(c, cx - 26 - i * 6, cy - 10 + i * 8, 20 + i * 30, z=10, w=3, h=4) for i in range(3)]
    return c.render()


@cast('tidebound-codex', hover=4)
def codex(p):
    c = Canvas(136, 104, 145); st = p == 'strike'; b = 1 if p == 'breath' else 0; cx, cy = 70 - (6 if st else -4 if p == 'hurt' else 0), 54 + b; cv = Mat('#2f5a5a', dither=.3, tex='grit'); o = 6 if st else 0
    for sd in (-1, 1):
        c.poly([(cx, cy - 26), (cx + sd * (44 + o), cy - 36 + o), (cx + sd * (47 + o), cy + 22 + o), (cx, cy + 34)], cv, 0, bevel=3, tilt=(sd * .3, 0))
        for i in range(4): c.poly([(cx, cy - 27 + i), (cx + sd * (41 + o - i), cy - 37 + i + o), (cx + sd * (43 + o - i), cy + 16 + i + o), (cx, cy + 28 + i * .5)], PG, 3 + i, bevel=1, tilt=(sd * (.35 - i * .05), 0))
        for i in range(9): y = cy - 26 + i * 5; c.line(cx + sd * 6, y + 3, cx + sd * 36, y - 5 + o * .8, '#5a4a3a', .8) if i % 4 != 3 else None
        c.ball(cx + sd * (45 + o), cy - 34 + o, 4, 4, 'bronze', 9); c.ball(cx + sd * (46 + o), cy + 20 + o, 4, 4, 'bronze', 9)
    for ex in (cx - 21, cx + 15): c.ball(ex, cy - 9, 8, 6.4, VOID, 12, rz=.5); c.ball(ex - 1, cy - 9, 3, 3.6, Mat('#5affd8', glow=True, dither=.1), 14, rz=1); c.glow(ex, cy - 9, 14, '#5affd8', .6)
    for i in range(12): x = cx - 25 + i * 4.2; y = cy + 10 + abs(i - 5.5) * -.7; h = 6 + (4 if st else 0); c.poly([(x - 2, y), (x, y + h), (x + 2, y)], 'bone', 14, bevel=1)
    for i in range(6): x = cx - 34 + i * 14; c.limb([(x, cy + 28 - abs(i - 2.5) * 2, 2, 6), (x + (i % 2) * 3, cy + 38, 1.4, 6), (x + 2, cy + 46, .5, 6)], Mat('#3f6a4a', dither=.3))
    return c.render()


@cast('the-unindexed')
def unindexed(p):
    def many(c, s):
        x, y = s.chest; m = Mat('#4a5a6a', dither=.35)
        for i, (sx, sy, ex, ey, hx, hy) in enumerate(((5, -6, 16, -18, 9, -30), (7, 0, 24, -4, 27, 10), (6, 6, 18, 14, 25, 26), (-5, -8, -15, -20, -26, -22), (-6, 8, -18, 14, -27, 6))):
            k = 1.25 if s.st and hx < 0 else 1; c.limb([(x + sx, y + sy, 3, -6 + i), (x + ex * k, y + ey, 2.4, -6 + i), (x + hx * k, y + hy, 1.8, -6 + i)], m); c.ball(x + hx * k, y + hy, 3, 3, m, -4 + i)
            for j in (-1, 0, 1): c.limb([(x + hx * k, y + hy, 1.2, -3 + i), (x + hx * k + (4 if hx > 0 else -4) + j, y + hy + j * 4, .5, -3 + i)], 'bone')
        [page(c, x + 24 * math.cos(a), y + 22 * math.sin(a), a * 50, z=-10, w=3, h=4) for a in (.7, 2.2, 4.1, 5.6)]
    return hum(p, W=124, Ht=98, H=76, hunch=.3, seed=146, robe=Mat('#2a3440', dither=.3), flare=1.3, hd=lambda c, s: (s.skull(Mat('#8a9aa0', dither=.3)), [c.ball(s.head[0] + dx, s.head[1] + dy, 1.8, 1.8, 'white', 14, rz=1) or c.px(s.head[0] + dx - 1, s.head[1] + dy, INK) for dx, dy in ((-4, -3), (0, -4), (3, -1), (-2, 1), (-5, 2))]), arm=Mat('#4a5a6a', dither=.35), sleeve=Mat('#2a3440', dither=.3), wide=4, aclaws='bone', fa=('claw', 'thrust'), ba=('claw', 'aim'), pre=many)


# ------------------------------------------------------------ angels and hollow things
ANG = Mat('#c8c0b0', dither=.25); ASH = Mat('#8a8488', dither=.35)
H('ashchoke-herald', W=108, Ht=92, H=70, seed=147, robe=ASH, flare=1.4, tabard=Mat('#4a4248'), tab=.4, belt='iron', hd=lambda c, s: s.hood(ASH, eye='#ffb06a', peak=5), arm='dead', sleeve=ASH, wide=6, fa=('ready', 'thrust'), wpn=lambda c, s, h: (staff(c, h, -1, 86 if not s.st else 35, up=30, down=32, top='crook', wood='darkwood'), [c.glow(h[0] - 4 + i * 2, h[1] - 36 + i * 7, 9, '#a8a0a0', .3) for i in range(5)]), ba=('cast', 'fwd'), post=lambda c, s: motes(c, s, '#c8c0c0', 14, 34, 4, .7))
H('ashen-chorister', W=98, Ht=84, H=66, seed=148, robe=Mat('#a8a0a0', dither=.3), flare=1.4, tabard=Mat('#6a3a3a'), tab=.38, belt='bronze', hd=lambda c, s: (s.skull(ASH), s.hood(Mat('#a8a0a0', dither=.3), void=False, z=5), eyes(c, s.head[0], s.head[1] - 3, -1, '#ffb06a', gap=4, glow=.4), c.ball(s.head[0] - 3, s.head[1] + 3, 2.4, 3.6, VOID, 14, rz=.4)), arm=ASH, sleeve=Mat('#a8a0a0', dither=.3), wide=5, fa=('cast', 'fwd'), ba=('cast', 'aim'), post=lambda c, s: [c.glow(s.head[0] - 10 - i * 7, s.head[1] + 3, 4 + i * 2.4, '#ffd0a0', .4 if s.st else .18) for i in range(4)])
H('hollow-sage', W=106, Ht=90, H=70, hunch=.2, seed=149, robe=Mat('#6a6a8a', dither=.25), flare=1.4, tabard=Mat('#b8b0c8', dither=.2), tab=.36, belt='gold', hd=lambda c, s: (h_human(c, s, 'paleskin', beard='white', eye='#ffffff', brow='#d8d0c8', old=True, hair='white', long=14), [c.glow(s.head[0] - 5 + dx, s.head[1] - 1, 5, '#e8f0ff', .9) for dx in (0, 5)], c.robe([(s.head[1] + 5, s.head[0] - 6, s.head[0] + 1), (s.head[1] + 22, s.head[0] - 5, s.head[0] - 1)], 'white', 13, depth=2, folds=2)), arm='paleskin', sleeve=Mat('#6a6a8a', dither=.25), wide=7, fa=('ready', 'thrust'), wpn=lambda c, s, h: staff(c, h, -1, 84 if not s.st else 30, up=28, down=32, orb='#e8f0ff', top='claw'), ba=('cast', 'fwd'))
H('hollow-seraph', W=126, Ht=100, H=74, hover=8, float_=8, seed=150, legs=None, robe=ANG, flare=1.25, torso=ANG, plate=Mat('#b8a888', spec=.5, dither=.2), belt='gold', pre=lambda c, s: (wings(c, s, Mat('#b8b0a8', dither=.3), 36, 30, 'feather'), halo(c, s, 'gold', 12, broken=True)), hd=lambda c, s: (s.skull(ANG), c.ball(s.head[0] - 2, s.head[1], 4.6, 5.4, VOID, 12, rz=.6), c.glow(s.head[0] - 2, s.head[1], 7, '#fff0c0', .7), s.hair(Mat('#d8c8a0', dither=.2), long=12)), arm=ANG, pad=Mat('#b8a888', spec=.5, dither=.2), cuff='gold', ba=('low', 'fwd'), wpn=W_(sword, 52, 2, L=31, w=2.2, glow='#ffe8a8'))
H('fallen-archon', W=148, Ht=118, H=90, hover=6, float_=6, w=1.12, seed=151, legs='darksteel', boot='darksteel', knee='gold', torso='darksteel', plate='darksteel', trim='gold', skirt=Mat('#5a2a3a'), belt='gold', cape=Mat('#5a2a3a'), pre=lambda c, s: (wings(c, s, Mat('#4a4450', dither=.3), 40, 34, 'feather'), halo(c, s, 'rust', 14, broken=True)), hd=lambda c, s: (h_human(c, s, 'dead', hair=Mat('#c8c0b8'), long=18, eye='#ff6a4a', glow=.8), crown_(c, s, 'black', gem='#ff4a3a', tall=5)), arm='darksteel', pad='gold', padr=5.6, cuff='gold', glove='darksteel', ba=('low', 'fwd'), fa=('ready', 'swing'), wpn=W_(sword, 55, 0, L=38, w=3, blade='black', glow='#ff5a3a'))
H('hollow-dawn', W=164, Ht=138, H=104, hover=6, float_=6, w=1.0, seed=152, legs=None, robe=Mat('#e0cfa0', dither=.2), flare=1.4, torso=Mat('#e0cfa0', dither=.2), plate='gold', belt='gold', tabard='white', tab=.34, cape=Mat('#b07a3a', dither=.25), pre=lambda c, s: (wings(c, s, Mat('#e8dcc0', dither=.25), 44, 40, 'feather'), wings(c, s, Mat('#d8b870', dither=.25), 34, 8, 'feather', z=-18), halo(c, s, 'gold', 20), c.glow(s.head[0], s.head[1], 40, '#ffd070', .5)), hd=lambda c, s: (s.skull(Mat('#f0e0b8', dither=.15)), c.ball(s.head[0] - 3, s.head[1], 6.4, 7.6, Mat('#fff4d0', glow=True, dither=.1), 14, rz=1), c.glow(s.head[0] - 3, s.head[1], 16, '#fff0b0', .9), crown_(c, s, 'gold', gem=None, n=7, tall=10)), arm=Mat('#f0e0b8', dither=.15), sleeve=Mat('#e0cfa0', dither=.2), wide=9, pad='gold', padr=5, cuff='gold', fa=('cast', 'thrust'), ba=('cast', 'aim'), wpn=lambda c, s, h: orb(c, h, '#ffe090', 4.4, 22 if s.st else 16), post=lambda c, s: motes(c, s, '#ffe8a8', 18, 56, 4))


@cast('hollow-gaze', hover=4)
def hollow_gaze(p):
    c = Canvas(142, 112, 153); st = p == 'strike'; b = 1 if p == 'breath' else 0; cx, cy = 74 - (5 if st else -4 if p == 'hurt' else 0), 56 + b; m = Mat('#8a8494', dither=.35, tex='grit')
    for i in range(9):
        a = math.radians(-160 + i * 40); r2 = 50 + 4 * math.sin(i * 2 + b); c.limb([(cx + 26 * math.cos(a), cy + 24 * math.sin(a), 5, -4), (cx + 38 * math.cos(a + .2), cy + 34 * math.sin(a + .2), 3.6, -4), (cx + r2 * math.cos(a + .1), cy + 42 * math.sin(a + .1), 2, -4)], m)
        ex, ey = cx + r2 * math.cos(a + .1), cy + 42 * math.sin(a + .1); c.ball(ex, ey, 4, 4, 'white', 0); c.px(ex - 1, ey, INK); c.px(ex - 2, ey, '#8a5ac0')
    c.ball(cx, cy, 33, 31, m, 0)
    for i in range(7): t = -1 + i / 3; c.limb([(cx - 8 + t * 21, cy - 13 * math.sqrt(max(0, 1 - t * t)) - 2, 2.4, 27), (cx - 8 + t * 21, cy + 13 * math.sqrt(max(0, 1 - t * t)) + 2, 2.4, 27)], 'iron') if abs(t) < .95 and not st else None
    c.ball(cx - 8, cy, 23, 14 if not st else 18, Mat('#5a4458', dither=.2), 25, rz=2); c.ball(cx - 8, cy, 20, 11 if not st else 15, VOID, 28, rz=.6); c.ball(cx - 9, cy, 4 if not st else 7, 5 if not st else 9, Mat('#e8e0ff', glow=True, dither=.2), 30, rz=1); c.glow(cx - 9, cy, 20 if not st else 34, '#c8b8ff', .7)
    return c.render()


H('the-unmade', W=148, Ht=122, H=98, w=1.15, hunch=.3, hover=5, float_=4, seed=154, robe=Mat('#1c1a26', dither=.25), flare=1.4, fade=(30, 0), torso=Mat('#1c1a26', dither=.25), pre=lambda c, s: halo(c, s, 'white', 18, broken=True), hd=lambda c, s: (c.ball(s.head[0], s.head[1], s.hr * 1.05, s.hr * 1.15, VOID, 8), c.ball(s.head[0] - 3, s.head[1], 3.6, 4.2, 'white', 15, rz=.6), c.ball(s.head[0] - 3, s.head[1], 2, 2.6, VOID, 17, rz=.3), c.glow(s.head[0] - 3, s.head[1], 14, '#ffffff', .6)), arm=Mat('#1c1a26', dither=.25), armr=2.8, aclaws='white', fa=('claw', 'thrust'), ba=('cast', 'aim'), post=lambda c, s: ([c.poly([(x, y), (x + 5, y - 3), (x + 7, y + 3), (x + 2, y + 6)], Mat('#d8d4e0', dither=.2), 14) for x, y in ((s.chest[0] - 8, s.chest[1] - 6), (s.chest[0] + 2, s.chest[1] + 5), (s.chest[0] + 16, s.chest[1] - 14), (s.chest[0] + 22, s.chest[1] + 2), (s.chest[0] - 24, s.chest[1] - 18), (s.cx - 6, s.gy - 34))], motes(c, s, '#ffffff', 12, 46, 3)))
H('starflensed-mawn', W=152, Ht=112, H=88, w=1.5, hunch=.8, stance=1.5, seed=155, legs=Mat('#2a3058', dither=.35), boot=None, digi=True, claws='#c8d8ff', legr=4, torso=Mat('#2a3058', dither=.35), hd=lambda c, s: (h_brute(c, s, Mat('#3a4070', dither=.35), eye='#c8f0ff', tusks=False), s.horns(Mat('#a8b8e0', dither=.2), L=12, out=1.0)), arm=Mat('#3a4070', dither=.35), armr=4.2, aclaws=Mat('#c8d8ff', dither=.1), fa=('claw', 'thrust'), ba=('claw', 'aim'), post=lambda c, s: (c.ball(s.chest[0] - 3, s.chest[1] + 5, 9, 10, Mat('#1a1838', dither=.1), 17, rz=1), c.ball(s.chest[0] - 3, s.chest[1] + 5, 6, 7, Mat('#ffa0e0', glow=True, dither=.3), 19, rz=1), c.ball(s.chest[0] - 3, s.chest[1] + 5, 3, 3.6, Mat('#fff4d0', glow=True, dither=.1), 21, rz=1), c.glow(s.chest[0] - 3, s.chest[1] + 5, 34 if s.st else 24, '#ff90e0', .6), motes(c, s, '#e0f0ff', 18, 42, 5)))
H('warden-lictor', W=108, Ht=88, H=72, w=1.12, seed=156, legs='darksteel', boot='darksteel', torso='darksteel', plate='bronze', skirt=Mat('#6a1c24'), belt='gold', cape=Mat('#6a1c24'), hd=lambda c, s: s.helm('bronze', 'great', plume=M['red'], eye='#ffd04a'), arm='darksteel', pad='bronze', cuff='bronze', ba=('guard', 'grip'), off=lambda c, s, h: shield(c, h, 'tower', 9, z=2, face=Mat('#6a1c24'), rim='bronze'), fa=('ready', 'swing'), wpn=lambda c, s, h: ([c.limb([(h[0] - 1.5 + i * 1.6, h[1] + 12, 1, 12), (h[0] - (24 if s.st else 13) + i * 1.6, h[1] - (0 if s.st else 16) + (i if s.st else 0), 1, 12)], 'wood') for i in range(3)], axe(c, h, -1, 0 if s.st else 52, L=22, size=1.0)))

# ------------------------------------------------------------ the throne


@cast('marilith-warden')
def marilith(p):
    c = Canvas(158, 118, 157); st, hu = p == 'strike', p == 'hurt'; gy = 115; m = Mat('#4a7a52', tex='scale', dither=.25); sk = Mat('#b88a72', dither=.25); cx = 86
    c.limb([(cx - 4, gy - 40, 9, 0), (cx + 8, gy - 26, 11, -1), (cx + 2, gy - 12, 12, 1), (cx - 22, gy - 8, 9, 5), (cx - 30, gy - 5, 6, 6), (cx - 6, gy - 6, 8, 8), (cx + 26, gy - 7, 7, 7), (cx + 46, gy - 12, 4.4, 5), (cx + 54, gy - 24, 2, 4), (cx + 50, gy - 32, .6, 4)], m)
    s = Fig(c, cx - 4, gy - 14, H=84, f=-1, pose=p, w=1.0, strike=.8); s.torso(sk, belly=.8); s.plate('gold', z=4); h_human(c, s, sk, hair=Mat('#2a1a2a'), long=26, eye='#ffe04a', brow='#2a1420', mouth='#8a2030', glow=.6); crown_(c, s, 'gold', gem='#e03a5a', tall=6)
    k = s.k
    for i, (w, pz, sp, a) in enumerate((('b', 'high', 'aim', 80), ('b', 'fwd', 'fwd', 30), ('b', 'low', 'swing', -5), ('f', 'low', 'swing', 5), ('f', 'ready', 'thrust', 45), ('f', 'high', 'high', 95))):
        h = s.arm(w, pz, sk, r=2.5, z=(-6 - i if w == 'b' else 8 + i), strike=sp, cuff='gold', pad='gold' if i == 5 else None); sword(c, h, -1, a - (15 if st else 0), L=24, w=1.9, curve=3, z=(-3 if w == 'b' else 15), hilt='gold')
    return c.render()


@cast('irenicus')
def velnaris(p):
    VS = Mat('#c0a898', dither=.2)
    def neckpiece(c, s):
        x, y = s.neck; k = s.k; [c.poly([(x + sd * 4 * k, y + 5 * k), (x + sd * 17 * k, y - 8 * k), (x + sd * 13 * k, y + 5 * k)], 'gold', 3, bevel=2) for sd in (-1, 1)]
    def head(c, s):
        neckpiece(c, s); x, y = s.head; k = s.k; s.skull(VS, jaw=.95); human_face(c, x, y, -1, VS, '#7af0ff', '#4a3030', mouth='#6a2a30'); c.glow(x - 3, y, 9, '#5ae0ff', .7)
        c.ball(x + 1, y - 2, s.hr * 1.1, s.hr * 1.05, Mat('#6a4030', dither=.2), 6, cut=lambda X, Y: (Y < y - 4 * k) | (X > x + 3 * k))
        for i in range(3): c.limb([(x - 5 + i * 5, y - 7 * k, 1.1, 13), (x - 4 + i * 5, y - 10 * k, .7, 13)], 'steel')
        c.limb([(x - 7 * k, y - 4.4 * k, 1.2, 14), (x, y - 5.4 * k, 1.4, 16), (x + 7 * k, y - 5 * k, 1.2, 12)], 'steel'); c.line(x - 1, y - 3, x + 1, y + 5, '#8a4a48'); c.line(x + 2, y - 2, x + 3, y + 4, '#8a4a48')
    return hum(p, W=140, Ht=122, H=100, w=1.05, seed=158, robe=Mat('#3a2030', dither=.22), flare=1.55, tabard=Mat('#7a4a28', dither=.22), tab=.42, belt='gold', buckle='gold', cape=Mat('#1f1826', dither=.22), hd=head, arm=VS, sleeve=Mat('#3a2030', dither=.22), wide=9, pad='gold', padr=6, cuff='gold', aclaws=None, fa=('cast', 'thrust'), ba=('cast', 'aim'), wpn=lambda c, s, h: orb(c, h, '#5ae0ff', 4, 26 if s.st else 17), off=lambda c, s, h: orb(c, h, '#a070ff', 3, 15), post=lambda c, s: (motes(c, s, '#7af0ff', 14, 46, 3), c.ball(s.chest[0] - 2, s.chest[1] + 2, 3.4, 3.4, Mat('#5ae0ff', glow=True), 15), c.glow(s.chest[0] - 2, s.chest[1] + 2, 12, '#5ae0ff', .6)))


# ------------------------------------------------------------ people you talk to
H('npc-inara', W=100, Ht=100, H=80, seed=160, w=.9, cape=Mat('#3a5a5e'), capeL=44, legs=Mat('#5a3a2a'), boot='leather', torso=Mat('#a8743a', dither=.2), skirt=Mat('#a8743a', dither=.2), skirtL=14, belt='leather', arm='paleskin', sleeve=Mat('#e0d2b0', dither=.18), cuff='leather',
  hd=lambda c, s: h_human(c, s, 'paleskin', hair=Mat('#a8442a', dither=.2), long=17, eye='#4a7a4a', mouth='#a04a48'), fa=('fwd', 'cast'), ba=('low', 'fwd'), wpn=lambda c, s, h: orb(c, h, '#ffd27a', 2.4, 13))
