"""Heroes, townsfolk and the creatures of the early chapters."""
from kit import *

C = {}


def cast(id_, **meta):
    def deco(fn): C[id_] = (fn, meta); return fn
    return deco


def H(id_, **k):
    meta = {m: k.pop(m) for m in ('hover',) if m in k}
    C[id_] = (lambda p, k=k: hum(p, **k), meta)


def B(id_, **k): C[id_] = (lambda p, k=k: beast(p, **k), {})


HW = dict(W=108, Ht=88, f=1, H=66)

# ------------------------------------------------------------ heroes
H('hero-fighter', **HW, seed=9, w=1.12, stance=1.15, cape='red', capeL=40, legs='darksteel', boot='steel', knee='steel', torso='darksteel', plate='steel', trim='gold', skirt='navy', belt='darkleather',
  hd=lambda c, s: s.helm('steel', trim='gold', plume=M['red']), arm='darksteel', pad='steel', padr=5.4, cuff='steel', glove='darkleather',
  ba=('guard', 'grip'), off=lambda c, s, h: shield(c, (h[0] + 1, h[1] + 1), 'kite', 8.5, z=6, face=M['navy'], rim='steel', emblem=(['.g.', 'ggg', '.g.', '.g.'], {'g': '#e8b84a'})), wpn=W_(sword, 66, 4, 40, L=30, w=2.5))
H('hero-ranger', **HW, seed=4, w=.95, cape='green', capeL=36, legs='leather', boot='darkleather', torso=Mat('#4f6b38'), skirt=Mat('#4f6b38'), skirtL=9, belt='darkleather', sash='leather',
  pre=lambda c, s: (c.limb([(s.chest[0] - 11, s.chest[1] - 9, 3.4, -5), (s.chest[0] - 5, s.chest[1] + 9, 3, -5)], 'darkleather'), [c.limb([(s.chest[0] - 12 + i * 2, s.chest[1] - 15 - i % 2, .8, -6), (s.chest[0] - 10 + i * 2, s.chest[1] - 8, .8, -6)], 'bone') for i in range(3)], [c.px(s.chest[0] - 13 + i * 2, s.chest[1] - 17 - i % 2, '#c03a30') for i in range(3)]),
  hd=lambda c, s: (s.hood('green', void=False, peak=3), h_human(c, s, 'skin', eye='#3f7a4a'), s.hood('green', void=False, peak=3, z=5, drape=False)), arm='skin', sleeve=Mat('#4f6b38'), cuff='leather', glove='darkleather',
  ba=('fwd', 'aim'), fa=('draw', 'draw'), off=lambda c, s, h: bow(c, h, 1, r=19, drawn=.75 if s.st else .35, z=4))
H('hero-wizard', **HW, seed=7, w=.95, robe='violet', flare=1.55, tabard=Mat('#3c2a66'), belt='gold', arm='skin', sleeve='violet', wide=5,
  hd=lambda c, s: (h_human(c, s, 'skin', beard='white', eye='#5a7ac8', brow='#e8e0d0', old=True), c.robe([(s.head[1] + 4, s.head[0] - 1, s.head[0] + 6), (s.head[1] + 19, s.head[0] + 1, s.head[0] + 5)], 'white', 12, depth=2, folds=2),
                   c.limb([(s.head[0] - 11, s.head[1] - 3, 1.6, 13), (s.head[0], s.head[1] - 4.5, 2.4, 14), (s.head[0] + 12, s.head[1] - 2, 1.4, 13)], 'violet'), c.limb([(s.head[0], s.head[1] - 6, 6.2, 11), (s.head[0] - 2, s.head[1] - 13, 4, 11), (s.head[0] - 6, s.head[1] - 19, 2, 11), (s.head[0] - 11, s.head[1] - 20, .8, 11)], 'violet'), c.limb([(s.head[0] - 5.5, s.head[1] - 6.6, 1.2, 18), (s.head[0] + 6, s.head[1] - 6.6, 1.2, 18)], 'gold')),
  ba=('cast', 'fwd'), off=lambda c, s, h: (book(c, (h[0] + 1, h[1] + 1), 'red', z=0, open_=True) if not s.st else c.glow(h[0] + 4, h[1], 14, '#b48aff', .9)), fa=('ready', 'high'), wpn=lambda c, s, h: staff(c, h, 1, 84 if not s.st else 62, up=25, down=30, orb='#b48aff', top='claw'))
H('hero-barbarian', **HW, seed=12, w=1.3, stance=1.3, legs=Mat('#7a5a40', tex='fur', dither=.5), boot='fur', torso='skin', chest=1.12, skirt='fur', skirtL=10, belt='leather', buckle='bone', arm='skin', armr=3.6, cuff='leather', pad='fur', padr=6,
  hd=lambda c, s: (h_human(c, s, 'skin', hair=Mat('#9a4a22'), long=14, beard=Mat('#9a4a22'), eye='#4a6a8a', brow='#5a2a14'), s.horns('bone', L=5, out=.9)),
  post=lambda c, s: (c.line(s.chest[0] + 1, s.chest[1] - 3, s.chest[0] + 7, s.chest[1] + 1, '#3a6a9a'), c.line(s.chest[0] + 1, s.chest[1] - 1, s.chest[0] + 6, s.chest[1] + 3, '#3a6a9a')),
  ba=('grip', 'fwd'), fa=('grip', 'swing'), wpn=W_(axe, 58, 2, 40, L=30, double=True, size=1.25))
