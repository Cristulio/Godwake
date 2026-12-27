"""Chapters 6 to 10."""
from props import *
from scenes_a import puddle, straw

SC = {}


def scene(i):
    def w(fn): SC[i] = fn; return fn
    return w


# ================================================================ 6. beyond: the Wheel
VS = Mat('#5a5674', dither=.5); GT = '#f0c860'


def void(seed, neb=('#1a1038', '#3a2060'), stars=.010):
    s = Scene(seed, amb=.24, tint='#6a6ac8', fog='#140e2a'); s.sky(['#05040e', '#0c0a22', '#160f34', '#0a0818'], 230, stars=stars, clouds=neb, cloudy=(20, 170), cs=(80, 40)); return s


def isle(s, x, y, w, d=40, m=VS, seed=0):
    t = np.clip(1 - ((s.X - x) / (w / 2)) ** 2, 0, 1); lo = y + d * t ** .7 * (.7 + .6 * fbm(s.X / 7, s.X * 0 + seed, s.seed)); s.at = 20; s.area((np.abs(s.X - x) < w / 2) & (s.Y >= y) & (s.Y < lo), m, rock(12, s.seed + seed, 8)); s.up(1); s.poly([(x - w / 2, y), (x - w / 2 + 6, y - 4), (x + w / 2 - 6, y - 4), (x + w / 2, y), (x + w / 2, y + 2), (x - w / 2, y + 2)], m, 2, bevel=1, tilt=(0, -.8), bias=.06)


@scene('ch6-combat')
def _():
    s = void(61); s.air = .4; wheel(s, 300, 70, 74, 'bronze', 12, 7, teeth=30); wheel(s, 120, 40, 40, 'bronze', 8, 5, teeth=18, rot=.3); s.air = .2; wheel(s, 200, 112, 28, 'gold', 6, 4, teeth=14); s.air = 0; isle(s, 60, 108, 60, 26); isle(s, 360, 132, 70, 26, seed=2)
    s.floor(VS, tiles(30, 26, 61, .14, .34), 156); s.light(300, 70, 40, 130, GT, .6); s.light(40, 40, 70, 130, '#e8b870', .6); column(s, 60, 40, 106, 9, VS, 5); column(s, 360, 60, 130, 9, VS, 5, cap=False); s.mist(158, 7, '#6a5ac0', .5); specks(s, 60, [GT, '#fff0c0', '#c8b8ff'], 20, 180); return s


@scene('ch6-elite')
def _():
    s = void(62); s.at = 6
    for x in (40, 372): s.up(); s.poly([(x - 9, -10), (x + 9, -10), (x + 11, 158), (x - 11, 158)], 'darkwood', 0, bevel=3); s.poly([(x - 13, 10), (x + 13, 10), (x + 13, 20), (x - 13, 20)], 'bronze', 4, bevel=2)
    s.up(); s.poly([(34, 12), (378, 12), (378, 22), (34, 22)], 'darkwood', 1, bevel=2.4); q = rnd(s)
    for i in range(74): x = 54 + i * 4.15; c = (GT, '#d89838', '#fff0c0', '#c84a5a', '#8a78d8')[q.choice((0, 0, 0, 1, 1, 2, 3, 4))]; s.line(x, 22, x + math.sin(i / 6) * 3, 118 + 14 * math.sin(i / 9), c, .85)
    k = (s.X > 54) & (s.X < 358) & (s.Y > 116 + 14 * np.sin((s.X - 54) / 37)) & (s.Y < 152); u = np.floor(s.X / 3) + np.floor(s.Y / 3) * 2; s.at = 10; s.area(k, 'plum', lambda a, b: (np.sin(a * 2) * .6 + np.sin(b * 2) * .6, ((np.floor(a / 14) + np.floor(b / 9)) % 2 - .5) * .3)); [wheel(s, x, 134, 6, 'gold', 8, 1.6, 12) for x in (100, 206, 312)]
    s.up(); s.limb([(30, 153, 5, 6), (382, 153, 5, 6)], 'darkwood'); s.glow(206, 90, 130, GT, .35); s.light(206, 90, 40, 150, GT, .8); s.floor(VS, tiles(28, 24, 62, .12, .34), 158); wheel(s, 40, 96, 26, 'bronze', 8, 4, 16, 14); wheel(s, 372, 96, 26, 'bronze', 8, 4, 16, 14); specks(s, 50, [GT, '#fff0c0']); return s


@scene('ch6-boss')
def _():
    s = void(63, ('#24103a', '#5a2a60')); s.glow(206, 76, 150, '#f0a050', .22); s.air = .1; wheel(s, 206, 76, 92, 'bronze', 0, 8, teeth=40, hub=0); wheel(s, 206, 76, 66, 'gold', 16, 5, hub=.42); s.air = 0; d = np.hypot(s.X - 206, s.Y - 76); s.paint(d < 32, '#050208'); s.paint((d >= 32) & (d < 34.5), '#ffe8b0'); s.paint((d >= 34.5) & (d < 36.5), '#f08a3a'); s.light(206, 76, 60, 160, '#ffb868', .9)
    s.floor(VS, tiles(30, 26, 63, .14, .34), 158); stairs(s, 206, 166, 110, 3, 5, VS, 10)
    for x in (36, 90, 322, 376): column(s, x, 20 if x in (90, 322) else 0, 158, 12, VS, 6, cap=True)
    threads(s, 206, 108, 206, 158, 18, GT, (20, 190)); specks(s, 70, [GT, '#fff0c0', '#ff9a5a'], 10, 190); return s