H('hero-rogue', **HW, seed=5, w=.9, stance=1.3, hunch=.12, cape=Mat('#3a3444'), capeL=32, legs=Mat('#3a3038'), boot='darkleather', torso=Mat('#4a3230'), belt='leather', sash='darkleather', arm='skin', sleeve=Mat('#3a3038'), cuff='leather', glove='black',
  hd=lambda c, s: (h_human(c, s, 'skin', eye='#3f8a6a'), c.limb([(s.head[0] - 3, s.head[1] + 3.4, 2.4, 13), (s.head[0] + 6, s.head[1] + 3.6, 2, 13)], Mat('#8a2a30')), s.hood(Mat('#3a3444'), void=False, peak=3, z=5)),
  ba=('low', 'fwd'), off=W_(dagger, 30, 10, L=13), fa=('ready', 'thrust'), wpn=W_(dagger, 35, 5, L=14, curve=1))
H('hero-druid', **HW, seed=8, w=1.0, robe=Mat('#5a4a2c'), flare=1.45, tabard=Mat('#4d6a34'), belt='wood', buckle=None, cape=Mat('#5f4a30', tex='fur', dither=.5), capeL=28, arm='skin', sleeve=Mat('#5a4a2c'), wide=3,
  hd=lambda c, s: (h_human(c, s, 'skin', hair=Mat('#6a4a2a'), long=16, beard=Mat('#6a4a2a'), eye='#4a8a3a'), [c.limb([(s.head[0] + sd * 4, s.head[1] - 5, 1.7, 12), (s.head[0] + sd * 9, s.head[1] - 12, 1.4, 12), (s.head[0] + sd * 8, s.head[1] - 19, .6, 12)], 'bone') for sd in (-1, 1)], [c.limb([(s.head[0] + sd * 8, s.head[1] - 11, 1.1, 12), (s.head[0] + sd * 14, s.head[1] - 15, .5, 12)], 'bone') for sd in (-1, 1)], [c.ball(s.head[0] - 6 + i * 3, s.head[1] - 5 - (i % 2), 1.9, 1.4, 'moss', 14) for i in range(5)]),
  ba=('cast', 'fwd'), off=lambda c, s, h: (c.glow(h[0] + 2, h[1] - 2, 9 if not s.st else 15, '#9ae05a', .8), c.px(h[0] + 2, h[1] - 3, '#e8ffc0')), fa=('ready', 'high'), wpn=lambda c, s, h: staff(c, h, 1, 86 if not s.st else 65, up=24, down=30, wood='wood', top='crook', orb=None))
H('hero-monk', **HW, seed=3, w=1.0, stance=1.35, legs=Mat('#8a5a2a'), boot=None, legr=3.8, torso=Mat('#c0702a'), skirt=Mat('#c0702a'), skirtL=9, belt=Mat('#7a2020'), buckle=None, sash=Mat('#8a3a1a'), arm='skin', armr=3.0, cuff='linen',
  hd=lambda c, s: (h_human(c, s, 'skin', eye='#5a3a1a'), [c.px(s.head[0] + 1 + i * 2, s.head[1] - 5, '#7a4a30') for i in range(3)]),
  post=lambda c, s: [c.ball(s.neck[0] - 5 + i * 1.9, s.neck[1] + 1.6 + 2.5 * math.sin(i / 6 * math.pi), 1.3, 1.3, 'wood', 13) for i in range(7)],
  ba=('guard', 'aim'), fa=('ready', 'hip'))
H('hero-bard', **HW, seed=6, w=.95, cape=Mat('#7a2a4a'), capeL=30, legs=Mat('#4a3a78'), boot='leather', torso='violet', skirt='violet', skirtL=8, belt='leather', arm='skin', sleeve=Mat('#6a4a9a'), cuff='white',
  hd=lambda c, s: (h_human(c, s, 'skin', hair=Mat('#c08a3a'), long=9, eye='#3a7a8a'), c.ball(s.head[0] - 1, s.head[1] - 6, 9, 3.6, Mat('#7a2a4a'), 12, rot=-8), c.limb([(s.head[0] - 6, s.head[1] - 7, 1.4, 14), (s.head[0] - 13, s.head[1] - 14, 1.8, 14), (s.head[0] - 17, s.head[1] - 12, .7, 14)], Mat('#3a9a8a'))),
  ba=('fwd', 'aim'), fa=('grip', 'cast'), post=lambda c, s: (c.ball(s.hip[0] + 4, s.hip[1] - 5, 7, 5.6, 'wood', 14, rot=-25), c.ball(s.hip[0] + 5, s.hip[1] - 6, 2, 1.8, VOID, 20, rz=.4), c.limb([(s.hip[0] + 9, s.hip[1] - 8, 1.5, 16), (s.hip[0] + 22, s.hip[1] - 15, 1.3, 16)], 'darkwood'), c.line(s.hip[0] + 2, s.hip[1] - 4, s.hip[0] + 21, s.hip[1] - 15, '#e8dcae'), c.glow(s.hip[0] + 8, s.hip[1] - 8, 16, '#e8a0ff', .7) if s.st else 0))
H('hero-paladin', **HW, seed=11, w=1.15, stance=1.15, cape='white', capeL=40, legs='steel', boot='steel', knee='gold', torso='steel', plate=Mat('#b8b4b0', spec=.6, gloss=16, span=1.05), trim='gold', tabard=Mat('#c8bfae'), tab=.42, belt='gold', buckle='gold',
  hd=lambda c, s: (h_human(c, s, 'skin', hair=Mat('#d0a050'), eye='#4a6ab0'), c.limb([(s.head[0] - 7, s.head[1] - 4, 1.3, 13), (s.head[0], s.head[1] - 4.6, 1.3, 15), (s.head[0] + 6.5, s.head[1] - 4, 1.2, 13)], 'gold')),
  post=lambda c, s: (c.ball(s.chest[0] + 1, s.chest[1] + 1, 2.4, 2.4, 'gold', 14), c.glow(s.chest[0] + 1, s.chest[1] + 1, 9, '#ffe08a', .5)),
  arm='steel', pad=Mat('#b8b4b0', spec=.6, gloss=16, span=1.05), padr=5.8, cuff='gold', glove='steel', ba=('guard', 'grip'), off=lambda c, s, h: shield(c, (h[0] + 1, h[1]), 'round', 9, z=6, face=M['white'], rim='gold'), fa=('ready', 'swing'), wpn=W_(hammer, 62, 0, 40, L=26, haft='wood', w=3.4, h=6, core='#ffe08a'))

# wild shapes and the dragon form
B('beast-young', f=1, W=104, Ht=66, H=30, L=34, m=Mat('#7a5232', tex='fur', dither=.5), chest=11.5, rump=11, snout=6, snr=3.4, hr=7.4, tailL=4, ear=2, legr=3.8, neck=(11, 4), eye='#ffd27a')
B('beast-dire', f=1, W=124, Ht=80, H=38, L=42, m=Mat('#5a3a26', tex='fur', dither=.5), chest=15, rump=13.5, snout=8, snr=4.2, hr=9, tailL=4, ear=2, legr=4.8, neck=(14, 6), eye='#ffb03a', spine='oldbone')
B('beast-great', f=1, W=150, Ht=100, H=50, L=52, m=Mat('#43352e', tex='fur', dither=.5), chest=20, rump=17, snout=10, snr=5.4, hr=11.5, tailL=5, ear=3, legr=6.2, neck=(18, 8), eye='#8fffb0', spine='moss', mane=Mat('#6a7a4a', tex='fur'))

# ------------------------------------------------------------ chapter 1, the cells
GOB = Mat('#6a9038', dither=.35)
H('goblin', W=84, Ht=60, H=46, w=.95, hunch=.5, head=1.42, stance=1.25, seed=3, legs=GOB, boot=None, claws='#d8caa0', skirt='leather', skirtL=7, torso=GOB, belt='darkleather', plate='leather', hd=lambda c, s: (s.ears(GOB, 11, .35), h_goblin(c, s, GOB)), arm=GOB, cuff='darkleather', wpn=W_(sword, 40, 3, L=19, curve=3, hilt='iron'))
H('goblin-warden', W=96, Ht=70, H=54, w=1.1, hunch=.4, head=1.35, stance=1.25, seed=5, legs=GOB, boot='darkleather', torso='leather', plate='iron', skirt='darkleather', belt='leather', cape=Mat('#5a2a28'), capeL=26, hd=lambda c, s: (s.ears(GOB, 11, .35), h_goblin(c, s, GOB, eye='#ff7a2a', tusks=True), s.helm('rust', 'cap')), arm=GOB, pad='iron', cuff='darkleather', ba=('low', 'fwd'), off=lambda c, s, h: lantern(c, h, '#ff9a3a', z=0), wpn=W_(mace, 45, 0, L=16, r=3.6))
H('skeleton', torso=None, W=92, Ht=74, seed=5, pre=lambda c, s: bones(c, s), hd=lambda c, s: h_skull(c, s), arm='bone', armr=1.6, wpn=W_(sword, 45, -5, L=25, blade='rust', hilt='iron'))


def bones(c, s, b='bone', ribs=5, legs=True, w=1.0):
    k, f = s.k, s.f; b = mm(b)
    if legs:
        for foot, z, o in ((s.foot_b, -4, -2), (s.foot_f, 3, 2)):
            h = (s.hip[0] + f * o * k, s.hip[1] + 1); kn = ((h[0] + foot[0]) / 2 + f * 2 * k, (h[1] + foot[1]) / 2)
            c.limb([(*h, 2 * k, z), (*kn, 1.4 * k, z)], b); c.ball(*kn, 2.3 * k, 2.1 * k, b, z + 1); c.limb([(*kn, 1.6 * k, z), (foot[0], foot[1] - 2, 1.2 * k, z)], b); c.ball(foot[0] + f * 2 * k, foot[1] - 1.4, 3.7 * k, 1.4 * k, b, z + 1)
    c.ball(s.hip[0], s.hip[1] - .5, 5.6 * k * w, 3.2 * k, b, 1); c.limb([(*s.hip, 1.7 * k, -1), (*s.chest, 1.7 * k, -1), (*s.neck, 1.7 * k, 0)], b); x, y = s.chest
    for i in range(ribs):
        ww = [6.5, 7.4, 7.2, 6.4, 4.8][i] * k * w; yy = y + (-5 + i * 3) * k
        c.limb([(x - ww, yy + 1.4 * k, 1 * k, 3), (x + f * ww * .4, yy + 2.4 * k, 1.05 * k, 6), (x - f * ww * .5, yy + 1 * k, 1.05 * k, 5), (x + ww, yy, 1 * k, 0)], b)
    c.limb([(x - 7 * k * w, y - 6.5 * k, 1.3 * k, 4), (x + 7 * k * w, y - 6.5 * k, 1.3 * k, 4)], b)


KOB = Mat('#a85a2a', tex='scale', dither=.2)
H('kobold', W=84, Ht=58, H=42, w=.85, hunch=.7, head=1.2, stance=1.3, seed=7, legs=KOB, boot=None, digi=True, claws='#d8caa0', torso=KOB, skirt='leather', skirtL=6, belt='darkleather', pre=lambda c, s: tail(c, s, KOB, 18, 2.4), hd=lambda c, s: h_lizard(c, s, KOB, L=8), arm=KOB, armr=2.2, wpn=W_(spear, 35, 3, up=20, down=12, head=6, w=1.8))