@scene('ch6-event')
def _():
    s = void(64, ('#101a44', '#2a4a80'), .02); s.air = .3; wheel(s, 330, 60, 44, 'bronze', 10, 5, 22); s.air = 0; isle(s, 96, 96, 80, 30); tree(s, 96, 94, 74, 5, leaf=Mat('#c8a050', dither=.7), z=20); arch(s, 250, 140, 48, 84, VS, 7, fill=None); s.light(96, 50, 40, 90, GT, .7); s.light(260, 60, 60, 120, '#8ab0ff', .5)
    isle(s, 250, 140, 120, 10); s.lake(146, '#141a48', .25, 2); s.up(60); mk = s.Y > 178 + (fbm(s.X / 20, s.X * 0, 4) - .5) * 10; s.at = 40; s.area(mk, VS, tiles(26, 10, 64, .1)); specks(s, 60, [GT, '#c8d8ff'], 20, 200); candles(s, 60, 190, 6, 34, r=60, p=.6, z=50); return s


@scene('ch6-vista')
def _():
    s = void(65, stars=.014); s.glow(250, 86, 170, '#e89050', .5); s.air = .16; wheel(s, 250, 86, 116, 'bronze', 0, 8, 54, hub=0); wheel(s, 250, 86, 82, 'gold', 24, 5, hub=.3); wheel(s, 250, 86, 44, 'bronze', 12, 4, 26, hub=.5); s.air = 0; s.paint(np.hypot(s.X - 250, s.Y - 86) < 20, '#060309'); s.light(250, 86, 40, 160, '#ffb868', .8)
    for x, y, w in ((70, 160, 110), (150, 178, 50), (196, 188, 40), (236, 196, 40), (360, 176, 60)): isle(s, x, y, w, w * .4, seed=x)
    column(s, 40, 96, 158, 8, VS, 5); column(s, 96, 110, 158, 8, VS, 5, cap=False); s.up(); s.limb([(70, 157, 2.2, 5), (70, 150, 2.6, 5), (70, 146, 1.8, 5)], 'black'); s.robe([(148, 67, 73), (157, 64, 76)], 'red', 6, 2); specks(s, 60, [GT, '#fff0c0'], 20, 200); return s


# ================================================================ 7. the Drowned Archive
DR = Mat('#4f7272', dither=.5); DW = '#0c3a3e'; TEAL = '#58d8c8'


def drowned(seed, shaft_=True):
    s = Scene(seed, amb=.22, tint='#2a9a9a', fog='#0e3438'); s.wall(DR, blocks(38, 19, seed, 2.4)); s.light(206, 0, 60, 140, '#8ae8d8', .5)
    if shaft_: rays(s, 90, -6, 4, 18, 190, 60, '#7ae0d0', .28)
    return s


def flood(s, y=150, seed=0): s.lake(y, DW, .34, 2.6); specks(s, 40, ['#a8fff0', TEAL], 30, 200, seed); s.up(50); s.at = 40; q = rnd(s, 5 + seed); [s.poly([(x, y_), (x + 8, y_ - 2), (x + 9, y_ + 2), (x + 1, y_ + 4)], 'linen', 0, bevel=.8, tilt=(0, -.4)) for x, y_ in [(q.uniform(20, 390), q.uniform(y + 6, 204)) for _ in range(9)]]; return s