@cast('stirge', hover=16)
def stirge(p):
    c = Canvas(78, 56, 8); f = -1; st = p == 'strike'; cx, cy = 42 - (8 if st else -3 if p == 'hurt' else 0), 27 + (1 if p == 'breath' else 0); w = Mat('#7a4a34', dither=.3); b = Mat('#8a3428', tex='fur', dither=.5)
    up = {'idle': -9, 'breath': 3, 'strike': -14, 'hurt': 6}[p]
    for sd, z, k in ((1, -4, 1), (-1, -8, .8)):
        t = (cx + sd * 27 * k, cy + up); e = (cx + sd * 13 * k, cy - 11 + up * .3)
        c.poly([(cx + sd * 3, cy - 5), e, t, (cx + sd * 22 * k, cy + 6 + up * .5), (cx + sd * 15 * k, cy + 3), (cx + sd * 9 * k, cy + 9), (cx + sd * 3, cy + 4)], w, z, bevel=1.6, tilt=(sd * .2, -.1)); c.limb([(cx, cy - 4, 1.6, z + 1), (*e, 1.4, z + 1), (*t, .6, z + 1)], b)
    c.ball(cx + 3, cy + 5, 8.5, 8, b, 2); c.ball(cx + 3, cy + 7, 6, 5.4, Mat('#c23a34', spec=.5, dither=.2), 6); c.ball(cx - 3, cy - 3, 6, 5.6, b, 7)
    n = 17 if st else 13; c.limb([(cx - 7, cy - 1, 1.7, 9), (cx - 7 - n * .8, cy + (3 if st else 8), 1, 9), (cx - 7 - n, cy + (4 if st else 12), .4, 9)], 'bone'); c.px(cx - 7 - n, cy + (4 if st else 12), '#e03a3a')
    eyes(c, cx - 3, cy - 5, f, '#ffcf3a', gap=4, glow=.5); 
    for i in range(4): c.limb([(cx - 1 + i * 3, cy + 11, 1, 3), (cx - 3 + i * 4, cy + 17, .5, 3)], b)
    return c.render()


GHL = Mat('#7f8a6c', dither=.5, tex='grit')
H('ghoul', W=94, Ht=72, H=60, hunch=.85, head=1.1, stance=1.35, seed=9, legs=GHL, boot=None, claws='#d8caa0', skirt=Mat('#4a3a34'), skirtL=9, torso=GHL, chest=.85, hd=lambda c, s: h_ghoul(c, s, GHL), arm=GHL, armr=2.4, aclaws='bone', fa=('claw', 'thrust'), ba=('claw', 'fwd'))
HOB = Mat('#b0582c', dither=.3)
H('hobgoblin', W=100, Ht=82, H=64, w=1.1, stance=1.15, seed=10, legs='darkleather', boot='iron', torso='darkleather', plate='darksteel', trim='red', skirt='red', belt='leather', hd=lambda c, s: (s.ears(HOB, 7, .5), h_goblin(c, s, HOB, nose=2, eye='#ffb02a', brow=INK), s.helm('darksteel', 'cap', trim='red'), c.limb([(s.head[0], s.head[1] - 9, 1.6, 9), (s.head[0] + 5, s.head[1] - 14, 1.8, 9), (s.head[0] + 10, s.head[1] - 10, 1, 9)], 'red')), arm=HOB, pad='darksteel', cuff='darksteel', ba=('guard', 'grip'), off=lambda c, s, h: shield(c, h, 'tower', 9, z=2, face=M['red'], rim='darksteel'), wpn=W_(sword, 55, 2, L=26))
H('hobgoblin-drillmaster', W=108, Ht=90, H=72, w=1.2, stance=1.15, seed=11, cape='red', legs='darkleather', boot='steel', knee='steel', torso='darkleather', plate='darksteel', trim='gold', skirt=Mat('#6a2020'), belt='gold', hd=lambda c, s: (s.ears(HOB, 7, .5), h_goblin(c, s, HOB, nose=2, eye='#ff6a2a', brow=INK, tusks=True), s.helm('darksteel', 'horned', trim='gold')), arm=HOB, pad='steel', padr=6, cuff='gold', glove='darkleather', ba=('low', 'fwd'), off=lambda c, s, h: (c.limb([(h[0], h[1], 1, 3), (h[0] - 8, h[1] + 7, .8, 3), (h[0] - 14, h[1] + 2, .7, 3), (h[0] - 20, h[1] + 8, .5, 3)], 'darkleather')), wpn=W_(spear, 72, 4, up=34, down=22, head=11, w=3))
BUG = Mat('#8a5a30', tex='fur', dither=.5)
H('bugbear', W=108, Ht=86, H=70, w=1.4, hunch=.5, stance=1.3, head=1.1, seed=12, legs=BUG, boot=None, claws='#d8caa0', legr=4.4, torso=BUG, skirt='leather', belt='darkleather', plate=None, sash='leather', hd=lambda c, s: (s.ears(BUG, 5, .9), h_brute(c, s, BUG, eye='#ffb02a')), arm=BUG, armr=4, cuff='leather', wpn=W_(mace, 48, -4, L=20, r=5.6, haft='darkwood', head='wood'))
H('bugbear-headsman', W=122, Ht=98, H=80, w=1.45, hunch=.4, stance=1.3, seed=13, legs=BUG, boot='darkleather', legr=4.6, torso=BUG, plate='rust', skirt='darkleather', belt='leather', cape=Mat('#4a2020'), capeL=36, hd=lambda c, s: (h_brute(c, s, BUG, eye='#ff3a2a'), s.hood(Mat('#5a1c1c'), void=False, z=5), c.poly([(s.head[0] - 8, s.head[1] - 6), (s.head[0] + 3, s.head[1] - 7), (s.head[0] + 3, s.head[1] + 1), (s.head[0] - 9, s.head[1] + 1)], Mat('#5a1c1c'), 13), eyes(c, s.head[0], s.head[1] - 2, -1, '#ff5a2a', gap=5, glow=.6)), arm=BUG, armr=4.2, pad='rust', padr=6, cuff='iron', ba=('grip', 'fwd'), wpn=W_(axe, 62, 0, L=32, double=False, size=1.7, back=12))
DUS = Mat('#8f8478', tex='grit', dither=.6)
H('dust-mephit', W=88, Ht=70, H=44, hover=8, float_=6, head=1.25, w=.85, seed=14, legs=DUS, boot=None, digi=True, claws='#5a5048', torso=DUS, pre=lambda c, s: (wings(c, s, DUS, 24, 18), tail(c, s, DUS, 16, 2)), hd=lambda c, s: h_demon(c, s, DUS, eye='#ffe6a0', horn=7, hornm='stone'), arm=DUS, armr=2, aclaws='stone', fa=('claw', 'thrust'), ba=('cast', 'fwd'), post=lambda c, s: motes(c, s, '#b8a890', 9, 24, 3, .6))
H('dust-mephit-elder', W=104, Ht=84, H=56, hover=8, float_=6, head=1.25, w=1.0, seed=15, legs=DUS, boot=None, digi=True, claws='#5a5048', torso=DUS, belt='gold', pre=lambda c, s: (wings(c, s, Mat('#7a6a62', dither=.4), 32, 25), tail(c, s, DUS, 20, 2.6)), hd=lambda c, s: (h_demon(c, s, DUS, eye='#ffb03a', horn=11, hornm='stone'), crown_(c, s, 'bronze', gem='#ffb03a')), arm=DUS, armr=2.6, aclaws='stone', fa=('claw', 'thrust'), ba=('cast', 'fwd'), post=lambda c, s: motes(c, s, '#d8c8a8', 14, 30, 3, .7))


@cast('animated-armor')
def animated_armor(p):
    return hum(p, W=100, Ht=82, H=68, w=1.15, stance=1.2, seed=16, legs='darksteel', boot='steel', knee='steel', torso=VOID, plate='steel', skirt='darksteel', belt='iron', hd=lambda c, s: (s.helm('steel', 'great'), c.poly([(s.head[0] - 7, s.head[1] - 2), (s.head[0] + 1, s.head[1] - 3), (s.head[0] + 1, s.head[1]), (s.head[0] - 7, s.head[1] + 1)], VOID, 20), eyes(c, s.head[0], s.head[1] - 1, -1, '#6ae0b0', gap=4, glow=.9)),
               arm='darksteel', pad='steel', padr=5.8, cuff='steel', glove='darksteel', wpn=W_(sword, 55, 0, L=30, w=2.8), post=lambda c, s: (c.ball(s.chest[0] - 1, s.chest[1] + 2, 2.4, 2.8, Mat('#5ae0a8', glow=True), 13), c.glow(s.chest[0] - 1, s.chest[1] + 2, 11, '#5ae0a8', .7)))


IMP = Mat('#b03a24', dither=.3)
H('imp', W=86, Ht=70, H=42, hover=8, float_=8, head=1.35, w=.85, seed=17, legs=IMP, boot=None, digi=True, claws='#e8d8b0', torso=IMP, pre=lambda c, s: (wings(c, s, Mat('#7a2028', dither=.3), 23, 18), tail(c, s, IMP, 18, 1.8, 'darksteel')), hd=lambda c, s: h_demon(c, s, IMP, horn=7), arm=IMP, armr=2, aclaws='bone', fa=('cast', 'fwd'), ba=('claw', 'fwd'), wpn=lambda c, s, h: (c.ball(h[0] - 3, h[1] - 3, 3.4, 3.4, Mat('#ff9a3a', glow=True, dither=.1), 16), c.glow(h[0] - 3, h[1] - 3, 11 if not s.st else 15, '#ff7a2a', .9)))
IMN = Mat('#7a2a3a', dither=.3)
H('imp-needler', W=100, Ht=84, H=54, hover=8, float_=8, head=1.25, w=.9, seed=18, legs=IMN, boot=None, digi=True, claws='#e8d8b0', torso=IMN, belt='leather', pre=lambda c, s: (wings(c, s, Mat('#4a2030', dither=.3), 30, 25), tail(c, s, IMN, 22, 2, 'bone')), hd=lambda c, s: h_demon(c, s, IMN, horn=10, eye='#b6f04a', curl=-.2), arm=IMN, armr=2.2, aclaws='bone', fa=('ready', 'thrust'), ba=('claw', 'fwd'), wpn=W_(spear, 30, 5, up=22, down=12, head=9, w=1.6, tip=Mat('#a8d83a', spec=.6)), post=lambda c, s: motes(c, s, '#b6f04a', 6, 22, 2))
DUE = Mat('#86807e', dither=.35)
H('duergar-ilyich', W=112, Ht=86, H=66, w=1.42, stance=1.3, head=1.15, legs_=.82, seed=19, cape=Mat('#5a2420'), legs='darksteel', boot='iron', knee='iron', torso='darksteel', plate='darksteel', trim='gold', skirt='darkleather', belt='gold', hd=lambda c, s: (h_human(c, s, DUE, beard=Mat('#c8bfb4', dither=.2), eye='#ff8a2a', brow='#e0d8cc', glow=.5), c.robe([(s.head[1] + 5, s.head[0] - 8, s.head[0] + 3), (s.head[1] + 21, s.head[0] - 6, s.head[0] + 0)], Mat('#c8bfb4', dither=.2), 13, depth=3, folds=2, hem=1), s.helm('darksteel', 'cap', trim='gold'), crown_(c, s, 'iron', gem='#ff6a2a', tall=4)), arm=DUE, pad='darksteel', padr=6.6, cuff='gold', glove='darksteel', ba=('low', 'fwd'), fa=('ready', 'swing'), wpn=W_(hammer, 60, -4, L=28, w=5.5, h=8, core='#ff7a2a', head='darksteel'))
H('duergar-taskmaster', W=100, Ht=74, H=56, w=1.35, stance=1.3, head=1.15, legs_=.82, seed=20, legs='darkleather', boot='iron', torso='darkleather', plate='rust', belt='leather', hd=lambda c, s: (h_human(c, s, DUE, beard=Mat('#5a4a44'), eye='#ff8a2a', brow='#4a3a34'), s.helm('iron', 'cap')), arm=DUE, pad='rust', cuff='leather', ba=('low', 'fwd'), off=lambda c, s, h: c.limb([(h[0], h[1], 1.2, 3), (h[0] - 8, h[1] + 8, .9, 3), (h[0] - 15, h[1] + 3, .8, 3), (h[0] - 22, h[1] + 9, .5, 3)], 'darkleather'), wpn=W_(mace, 50, -4, L=17, r=4.4))
B('plaguebound-cur', W=92, Ht=56, H=25, L=31, m=Mat('#5f6644', tex='fur', dither=.5), chest=8, rump=6, tailL=16, ribs=True, eye='#c8f04a', spine='moss', snout=8, post=lambda c, s: [c.ball(s.chest[0] + 6 + i * 7, s.chest[1] - 5 + (i % 2) * 4, 2, 1.7, Mat('#a8c83a', glow=True), 12) for i in range(3)], seed=21)
CWT = Mat('#7c8c8a', dither=.5, tex='grit')
H('cell-wight', W=92, Ht=80, H=64, hunch=.3, seed=22, legs=CWT, boot=None, torso=CWT, chest=.88, skirt=Mat('#4a4650'), skirtL=16, robe=None, hd=lambda c, s: h_ghoul(c, s, CWT, eye='#9fe8ff', hair=Mat('#3a3a44')), arm=CWT, armr=2.3, aclaws='bone', cuff='iron', fa=('claw', 'thrust'), ba=('fwd', 'aim'), post=lambda c, s: chain(c, s.sh_f[0] - 8, s.sh_f[1] + 14, s.sh_f[0] + 6, s.sh_f[1] + 24))
H('famished-ghast', W=98, Ht=76, H=66, hunch=.9, head=1.15, stance=1.4, seed=23, legs=Mat('#a09a84', dither=.5, tex='grit'), boot=None, claws='#e8dcc0', torso=Mat('#a09a84', dither=.5, tex='grit'), chest=.8, belly=.7, skirt=Mat('#3a2a2a'), skirtL=8, hd=lambda c, s: h_ghoul(c, s, Mat('#a09a84', dither=.4), eye='#ff5a3a'), arm=Mat('#a09a84', dither=.4), armr=2.2, aclaws='bone', fa=('claw', 'thrust'), ba=('claw', 'aim'))
H('gallows-wight', W=104, Ht=94, H=76, hunch=.2, seed=24, robe=Mat('#3f4a4c'), flare=1.35, tabard=Mat('#55625c'), tab=.5, hd=lambda c, s: (h_ghoul(c, s, CWT, eye='#6affd0', hair=Mat('#2a2a30')), c.limb([(s.neck[0] - 5, s.neck[1] + 1, 1.6, 12), (s.neck[0] + 5, s.neck[1] + 2, 1.6, 12)], 'wood'), c.limb([(s.neck[0] + 5, s.neck[1], 1.3, 8), (s.neck[0] + 11, s.neck[1] - 14, 1.2, -10), (s.neck[0] + 8, s.neck[1] - 26, 1, -10)], 'wood')), arm=CWT, sleeve=Mat('#3f4a4c'), wide=5, aclaws='bone', fa=('claw', 'thrust'), ba=('cast', 'fwd'), post=lambda c, s: motes(c, s, '#6affd0', 7, 26, 4))