def kelp(s, x, y, h, c=('#1e5a4a', '#2f8a6a', '#5ac090'), n=3):
    q = rnd(s, int(x))
    for i in range(n):
        p = q.uniform(0, 6); hh = h * q.uniform(.6, 1); xx = x + i * 5
        for j in range(int(hh)): X = xx + math.sin(j / 9 + p) * 3 * j / hh; s.px(X, y - j, c[0]); s.px(X + 1, y - j, c[1]); j % 6 == 0 and [s.px(X + (2 + k) * (1 if j % 12 else -1), y - j - k // 2, c[2]) for k in range(4)]


@scene('ch7-combat')
def _():
    s = drowned(71)
    for x, h, sd in ((44, 140, 1), (118, 118, 2), (300, 124, 3), (372, 142, 4)): bookcase(s, x, 158, 62, h, seed=sd, empty=.22)
    arch(s, 209, 158, 70, 112, DR, 7, fill=Mat('#0e2c30', dither=.3)); s.glow(209, 110, 50, TEAL, .5); lantern(s, 82, 50, 50, 'teal', 90, .9); lantern(s, 336, 58, 58, 'teal', 80, .8); vines(s, 160, 180, 0, 5, 60, ('#1e5a4a', '#2f8a6a', '#123a34')); vines(s, 246, 262, 0, 4, 50, ('#1e5a4a', '#2f8a6a', '#123a34')); return flood(s, 150)


@scene('ch7-elite')
def _():
    s = drowned(72); d = np.hypot(s.X - 206, s.Y - 40); s.paint(d < 34, np.stack([40 + 0 * d, 150 - d, 150 - d], -1)); wheel(s, 206, 40, 35, 'bronze', 8, 3, hub=.12); s.light(206, 40, 50, 120, '#8af0e0', .8)
    for x in (30, 112, 300, 382): column(s, x, 0, 160, 13, DR, 6)
    statue(s, 72, 160, 96, DR, ('low', 'ready'), 'staff', eye=TEAL, f=1); statue(s, 340, 160, 96, DR, ('low', 'ready'), 'staff', eye=TEAL); table(s, 206, 164, 120, 26, 'darkwood', 30); s.up(3); [s.poly([(166 + i * 26, 137), (182 + i * 26, 136), (180 + i * 26, 132), (168 + i * 26, 133)], 'linen', 5, bevel=.8) for i in range(4)]; candles(s, 206, 138, 3, 12, 'teal', 60, .6); kelp(s, 142, 160, 70); kelp(s, 262, 160, 84); return flood(s, 152, 1)


@scene('ch7-boss')
def _():
    s = drowned(73, False); wheel(s, 206, 78, 70, 'bronze', 0, 9, 26, 6, hub=0); d = np.hypot(s.X - 206, s.Y - 78); s.at = 2; s.area(d < 62, 'darksteel', lambda u, v: (np.sin(np.hypot(u - 206, v - 78) / 3) * .8, (np.sin(np.arctan2(v - 78, u - 206) * 12) > .8) * -.14)); s.up(3); s.ball(206, 78, 24, 24, 'bronze', 0, rz=8); s.up(2); s.ball(206, 78, 13, 9, 'white', 8); s.ball(206, 78, 6, 7, Mat(TEAL, glow=True), 14); s.ball(206, 78, 2, 5, VOIDM, 20); s.glow(206, 78, 60, TEAL, .7); s.light(206, 78, 60, 140, TEAL, .9)
    for i in range(12): a = i * math.pi / 6; s.px(206 + 44 * math.cos(a), 78 + 44 * math.sin(a), '#b8fff0'); sigil(s, 206 + 50 * math.cos(a), 78 + 50 * math.sin(a), ('eye', 'drop', 'sun')[i % 3], TEAL) if i % 2 else 0
    bookcase(s, 34, 160, 64, 150, seed=1, empty=.2); bookcase(s, 378, 160, 64, 150, seed=2, empty=.2)
    for x in (92, 320): column(s, x, 0, 160, 14, DR, 6)
    altar(s, 206, 162, 64, 18, DR, 34, TEAL, 'eye'); s.up(3); s.at = 46; s.poly([(180, 141), (206, 144), (206, 136), (182, 132)], 'linen', 4, bevel=1, tilt=(-.2, -.4)); s.poly([(232, 141), (206, 144), (206, 136), (230, 132)], 'linen', 4, bevel=1, tilt=(.2, -.4)); return flood(s, 154, 2)


@scene('ch7-event')
def _():
    s = drowned(74); bookcase(s, 50, 154, 76, 132, seed=1); bookcase(s, 360, 154, 76, 132, seed=2, empty=.3); s.floor('darkwood', planks(16, 74, True)); window(s, 206, 54, 70, 60, True, '#2a8a90', 'bronze', light=0); q = rnd(s); [s.poly([(x, y), (x + 5, y - 2), (x + 5, y + 2)], 'teal', 40, bevel=.4) for x, y in ((186, 46), (222, 62))]; s.light(206, 54, 50, 110, TEAL, .6)
    table(s, 206, 164, 100, 26, 'wood', 40); s.up(3); candles(s, 178, 136, 3, 12, r=100, p=1, z=50); s.at = 50; s.poly([(196, 138), (226, 138), (222, 133), (200, 133)], 'linen', 6, bevel=.8); skull(s, 240, 135, 4, z=50); s.limb([(230, 138, .8, 8), (234, 126, .5, 8)], 'white'); puddle(s, 100, 184, 60, 8, '#1a5a60', '#8ae0d8'); puddle(s, 330, 190, 50, 7, '#1a5a60', '#8ae0d8'); lantern(s, 290, 70, 70, r=70, p=.7); return s


@scene('ch7-vista')
def _():
    s = Scene(75, amb=.24, tint='#2a9a9a', fog='#125058'); s.paint(s.Y < 260, np.stack([np.interp(s.Y, [0, 210], [46, 4]), np.interp(s.Y, [0, 210], [160, 34]), np.interp(s.Y, [0, 210], [160, 44])], -1)); rays(s, 60, -6, 7, 16, 210, 46, '#a8fff0', .26); s.light(206, -10, 50, 200, '#a8ffe8', .9); s.air = .5; [column(s, x, y, 180, 6, DR, 4) for x, y in ((60, 110), (90, 96), (330, 100), (360, 118))]
    s.air = .28; block(s, 206, 178, 150, 60, DR, 4); s.up(); s.ball(206, 118, 62, 56, DR, 0, cut=lambda X, Y: Y < 119); [s.limb([(206 + d * 60, 118, 2, 6), (206 + d * 42, 80, 2, 22), (206, 63, 2, 26)], 'bronze') for d in (-1, -.4, .4, 1)]; s.ball(206, 58, 7, 9, 'bronze', 20); arch(s, 206, 178, 34, 46, DR, 6); [arch(s, 206 + d, 172, 14, 32, DR, 3) for d in (-52, 52, -34 - 40 + 40, 34)]; s.glow(206, 164, 30, TEAL, .8)
    s.air = .1; mk = s.Y > 176 + (fbm(s.X / 20, s.X * 0, 4) - .5) * 14; s.at = 30; s.area(mk, 'wet', rock(16, 75, 8)); s.air = 0; kelp(s, 24, 206, 110, n=5); kelp(s, 380, 208, 130, n=5); kelp(s, 120, 200, 40); statue(s, 316, 198, 60, DR, ('low', 'fwd')); specks(s, 90, ['#d8fff8', TEAL, '#a8fff0'], 0, 205); return s


# ================================================================ 8. the Ashfall March
WAR = ['#1a1218', '#3a1e20', '#7a3222', '#c8602a']; ASHF = Mat('#5a4e4a', dither=.6); EMB = ['#ff9a3a', '#ffcf6a', '#e85a1e']


def war(seed, y=152):
    s = Scene(seed, amb=.23, tint='#6a5a78', fog='#6a3426'); s.sky(WAR, y, clouds=('#1c1418', '#5a3028'), cloudy=(0, 120), cs=(60, 18)); s.glow(206, y, 180, '#ff7a2a', .35); return s


def embers(s, n=70): specks(s, n, EMB, 10, 200); return s


@scene('ch8-combat')
def _():
    s = war(81); s.air = .5; stakes(s, 150, 150, 7, 90, 24, 'dark', 0); banner(s, 250, 92, 12, 34, 'black', None, z=0); s.up(); s.limb([(243, 88, 1.2), (243, 152, 1.2)], 'dark'); s.air = .25; tower(s, 330, 152, 40, 60, 'ash', lit=0); s.air = 0; s.floor(ASHF, earth(9, 81, 5), k=.6); s.light(206, 130, -10, 130, '#ff8a3a', .8); s.light(20, 30, 70, 120, '#ffa060', .5)
    stakes(s, 46, 164, 6, 80, 44, z=30); stakes(s, 372, 166, 5, 64, 38, z=30, lean=-.4); s.up(); s.limb([(112, 160, 1.5), (126, 104, 1.3)], 'wood'); s.robe([(106, 126, 150), (134, 122, 146)], 'wine', 2, 1.4, 2.4, .5, hem=4); bones(s, 170, 162, 9, 60); s.up(); s.ball(268, 158, 12, 12, 'wood', 0, rz=3); s.ball(268, 158, 3, 3, 'iron', 6); rubble(s, 312, 160, 9, 46, 6, 'ash'); flame(s, 292, 154); flame(s, 326, 156, False); s.glow(300, 148, 40, '#ff8030', .7); s.light(300, 146, 30, 80, '#ff8a3a', .9, 'flame'); return embers(s)


@scene('ch8-elite')
def _():
    s = war(82); s.air = .4; battlement(s, -40, 460, 150, 50, 'ash', broken=(250, 50, 50)); s.air = 0; s.floor(ASHF, earth(9, 82, 5), k=.6); s.light(250, 120, 0, 120, '#ff8a3a', .9); battlement(s, -40, 96, 156, 104, 'ash', 5); battlement(s, 326, 460, 156, 92, 'ash', 6, (330, 40, 60)); s.at = 14; s.up()
    for d in (0, 44): s.limb([(158 + d, 158, 3), (164 + d, 62, 2.6)], 'darkwood')
    for y in (62, 92, 122, 150): s.poly([(156, y), (210, y), (210, y + 5), (156, y + 5)], 'wood', 3, bevel=1.4)
    s.limb([(158, 152, 2, 4), (208, 96, 2, 4)], 'darkwood'); s.limb([(206, 122, 2, 4), (164, 68, 2, 4)], 'darkwood'); [flame(s, x, y) for x, y in ((170, 62), (200, 64), (186, 92), (206, 122))]; s.glow(186, 70, 60, '#ff8030', .8); s.light(186, 74, 30, 110, '#ff8a3a', 1., 'flame'); torch(s, 60, 84, r=80, p=.8); torch(s, 368, 92, r=80, p=.7); rubble(s, 290, 164, 16, 90, 8, 'ash'); banner(s, 28, 74, 22, 50, 'black', 'flame', '#e87a2a'); bones(s, 110, 168, 7, 40); return embers(s, 90)


@scene('ch8-boss')
def _():
    s = war(83); s.air = .45; stakes(s, 90, 152, 9, 150, 40, 'dark', 0, 0); stakes(s, 330, 152, 9, 150, 40, 'dark', 0, 0); s.air = 0; s.floor(ASHF, earth(9, 83, 5), k=.6); mk = s.Y > 158 - 62 * np.exp(-((s.X - 206) / 62) ** 2) + (fbm(s.X / 6, s.Y / 6, 3) - .5) * 14; s.at = 8; s.area(mk & (s.Y < 160), 'dark', rock(9, 83, 8)); q = rnd(s)
    for i in range(34): x = q.uniform(150, 262); y = 160 - 62 * math.exp(-((x - 206) / 62) ** 2) * q.random(); a = q.uniform(-.8, .8); s.up(1); s.limb([(x - 9, y + a * 8, 1.6), (x + 9, y - a * 8, 1.4)], q.choice(['darkwood', 'iron', 'oldbone']))
    [flame(s, x, y) for x, y in ((206, 96), (192, 108), (220, 106), (178, 128), (236, 126), (206, 120), (160, 146), (252, 146))]; s.glow(206, 104, 100, '#ff8a30', .7); s.light(206, 92, 40, 150, '#ff9a40', 1.15, 'flame')
    for x, m in ((44, 'wine'), (112, 'black'), (300, 'black'), (368, 'wine')): s.up(); s.at = 20; s.limb([(x, 162, 1.8), (x, 24, 1.4)], 'darkwood'); banner(s, x + 14, 30, 26, 74, m, 'flame', '#f08a30', 5)
    skull(s, 206, 84, 6, 'oldbone', 20, '#ffb050'); bones(s, 330, 168, 10, 70); bones(s, 80, 168, 8, 50); return embers(s, 110)


@scene('ch8-event')
def _():
    s = war(84); s.air = .5; [tent(s, x, 150, 34, 20, 'linen', 0) for x in (190, 232, 280)]; s.air = 0; s.floor(ASHF, earth(9, 84, 4), k=.6); s.light(20, 40, 70, 110, '#ffa060', .4); tent(s, 84, 160, 104, 66, 'linen', 14, True); q = rnd(s)
    for i in range(7): x = 268 + i * 21; y = 158 + (i % 3) * 5; s.up(1); s.at = 24; h = q.randint(14, 20); s.limb([(x, y, 1.6), (x + q.uniform(-2, 2), y - h, 1.4)], 'wood'); s.limb([(x - 5, y - h * .7, 1.3), (x + 5, y - h * .7, 1.3)], 'wood'); i % 2 and s.ball(x, y - h, 4, 3.4, 'iron', 2)
    s.at = 34; s.up(); [s.limb([(196 + d, 170, 2.6), (208 - d * .4, 164, 2.4)], 'darkwood') for d in (-14, 0, 14)]; flame(s, 204, 164); flame(s, 212, 166); s.glow(208, 154, 46, '#ff9a40', .8); s.light(208, 150, 40, 100, '#ffa048', 1.1, 'flame'); s.up(); [s.limb([(208 + d * 14, 170, 1.2), (208 + d * 2, 138, 1)], 'wood') for d in (-1, 1)]; crate(s, 24, 172, 26, 20); rack(s, 160, 158, 40); return embers(s, 50)


@scene('ch8-vista')
def _():
    s = war(85, 130); s.orb(110, 58, 16, '#e87a3a', '#c84a20', .6, False); s.ridge(132, 40, '#3a1e20', 3); s.air = .4; tower(s, 300, 128, 34, 56, 'ash', lit=0); battlement(s, 250, 372, 128, 26, 'ash', broken=(270, 30, 30)); s.air = 0; s.floor(ASHF, earth(11, 85, 5), 128, k=.6); s.light(206, 110, -10, 160, '#ff8a3a', .7); s.light(60, 20, 80, 150, '#ffa060', .4); q = rnd(s)
    for r in range(7):
        y = 134 + r * r * 1.25 + r * 3; k = .32 + r * .16
        for i in range(int(46 / k ** .8)): x = -10 + i * 9.4 * k ** .8 + (y - 130) * .3 + q.uniform(-1, 1); s.at = r * 8; s.limb([(x, y, 2.4 * k), (x, y - 9 * k, 3 * k)], 'dark'); s.ball(x, y - 13 * k, 2.6 * k, 2.6 * k, 'iron', 2); s.line(x + 3 * k, y, x + 3 * k, y - 24 * k, '#1a1012'); q.random() < .06 and s.px(x, y - 13 * k, '#ff9a3a')
        s.up(2)
    [banner(s, x, y, 10, 26, 'wine', None, torn=4, z=30) for x, y in ((90, 122), (220, 126), (330, 134))]; return embers(s, 120)


# ================================================================ 9. the Court of Masks
CRT = Mat('#5a4264', dither=.4); CRF = Mat('#6a5a6a', dither=.4); MG = '#ffc870'


def court(seed):
    s = Scene(seed, amb=.22, tint='#7a5ac8', fog='#1e1030'); s.wall(CRT, lambda u, v: (np.zeros_like(u) + (np.abs((u % 34) - 17) + np.abs((v % 44) - 22) * .75 < 5) * 1., (np.floor(u / 17) % 2 - .5) * .10 + (np.abs((u % 34) - 17) + np.abs((v % 44) - 22) * .75 < 5) * .12)); s.up(3); s.poly([(-20, 116), (440, 116), (440, 121), (-20, 121)], 'gold', 3, bevel=1.6); s.wall('darkwood', tiles(40, 60, seed, 0, .2), 121); s.floor(CRF, tiles(22, 22, seed, .4, .1)); return s


@scene('ch9-combat')
def _():
    s = court(91)
    for x in (70, 206, 342): frame(s, x, 74, 46, 74, 'gold', oval=x == 206)
    for x in (18, 138, 274, 394): column(s, x, 0, 153, 9, 'marble', 6); mask(s, x, 60, 6, 'gold', z=20, smile=1 if x % 4 else -1)
    chandelier(s, 138, 34, 60, 7, r=120, p=.8); chandelier(s, 274, 34, 60, 7, r=120, p=.8); curtain(s, -10, 40, 0, 150, 'wine', 4, 24, 1); s.at = 34; s.up(); mask(s, 316, 168, 6, 'white', z=36, smile=-1); s.line(322, 172, 334, 176, '#c83a4a'); return s


@scene('ch9-elite')
def _():
    s = court(92); q = rnd(s)
    for i, x in enumerate((36, 104, 172, 240, 308, 376)):
        frame(s, x, 78, 50, 112, 'gold'); s.up(2); s.at = 10
        s.robe([(76, x - 6, x + 6), (128, x - 11, x + 11)], 'black', 0, 3, bias=.04); s.ball(x, 68, 6, 7, 'black', 3); mask(s, x - 1, 68, 5, ('gold', 'white', 'red')[i % 3], z=14, smile=(1, -1)[i % 2], eye='#ff6a8a' if i in (1, 4) else None)
        for k in range(9): s.line(x - 20 + q.uniform(0, 40), 30 + q.uniform(0, 90), x - 20 + q.uniform(0, 40), 30 + q.uniform(0, 90), '#c8d8f0', .16)
    chandelier(s, 206, 22, 120, 11, r=160, p=.95); candles(s, 70, 160, 5, 20, r=60, p=.5); candles(s, 342, 160, 5, 20, r=60, p=.5); return s


@scene('ch9-boss')
def _():
    s = court(93); s.at = 4; w = arch(s, 206, 153, 170, 150, 'gold', 7, fill=Mat('#2a1838', dither=.3)); s.glow(206, 60, 100, '#c86af0', .4); mask(s, 206, 58, 34, 'gold', eye='#ff5a8a', z=10, smile=-1, horn=True); s.light(206, 58, 70, 110, MG, .6)
    curtain(s, 86, 150, 0, 152, 'wine', 5, 26, 1); curtain(s, 262, 326, 0, 152, 'wine', 5, 26, -1); swag(s, 86, 326, 6, 18, 5); stairs(s, 206, 162, 96, 4, 5, 'marble'); throne(s, 206, 143, 56, 40, 'gold', 'plum', 3, 34)
    for x, sm in ((26, 1), (66, -1), (346, -1), (386, 1)): mask(s, x, 66, 13, ('white', 'red')[sm > 0], z=10, smile=sm); banner(s, x, 88, 14, 30, 'plum', None)
    candles(s, 122, 160, 5, 22, r=90, p=.9); candles(s, 290, 160, 5, 22, r=90, p=.9); chandelier(s, 46, 24, 44, 5, r=80, p=.6); chandelier(s, 366, 24, 44, 5, r=80, p=.6); return s


@scene('ch9-event')
def _():
    s = court(94); frame(s, 84, 74, 60, 80, 'gold', oval=True); s.up(); [(s.ball(84 + 36 * math.cos(a), 74 + 47 * math.sin(a), 2, 2, Mat('#ffe8a0', glow=True), 14), s.glow(84 + 36 * math.cos(a), 74 + 47 * math.sin(a), 7, MG, .6)) for a in [i * math.pi / 6 for i in range(12)]]; s.light(84, 74, 30, 100, MG, .8); table(s, 84, 160, 84, 26, 'wood', 24, None); s.up(3); [s.limb([(58 + i * 12, 130, 2.2, 6), (58 + i * 12, 125, 1.2, 6)], ('teal', 'wine', 'gold', 'plum', 'glassy')[i]) for i in range(5)]
    s.at = 12; s.up(); s.poly([(196, 44), (392, 44), (392, 48), (196, 48)], 'gold', 0, bevel=1.4); q = rnd(s)
    for i, m in enumerate(('wine', 'navy', 'ivory', 'plum', 'teal', 'red', 'black')): x = 210 + i * 27; s.up(1); s.robe([(50, x - 5, x + 7), (62, x - 9, x + 10), (124 + i % 3 * 7, x - 12, x + 13)], m, 0, 4, 3, .6, hem=1.5, seed=i); mask(s, x + 1, 42, 5, ('gold', 'white', 'red')[i % 3], z=20, smile=(1, -1)[i % 2])
    crate(s, 304, 168, 50, 26, 'darkwood', 34); s.up(4); mask(s, 296, 136, 6, 'gold', z=40); s.robe([(138, 308, 326), (160, 312, 332)], 'wine', 4, 2, 2, .6, hem=2); lantern(s, 160, 60, 60, r=70, p=.6); return s


@scene('ch9-vista')
def _():
    s = Scene(95, hz=150, amb=.26, tint='#7a5ac8', fog='#4a2a58'); s.sky(['#120a24', '#2a1444', '#5a2a5c', '#a85060'], 156, stars=.002, clouds=('#2a1840', '#8a4468'), cloudy=(20, 100)); s.orb(330, 40, 15, '#f0d8c8', '#c878c0', .6); s.air = .22; block(s, 206, 154, 230, 74, CRT, 2); [column(s, 100 + i * 23.5, 84, 154, 5, 'marble', 4) for i in range(10)]; s.up(); s.poly([(84, 82), (206, 30), (328, 82)], 'plum', 2, bevel=2.4); tower(s, 88, 154, 26, 104, CRT, 'wine', 2, MG); tower(s, 324, 154, 26, 104, CRT, 'wine', 2, MG)
    mask(s, 206, 82, 34, 'gold', eye='#ffe08a', z=20, smile=1, horn=True); s.air = 0; arch(s, 206, 156, 26, 30, 'gold', 4); s.glow(206, 148, 30, MG, .9); s.light(206, 130, 50, 100, MG, .7); s.floor(CRF, tiles(24, 24, 95, .3, .2), 156); [lantern(s, x, y, 0, r=50, p=.6, z=30) for x, y in ((60, 158), (352, 158))]
    [s.limb([(x, y + 22, 1.6), (x, y + 4, 1.4)], 'iron') for x, y in ((60, 158), (352, 158))]; tree(s, 22, 176, 60, 5, leaf='plum', z=30); tree(s, 392, 176, 60, 5, leaf='plum', z=30); specks(s, 40, [MG, '#ffd8f0'], 60, 200); return s


# ================================================================ 10. Tor Maladin
EB = Mat('#8a8272', dither=.45); FIRE = '#ff9a40'


def elven(seed, y=152):
    s = Scene(seed, amb=.25, tint='#4a8a8a', fog='#4a4a3a'); s.sky(['#0e1a24', '#1c3a3a', '#5a5a3a', '#c87a3a'], y + 4, clouds=('#1a2a2a', '#8a5a34'), cloudy=(0, 100)); return s


@scene('ch10-combat')
def _():
    s = elven(101); s.air = .5; [tree(s, x, 160, 170, 9, leaf=None, z=0) for x in (120, 200, 290)]; s.air = .2; s.up(); s.limb([(60, 96, 3), (140, 108, 2.6), (220, 110, 2.6), (300, 104, 2.6), (360, 92, 3)], 'wood'); [s.limb([(60 + i * 20, 97 + 13 * math.sin(math.pi * i / 15), .8), (60 + i * 20, 84 + 13 * math.sin(math.pi * i / 15), .8)], 'wood') for i in range(16)]; house(s, 158, 92, 34, 28, EB, 'leaf', 1, 1, 0, door_=False, timber=False, c=FIRE); house(s, 262, 90, 34, 28, EB, 'leaf', 1, 2, 0, door_=False, timber=False, c=FIRE)
    s.air = 0; s.floor('grass', earth(8, 101, 4)); s.at = 16; tree(s, 34, 164, 210, 20, z=16); tree(s, 382, 164, 210, 19, z=16, bend=-8); canopy(s, 40, 6, 44, 'leaf'); canopy(s, 116, -4, 34, 'leaf'); canopy(s, 372, 6, 46, 'leaf'); canopy(s, 300, -6, 32, 'leaf'); [flame(s, x, y) for x, y in ((240, 62), (272, 60), (330, 92))]; s.glow(262, 62, 60, FIRE, .8); s.light(262, 66, 30, 110, FIRE, .9, 'flame'); lantern(s, 72, 82, 30, 'green', 80, .8, 24); lantern(s, 346, 92, 40, 'green', 70, .7, 24); grass(s, 0, 412, 162, 90, 9); vines(s, 60, 120, 20, 7, 50); embers(s, 40); return s


@scene('ch10-elite')
def _():
    s = elven(102); s.air = .35; tree(s, 206, 160, 190, 26, z=0); canopy(s, 206, 10, 60, 'leaf'); s.air = 0; s.floor(EB, tiles(28, 24, 102, .14, .26)); s.light(206, 40, 60, 120, '#b8e8a0', .5)
    for x, y in ((28, 0), (98, 26), (314, 26), (384, 0)): column(s, x, y, 154, 12, EB, 7)
    s.up(); s.poly([(80, 20), (332, 20), (332, 30), (80, 30)], EB, 2, bevel=2); vines(s, 84, 330, 30, 16, 44); statue(s, 142, 160, 80, 'jade', ('low', 'ready'), 'sword', wings=False, f=1); statue(s, 270, 160, 80, 'jade', ('low', 'ready'), 'sword'); stairs(s, 206, 160, 70, 4, 5, EB); brazier(s, 60, 166, 30, r=100, p=1); brazier(s, 352, 166, 30, r=100, p=1); [flame(s, x, 20) for x in (120, 136, 300)]; s.light(130, 14, 30, 60, FIRE, .7, 'flame'); embers(s, 60); grass(s, 0, 412, 160, 40, 6); return s


@scene('ch10-boss')
def _():
    s = elven(103); s.at = 0; mk = np.abs(s.X - 206) < 52 + 26 * np.clip((s.Y - 96) / 60, 0, 1) ** 2 + 30 * np.clip((40 - s.Y) / 40, 0, 1) ** 1.5 + (fbm(s.X / 9, s.Y / 30, 3) - .5) * 14; s.area(mk & (s.Y < 160), 'bark', lambda u, v: (np.sin(u / 3.4 + fbm(u / 12, v / 40, 7) * 10) * 1.6 + fbm(u / 5, v / 14, 4) * 4, (fbm(u / 16, v / 40, 5) - .5) * .5)); roots(s, 206, 146, 10, 60, 'bark', True, 8, 14); [s.limb([(206 + d * 40, 30, 14, 6), (206 + d * 100, 6, 9, 6), (206 + d * 170, 14, 5, 6)], 'bark') for d in (-1, 1)]
    arch(s, 206, 156, 40, 74, 'bark', 5, .5, fill=Mat('#1a3a1a', dither=.2)); s.glow(206, 118, 60, '#a8f070', .9); s.light(206, 116, 40, 120, '#a8f070', .9); q = rnd(s); [s.line(206 + (x := q.uniform(-40, 40)), 30 + (y := q.uniform(0, 70)), 206 + x + q.uniform(-4, 4), 42 + y, '#b8ff80', .7) for _ in range(20)]
    [canopy(s, x, y, r, m) for x, y, r, m in ((30, 4, 40, 'leaf'), (92, -4, 34, 'autumn'), (320, -4, 34, 'autumn'), (384, 4, 42, 'leaf'))]; s.floor('moss', earth(8, 103, 4), 156); column(s, 60, 60, 160, 11, EB, 6, cap=False); column(s, 352, 40, 160, 11, EB, 6); rubble(s, 84, 164, 9, 50, 6, EB); brazier(s, 128, 168, 28, r=80, p=.8); brazier(s, 290, 168, 28, 'green', 80, .8); specks(s, 70, ['#c8ff90', '#90e060', FIRE], 20, 190); grass(s, 0, 412, 166, 90, 8); return s


@scene('ch10-event')
def _():
    s = elven(104); s.air = .4; [tree(s, x, 156, 160, 7, z=0) for x in (90, 150, 260, 330)]; s.air = 0; canopy(s, 60, 0, 50, 'leaf'); canopy(s, 150, -10, 40, 'leaf'); canopy(s, 360, 0, 50, 'leaf'); s.light(206, 30, 60, 120, '#d8ffb8', .8); s.ray([(180, -4), (232, -4), (262, 170), (150, 170)], '#c8f0b0', .34); s.floor('grass', earth(8, 104, 3)); statue(s, 206, 146, 76, 'jade', ('cast', 'cast'), wings=True); s.lake(150, '#1a4a44', .3, 2); s.up(60); mk = s.Y > 176 + 10 * np.cos((s.X - 206) / 70) * -1 + (fbm(s.X / 12, s.X * 0, 4) - .5) * 6 - np.clip(np.abs(s.X - 206) - 110, 0, 60) * .3; s.at = 40; s.area(mk, 'grass', earth(7, 104, 3)); grass(s, 0, 412, 186, 140, 10); lantern(s, 80, 86, 60, 'green', 70, .8, 30); lantern(s, 336, 96, 70, 'green', 70, .8, 30); specks(s, 60, ['#d8ffa0', '#90e060'], 40, 190); q = rnd(s); [s.px(q.uniform(0, 412), 186 + q.uniform(-4, 10), q.choice(['#e8a0c8', '#f0e0a0', '#c8a0f0'])) for _ in range(40)]; return s


@scene('ch10-vista')
def _():
    s = elven(105, 170); s.glow(206, 160, 200, '#ff8a3a', .45); s.ridge(160, 40, '#1c2a24', 3); s.air = .25; tree(s, 206, 176, 130, 26, z=0); [canopy(s, 206 + dx, 40 + dy, r, 'leaf') for dx, dy, r in ((-60, 14, 40), (60, 12, 42), (0, -14, 48), (-100, 34, 28), (100, 32, 30))]; s.air = .1
    for x, y in ((150, 112), (262, 106), (178, 76), (238, 68), (120, 134), (292, 134)): house(s, x, y, 22, 20, EB, 'gold', 2, x, 6, door_=False, timber=False, c='#ffd070'); s.poly([(x - 16, y), (x + 16, y), (x + 12, y + 4), (x - 12, y + 4)], 'wood', 8, bevel=1)
    [(flame(s, x, y), s.glow(x, y - 5, 22, FIRE, .8)) for x, y in ((112, 60), (150, 44), (262, 88), (306, 50), (292, 116), (236, 30))]; s.light(206, 120, 60, 150, FIRE, .7); s.light(110, 60, 40, 60, FIRE, .7, 'flame'); s.light(300, 60, 40, 60, FIRE, .7, 'flame'); s.air = 0; mk = s.Y > 172 + (fbm(s.X / 14, s.X * 0, 9) - .5) * 20; s.at = 40; s.area(mk, 'grass', earth(9, 105, 5)); tree(s, 20, 210, 130, 9, leaf='leaf', z=40); tree(s, 396, 210, 140, 9, leaf='leaf', z=40); embers(s, 90); return s