# ------------------------------------------------------------ chapter 2, Stormhaven
H('cult-fanatic', W=90, Ht=82, H=64, seed=7, robe=Mat('#4a3038'), flare=1.5, tabard='red', tab=.62, belt='gold', buckle=None, hd=lambda c, s: s.hood('red', eye='#ffcf4a', peak=5, glow=.6), arm='paleskin', sleeve=Mat('#4a3038'), wide=4, fa=('ready', 'thrust'), ba=('cast', 'fwd'), wpn=W_(dagger, 45, 8, L=15, curve=2), post=lambda c, s: c.ball(s.chest[0] - 1, s.chest[1] + 3, 2.4, 2.4, 'gold', 14))
SHD = Mat('#2e2642', dither=.3)
H('shadow', W=92, Ht=82, H=66, hunch=.35, seed=25, hover=4, robe=SHD, flare=1.2, torso=SHD, fade=(16, 0), hd=lambda c, s: (s.hood(SHD, void=False), eyes(c, s.head[0], s.head[1], -1, '#c8a8ff', gap=5, glow=1)), arm=SHD, aclaws=SHD, fa=('claw', 'thrust'), ba=('claw', 'aim'), post=lambda c, s: motes(c, s, '#7a5ab8', 8, 22, 6, .7), shade=-.03)
VC = Mat('#4d5168'); VC2 = Mat('#3a3a52')


def veiled(**k):
    d = dict(W=100, Ht=84, H=66, robe=VC, flare=1.4, tabard=VC2, belt='iron', buckle='iron', hd=lambda c, s: s.hood(VC, eye='#c8b0ff', peak=4), arm='paleskin', sleeve=VC, wide=4); d.update(k); return d


H('cowled-enforcer', **veiled(seed=26, plate='darksteel', pad='darksteel', cuff='darksteel', glove='darkleather', wide=0, fa=('ready', 'swing'), wpn=W_(mace, 55, -2, L=20, r=4.2, head='steel'), ba=('cast', 'fwd'), off=lambda c, s, h: (c.ball(h[0] - 2, h[1] - 3, 2.6, 2.6, Mat('#a880ff', glow=True), 6), c.glow(h[0] - 2, h[1] - 3, 10, '#a880ff', .8))))
H('wardens-apprentice', **veiled(seed=27, H=60, robe=Mat('#5a5a4a'), tabard=Mat('#40403a'), hd=lambda c, s: s.hood(Mat('#5a5a4a'), eye='#ffe08a', peak=2), sleeve=Mat('#5a5a4a'), fa=('ready', 'thrust'), wpn=lambda c, s, h: staff(c, h, -1, 82 if not s.st else 25, up=20, down=26, orb='#ffe08a', orbr=2.4)))
H('cowled-conjurer', **veiled(seed=28, robe=Mat('#4a4478'), tabard=Mat('#332c58'), hd=lambda c, s: s.hood(Mat('#4a4478'), eye='#8ac8ff', peak=5), sleeve=Mat('#4a4478'), fa=('cast', 'fwd'), ba=('cast', 'aim'), wpn=lambda c, s, h: (c.ball(h[0] - 3, h[1] - 4, 3.6, 3.6, Mat('#6ab8ff', glow=True, dither=.1), 16), c.glow(h[0] - 3, h[1] - 4, 13 if not s.st else 18, '#4a9aff', .9)), post=lambda c, s: motes(c, s, '#8ac8ff', 8, 26, 3)))
H('cowled-wardpriest', **veiled(seed=29, robe=Mat('#6a6670'), tabard=Mat('#8a8478'), belt='gold', hd=lambda c, s: s.hood(Mat('#6a6670'), eye='#ffe9a8', peak=2), sleeve=Mat('#6a6670'), wide=2, ba=('guard', 'grip'), off=lambda c, s, h: shield(c, h, 'kite', 8, z=2, face=M['white'], rim='gold'), fa=('ready', 'swing'), wpn=W_(mace, 60, 0, L=19, r=3.8, head='gold')))
H('cowled-magus', **veiled(seed=30, H=76, Ht=96, W=112, robe=Mat('#3c3460'), tabard=Mat('#5a3f8c'), belt='gold', cape=Mat('#2a2444'), hd=lambda c, s: (s.hood(Mat('#3c3460'), eye='#e0a8ff', peak=7), c.limb([(s.head[0] - 9, s.head[1] - 4, 1.1, 14), (s.head[0], s.head[1] - 6, 1.1, 16), (s.head[0] + 6, s.head[1] - 5, 1.1, 14)], 'gold')), sleeve=Mat('#3c3460'), wide=7, fa=('ready', 'thrust'), wpn=lambda c, s, h: staff(c, h, -1, 80 if not s.st else 30, up=28, down=32, orb='#d080ff', top='claw'), ba=('cast', 'aim'), off=lambda c, s, h: c.glow(h[0] - 3, h[1] - 3, 13, '#d080ff', .9), post=lambda c, s: motes(c, s, '#e0a8ff', 10, 30, 2)))
H('cowled-houndmaster', **veiled(seed=31, H=74, Ht=92, W=112, robe=None, torso='darkleather', legs='darkleather', plate='darkleather', skirt=VC2, tabard=None, belt='leather', cape=VC, hd=lambda c, s: s.hood(VC, eye='#8ac8ff', peak=3), wide=0, cuff='iron', pad='fur', padr=5.6, fa=('ready', 'swing'), wpn=W_(axe, 55, 0, L=22, size=1.0), ba=('low', 'fwd'), off=lambda c, s, h: (chain(c, h[0], h[1], h[0] - 14, h[1] + 14, z=3, sag=3), c.ball(h[0] - 14, h[1] + 16, 3.4, 2.4, 'iron', 3))))
H('athkatla-magistrate', W=116, Ht=98, H=78, w=1.12, seed=32, robe=Mat('#2f3a78'), flare=1.45, tabard=Mat('#8a1f2a'), tab=.4, belt='gold', cape=Mat('#c8bfb0', dither=.3), capeL=20, hd=lambda c, s: (h_human(c, s, 'paleskin', hair=Mat('#d8d0c4', dither=.2), long=14, eye='#3a4a8a', brow='#8a8078', old=True), c.poly([(s.head[0] - 9, s.head[1] - 5), (s.head[0] + 8, s.head[1] - 6), (s.head[0] + 6, s.head[1] - 13), (s.head[0] - 6, s.head[1] - 12)], 'black', 14, bevel=2, dome=.5), c.limb([(s.head[0] - 9, s.head[1] - 5, 1.2, 17), (s.head[0] + 9, s.head[1] - 6, 1.2, 17)], 'gold')), arm='paleskin', sleeve=Mat('#2f3a78'), wide=7, cuff='white', fa=('ready', 'swing'), wpn=W_(hammer, 58, 5, L=16, w=3, h=5, head='wood', haft='gold', back=4), ba=('cast', 'high'), off=lambda c, s, h: (c.line(h[0] - 8, h[1] - 3, h[0] + 6, h[1] - 3, '#e8b84a'), c.line(h[0] - 8, h[1] - 3, h[0] - 8, h[1] + 3, '#c08a2c'), c.line(h[0] + 6, h[1] - 3, h[0] + 6, h[1] + 3, '#c08a2c'), c.ball(h[0] - 8, h[1] + 4, 3, 1.3, 'gold', 6), c.ball(h[0] + 6, h[1] + 4, 3, 1.3, 'gold', 6)), post=lambda c, s: c.ball(s.chest[0] - 1, s.chest[1] + 1, 2.6, 2.6, 'gold', 14))
H('bandit-captain', W=106, Ht=86, H=68, w=1.08, seed=33, cape=Mat('#5a2a2a'), legs=Mat('#4a3a34'), boot='darkleather', torso='linen', plate='leather', skirt='leather', belt='gold', sash='red', hd=lambda c, s: (h_human(c, s, 'skin', beard=Mat('#3a2418'), hair=Mat('#3a2418'), eye='#6a4a2a', scar=True), c.limb([(s.head[0] - 13, s.head[1] - 5, 1.8, 13), (s.head[0], s.head[1] - 7.5, 3, 14), (s.head[0] + 11, s.head[1] - 6, 1.8, 13)], 'darkleather'), c.ball(s.head[0], s.head[1] - 9, 7, 4, 'darkleather', 12), c.limb([(s.head[0] + 4, s.head[1] - 9, 1.4, 14), (s.head[0] + 12, s.head[1] - 15, 1.6, 14), (s.head[0] + 16, s.head[1] - 12, .7, 14)], 'red')), arm='skin', sleeve='linen', cuff='leather', glove='darkleather', wpn=W_(sword, 50, 3, L=27, curve=4, w=2.4), ba=('low', 'fwd'), off=W_(dagger, 20, 0, L=11))
H('slaver-cuirassier', W=106, Ht=88, H=70, w=1.2, seed=34, legs='darksteel', boot='steel', torso='darkleather', plate='steel', trim='red', skirt='red', belt='leather', hd=lambda c, s: s.helm('steel', 'great', trim='red', plume=M['red'], eye='#ff9a5a'), arm='darksteel', pad='steel', padr=5.8, cuff='steel', glove='darkleather', ba=('low', 'fwd'), off=lambda c, s, h: (chain(c, h[0], h[1], h[0] - 3, h[1] + 14, z=3, sag=2), c.ball(h[0] - 3, h[1] + 17, 3.4, 3.4, 'iron', 3)), wpn=W_(sword, 55, 2, L=28, w=2.6))
H('slaver-overseer', W=114, Ht=94, H=76, w=1.3, belly=1.15, seed=35, cape='red', legs='darkleather', boot='darkleather', torso='leather', plate='darkleather', trim='gold', skirt='red', belt='gold', hd=lambda c, s: (h_human(c, s, 'skin', beard=Mat('#2a1c18'), eye='#6a3a1a', scar=True, brow='#2a1c18'), s.helm('darksteel', 'cap', trim='gold')), arm='skin', armr=3.3, pad='steel', padr=6, cuff='gold', fa=('high', 'thrust'), wpn=lambda c, s, h: c.limb([(h[0], h[1], 1.4, 14)] + ([(h[0] - 9, h[1] - 2, 1.2, 14), (h[0] - 19, h[1] + 3, 1, 14), (h[0] - 29, h[1] + 1, .6, 14)] if s.st else [(h[0] - 7, h[1] - 8, 1.2, 14), (h[0] - 14, h[1] - 3, 1, 14), (h[0] - 16, h[1] + 9, .8, 14), (h[0] - 10, h[1] + 15, .6, 14)]), 'darkleather'), ba=('low', 'fwd'), off=lambda c, s, h: (staff(c, h, -1, 90, up=8, down=4, z=4), c.ball(h[0], h[1] - 11, 3, 3, Mat('#ff8a3a', glow=True), 6), c.glow(h[0], h[1] - 11, 11, '#ff7a2a', .8)))
H('lash-captain', W=104, Ht=82, H=66, w=1.15, seed=36, legs='darkleather', boot='leather', torso='skin', plate=None, sash='darkleather', belt='leather', skirt='darkleather', hd=lambda c, s: h_human(c, s, 'skin', hair=Mat('#6a3a20'), wild=5, eye='#8a3a1a', scar=True), arm='skin', armr=3.1, cuff='leather', pad='rust', padr=5, fa=('high', 'thrust'), wpn=lambda c, s, h: c.limb([(h[0], h[1], 1.4, 14)] + ([(h[0] - 9, h[1] - 2, 1.2, 14), (h[0] - 18, h[1] + 3, 1, 14), (h[0] - 27, h[1] + 1, .6, 14)] if s.st else [(h[0] - 7, h[1] - 7, 1.2, 14), (h[0] - 13, h[1] - 1, 1, 14), (h[0] - 14, h[1] + 10, .8, 14)]), 'rust'), ba=('low', 'fwd'), off=W_(dagger, 20, 0, L=11))

def stalker_head(c, s):
    x, y = s.head; f = s.f; c.ball(x, y, 6.4, 5.4, 'bone', 7); c.limb([(x + f * 3, y + 1, 3.6, 8), (x + f * 14, y + 4, 1.8, 8)], 'bone'); d = 5 if s.st else 2
    c.limb([(x + f * 2, y + 4 + d * .4, 2, 6), (x + f * 12, y + 6 + d, 1.2, 6)], 'bone')
    for i in range(10): c.px(x + f * (3 + i), y + 5 + (i % 2), '#efe2b8' if i % 2 else INK)
    c.ball(x + f * 2.5, y - 1, 2.2, 2, VOID, 14, rz=.3); c.px(x + f * 2, y - 1.5, '#8affd0'); c.glow(x + f * 2.5, y - 1, 5, '#8affd0', .7)


B('bone-stalker', W=108, Ht=66, H=31, L=37, m='bone', chest=6.5, rump=5, legr=1.5, tailL=26, tailr=1.6, ribs=True, spine='bone', ear=0, neck=(12, 8), hr=6, head2=stalker_head, seed=35,
  post=lambda c, s: [c.limb([(s.chest[0] + 2 + i * 4, s.chest[1] - 6, 1.1, 10), (s.chest[0] + 1 + i * 4, s.chest[1] + 2, 1.1, 12), (s.chest[0] + 4 + i * 4, s.chest[1] + 9, .9, 9)], 'bone') for i in range(5)])
