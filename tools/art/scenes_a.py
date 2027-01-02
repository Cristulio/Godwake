"""Chapters 1 to 5."""
from props import *

SC = {}


def scene(i):
    def w(fn): SC[i] = fn; return fn
    return w


WALL = Mat('#6e6258', dither=.5); FLOOR = Mat('#5e534a', dither=.5); STRAW = '#a8843a #c8a452 #7a5c28'.split()


def straw(s, x0, x1, y, n=60):
    q = rnd(s, int(x0) + 8)
    for i in range(n): x = q.uniform(x0, x1); a = q.uniform(-.5, .5); L = q.uniform(3, 8); yy = y + q.uniform(-3, 4); s.line(x, yy, x + L, yy + a * L * .5, q.choice(STRAW), .85)


def puddle(s, x, y, w, h, c='#3a4a50', hi='#8a9a98'):
    u = ((s.X - x) / w) ** 2 + ((s.Y - y) / h) ** 2 + (fbm(s.X / 9, s.Y / 4, s.seed + 20) - .5) * .9
    for yy, xx in zip(*np.where(u < .55)):
        X, Y = xx - 44, yy - 44; hh = float(hsh(X // 7, Y, 3)); s.px(X, Y, hi if hh > .9 else c, .55 if hh > .9 else .5)


# ================================================================ 1. the Iron Cells
def dungeon(seed, **k):
    s = Scene(seed, amb=.19, tint='#3a7a86', fog='#120d12', **k); s.wall(WALL, blocks(30, 15, seed)); s.floor(FLOOR, tiles(26, 22, seed, .06, .3)); return s


@scene('ch1-combat')
def _():
    s = dungeon(11)
    for x in (24, 206, 392): column(s, x, 6, 153, 11, WALL)
    cell(s, 118, 153, 84, 108, WALL, eyes=None); cell(s, 298, 153, 84, 108, WALL, eyes=[(-22, 40), (14, 26)])
    torch(s, 60, 58, r=120, p=1.15); torch(s, 206, 60, r=84, p=.7); s.light(400, 60, 40, 90, '#5a9aa8', .4); chain(s, 344, 0, 60); s.up(); s.ball(344, 63, 4, 4, 'iron', 3); chain(s, 250, 0, 36)
    straw(s, 88, 150, 156, 70); straw(s, 262, 330, 157, 50); bones(s, 356, 158, 7, 40); barrel(s, 18, 164, 24, 10); puddle(s, 220, 196, 44, 7)
    vines(s, 190, 226, 10, 5, 20); return s


@scene('ch1-elite')
def _():
    s = dungeon(12); arch(s, 206, 153, 96, 112, WALL, 8); chain(s, 190, 40, 96); chain(s, 222, 40, 82)
    for x in (110, 302): column(s, x, 0, 153, 12, WALL)
    torch(s, 62, 60, r=105); torch(s, 356, 66, r=70, p=.6); cage(s, 256, 92, 26, 36, 50, full=True); cage(s, 152, 74, 22, 30, 40)
    table(s, 206, 158, 74, 22); s.up(3); [s.limb([(182 + i * 9, 132, .9, 6), (184 + i * 9, 126 - i % 3, .9, 6)], 'steel') for i in range(5)]; skull(s, 232, 127, 4, z=40)
    rack(s, 32, 152, 48); brazier(s, 344, 164, 26, r=95, p=.9); s.line(196, 153, 176, 170, '#4a1410', .7); puddle(s, 190, 172, 30, 6, '#4a1412', '#8a2a20'); rubble(s, 396, 162, 8, 30); return s


@scene('ch1-boss')
def _():
    s = dungeon(13); arch(s, 206, 153, 120, 134, WALL, 10); s.area(arch_mask(s, 206, 153, 116, 132), WALL, blocks(22, 11, 3)); s.lay += 10
    for x in (96, 316): column(s, x, 0, 153, 14, WALL)
    for x in (54, 358): banner(s, x, 24, 32, 78, 'red', 'fist')
    stairs(s, 206, 160, 92, 4, 5, WALL); throne(s, 206, 142, 92, 54, 'iron', 'fur', 5); skull(s, 206, 56, 7, 'oldbone', 30, eye='#ff8a30'); [skull(s, 206 + d * 30, 100, 5, 'oldbone', 34) for d in (-1, 1)]
    brazier(s, 126, 166, 34, r=120, p=1.1); brazier(s, 286, 166, 34, r=110, p=.85); chain(s, 160, 0, 40); chain(s, 252, 0, 30)
    bones(s, 60, 162, 10, 60); rack(s, 384, 152, 44); crate(s, 16, 164, 26, 20); return s


# ================================================================ 2. Stormhaven
DUSK = ['#1c1c3c', '#3c2c56', '#7a4258', '#c8704a', '#e8a060']; COB = Mat('#5c5a62', dither=.5); PLASTER = Mat('#8a7a64', dither=.4); BRICK = Mat('#7a4a3a', dither=.5)


def street(seed, y1=152):
    s = Scene(seed, amb=.25, tint='#5a6a9a', fog='#4a3a54'); s.sky(DUSK, y1 + 6, stars=.0008, clouds=('#4a3450', '#d88a5a'), cloudy=(24, 96)); return s


@scene('ch2-combat')
def _():
    s = street(21); s.ridge(140, 26, '#3a2c48', 4, 30); s.air = .45
    for x, w, h in ((176, 34, 70), (212, 28, 84), (246, 38, 62)): house(s, x, 150, w, h, 'warm', 'plum', 1, x, door_=False)
    tower(s, 224, 150, 14, 118, 'warm', 'plum', 1); s.air = 0; s.floor(COB, cobble(11, 5)); s.light(212, 120, 60, 90, '#e8905a', .35)
    house(s, 44, 154, 96, 108, PLASTER, 'wine', 3, 1); house(s, 128, 153, 58, 88, BRICK, 'navy', 2, 2); house(s, 300, 153, 60, 94, PLASTER, 'plum', 2, 4); house(s, 374, 154, 84, 116, BRICK, 'wine', 2, 5)
    s.at = 20; s.up(); s.limb([(92, 62, 1.6), (112, 60, 1.4)], 'iron'); lantern(s, 110, 76, 12, r=100, p=1); s.up(); s.limb([(332, 74, 1.4), (320, 72, 1.4)], 'iron'); lantern(s, 320, 88, 12, r=80, p=.7)
    barrel(s, 162, 162, 20, 8); crate(s, 184, 160, 18, 14); crate(s, 398, 166, 26, 22); banner(s, 300, 74, 14, 26, 'navy', 'coin'); puddle(s, 210, 190, 50, 7, '#6a4a5a', '#e8a070'); return s


@scene('ch2-elite')
def _():
    s = street(22); s.orb(300, 92, 12, '#f0b070', '#e88a50', .7, False); s.air = .5; [house(s, x, 142, 34, h, 'warm', 'plum', 1, x, door_=False) for x, h in ((16, 50), (52, 62), (360, 56), (396, 48))]; s.air = .2
    mast(s, 150, 150, 140, 62); mast(s, 246, 150, 118, 52); s.up(); s.poly([(96, 132), (300, 128), (284, 156), (112, 156)], 'darkwood', 0, bevel=3); s.poly([(92, 128), (304, 124), (302, 131), (94, 135)], 'wood', 2, bevel=1.6); s.air = 0
    s.lake(140, '#2a2440', .4, 2.4); s.floor('wood', planks(16, 4, True), 158, dark=.1)
    for x in (24, 110, 330, 402): s.at = 40; s.up(); s.limb([(x, 196, 4.5), (x, 146, 4.2)], 'darkwood'); s.ball(x, 146, 5, 2.4, 'wood', 4)
    s.up(); s.limb([(24, 153, 1.4, 5), (66, 161, 1.4, 5), (110, 153, 1.4, 5)], 'linen'); lantern(s, 330, 138, 0, r=90, p=.9); crate(s, 60, 172, 34, 28); crate(s, 48, 144, 24, 20, z=26); crate(s, 88, 174, 24, 20); barrel(s, 372, 172, 26, 11); barrel(s, 394, 178, 26, 11)
    s.light(24, 130, 50, 100, '#ffb050', .8, 'lamp'); return s


@scene('ch2-boss')
def _():
    s = Scene(23, amb=.21, tint='#5a6a9a', fog='#1a1420'); s.wall('marble', tiles(44, 40, 3, .03, .14), 0); s.floor('marble', tiles(24, 24, 4, .34, .16))
    w = arch(s, 206, 130, 92, 112, 'gold', 5, fill=None); s.paint(w, '#000000'); k = np.clip((s.Y - 20) / 110, 0, 1)[..., None]; s.paint(w, np.array([60, 44, 96.]) * (1 - k) + np.array([232, 140, 80.]) * k); [s.line(206 + d, 18, 206 + d, 129, INK) for d in (-24, 0, 24)]; [s.line(161, y, 251, y, INK) for y in (54, 84, 112)]; s.light(206, 70, 50, 120, '#f0a068', .8); s.ray([(162, 40), (250, 40), (300, 206), (112, 206)], '#e8a070', .26)
    for x in (30, 118, 294, 382): column(s, x, 0, 153, 12, 'marble', 7)
    curtain(s, 136, 178, 12, 146, 'wine', 4, 14, 1); curtain(s, 234, 276, 12, 146, 'wine', 4, 14, -1); swag(s, 136, 276, 12, 16, 3)
    stairs(s, 206, 158, 90, 3, 5, 'marble'); throne(s, 206, 143, 70, 40, 'gold', 'wine', 3); s.up(4); s.at = 40; s.limb([(206, 70, 1.4), (206, 40, 1.6)], 'gold'); s.limb([(180, 46, 1.4), (206, 42, 1.6), (232, 46, 1.4)], 'gold')
    for d in (-26, 26): s.line(206 + d, 47, 206 + d - 7, 60, '#d8a83a'); s.line(206 + d, 47, 206 + d + 7, 60, '#d8a83a'); s.ball(206 + d, 61, 8, 3, 'gold', 2)
    candles(s, 74, 156, 6, 26, r=80, p=.9); candles(s, 338, 156, 6, 26, r=80, p=.9); banner(s, 74, 26, 30, 72, 'navy', 'coin'); banner(s, 338, 26, 30, 72, 'navy', 'coin')
    for x in (150, 262): s.up(); s.at = 40; [s.ball(x + (i % 5 - 2) * 4, 162 - i // 5 * 2, 2.4, 1.2, 'gold', i) for i in range(20)]
    return s


# ================================================================ 3. Glassreach, the asylum
ICE = '#8ac0e8'; ASY = Mat('#7a8a8c', dither=.4); ASYF = Mat('#5a686c', dither=.4)


def asylum(seed):
    s = Scene(seed, amb=.23, tint='#4a7aa8', fog='#141c28'); s.wall(ASY, tiles(16, 12, seed, .03, .16), 60); s.wall(Mat('#8a8e88', dither=.4), marble(60, seed), y1=60); s.up(3); s.poly([(-20, 57), (440, 57), (440, 62), (-20, 62)], 'dark', 2, bevel=1.4); s.floor(ASYF, tiles(18, 18, seed, .26, .2)); return s


@scene('ch3-combat')
def _():
    s = asylum(31)
    for x in (70, 206, 342):
        door(s, x, 153, 40, 80, 'darksteel', 'dark', False); s.up(3); s.poly([(x - 9, 88), (x + 9, 88), (x + 9, 98), (x - 9, 98)], VOIDM, 4, bevel=.1); [s.limb([(x + d, 88, .8, 6), (x + d, 98, .8, 6)], 'iron') for d in (-5, 0, 5)]
    for d in (0, 5): s.px(203 + d, 93, '#d8f0ff'); s.glow(206, 93, 8, ICE, .5)
    for x in (138, 274): window(s, x, 34, 34, 30, True, '#5a8ab8', 'dark', light=0); rays(s, x - 14, 24, 2, 11, 170, -46, '#8ab8e0', .34); s.light(x, 40, 60, 90, ICE, .6)
    lantern(s, 24, 66, 60, r=90, p=.9); s.up(); s.at = 36; s.poly([(286, 150), (350, 146), (352, 152), (288, 156)], 'linen', 0, bevel=1.6); [s.limb([(x, 153, 1), (x, 168, 1)], 'iron') for x in (292, 346)]; [s.ball(x, 169, 2.4, 2.4, 'iron') for x in (292, 346)]; s.poly([(286, 142), (300, 141), (300, 149), (287, 150)], 'white', 3, bevel=2)
    puddle(s, 160, 186, 40, 6, '#5a7a90', '#c8e0f0'); return s


@scene('ch3-elite')
def _():
    s = asylum(32)
    for x, on in ((50, 1), (112, 0), (312, 1), (374, 0)):
        s.at = 14; mk = (np.abs(s.X - x) < 19) & (s.Y > 48) & (s.Y < 140); u = (s.X - x) / 19; b = np.clip(1 - np.abs(u), 0, 1); col = np.stack([20 + 40 * b, 70 + 110 * b, 86 + 104 * b], -1) * (1.0 if on else .45); s.paint(mk, col); q = rnd(s, x)
        if on: s.up(); s.ball(x, 78, 6, 7, 'dead', 0, bias=-.1); s.limb([(x, 86, 6), (x + 1, 108, 5), (x - 2, 126, 2)], 'dead', bias=-.12); s.limb([(x - 5, 90, 2.2), (x - 9, 106, 1.6)], 'dead'); s.glow(x, 92, 46, '#48c8c8', .7); s.light(x, 92, 34, 70, '#48c8c8', .75, 'lamp')
        [s.px(x + q.uniform(-15, 15), q.uniform(54, 136), '#c8fff8', .7) for i in range(12)]; s.up(3)
        for a, c in ((42, 50), (138, 152)): s.poly([(x - 23, a), (x + 23, a), (x + 23, c), (x - 23, c)], 'darksteel', 6, bevel=2, dome=.6)
    s.line(38, 50, 38, 138, '#e0fff8', .6); s.line(300, 50, 300, 138, '#e0fff8', .6); arch(s, 212, 153, 74, 104, 'dark', 6, point=-.5); s.at = 40; s.up(); s.poly([(166, 148), (258, 148), (262, 154), (162, 154)], 'steel', 0, bevel=1.6, tilt=(0, -.5)); s.limb([(212, 154, 4), (212, 168, 5)], 'darksteel'); s.poly([(190, 168), (234, 168), (238, 173), (186, 173)], 'darksteel', 0, bevel=1.4); [s.robe([(150, x, x + 6), (160, x, x + 6)], 'leather', 4, 1) for x in (178, 208, 238)]
    chain(s, 212, 0, 52); s.up(4); s.ball(212, 60, 24, 10, 'steel', 0, cut=lambda X, Y: Y < 61); s.poly([(190, 60), (234, 60), (230, 63), (194, 63)], Mat('#e8f4ff', glow=True), 3); s.ray([(192, 63), (232, 63), (256, 160), (168, 160)], '#c8e4ff', .3); s.light(212, 70, 40, 90, '#d8ecff', .9)
    s.line(170, 154, 158, 178, '#5a1a20', .6); puddle(s, 156, 182, 20, 4, '#4a1a20', '#a84a50'); return s


@scene('ch3-boss')
def _():
    s = asylum(33); R = 50; d = np.hypot(s.X - 206, s.Y - 66); s.paint(d < R, np.stack([20 + 40 * np.clip(s.Y / 116, 0, 1), 46 + 70 * np.clip(s.Y / 116, 0, 1), 88 + 74 * np.clip(s.Y / 116, 0, 1)], -1)); s.orb(222, 48, 12, '#e8f0f4', '#a8c8e8', .5); mk = (d < R) & (s.Y > 86 + 3 * np.sin(s.X / 5)); s.paint(mk, '#142a44'); mk = (d < R) & (s.Y > 96 + 3 * np.sin(s.X / 7 + 2)); s.paint(mk, '#0e1e34')
    wheel(s, 206, 66, R + 3, 'darksteel', 8, 4, hub=.16, rot=.2); wheel(s, 206, 66, 28, 'darksteel', 0, 1.6, hub=0); s.light(206, 60, 60, 130, ICE, .85); s.ray([(166, 40), (246, 40), (292, 208), (120, 208)], '#9ac8f0', .32)
    bookcase(s, 46, 153, 70, 128); bookcase(s, 122, 153, 56, 112, seed=2); bookcase(s, 290, 153, 56, 112, seed=3); bookcase(s, 366, 153, 70, 128, seed=4); table(s, 206, 166, 96, 24, 'darkwood', 40); s.up(3); s.at = 44; skull(s, 176, 136, 4.4, 'bone', 48); s.poly([(196, 137), (216, 137), (214, 133), (198, 133)], 'white', 6, bevel=.8); candles(s, 238, 138, 3, 10, r=80, p=.9, z=48); lantern(s, 84, 40, 40, r=60, p=.5); return s


# ================================================================ 4. Zhal Vasha, under the world
CAV = Mat('#50486a', dither=.6); CF = Mat('#433c56', dither=.6); BIO = '#58e0d0'


def cavern(seed, c1='#0a0818', c2='#241c40'):
    s = Scene(seed, amb=.2, tint='#6a5ac0', fog='#181230'); s.paint(s.Y < 160, np.array([10, 8, 24.]) + np.clip(s.Y / 160, 0, 1)[..., None] * np.array([26, 20, 44.])); return s


def cavewall(s, seed, y=60, amp=70, m=CAV, side=True, x=206, w=150):
    n = fbm(s.X / 26, s.Y / 26, seed, 4); mk = (np.abs(s.X - x) > w - amp * n + (s.Y - 90) ** 2 / 200) | (s.Y < 26 * n + 6); s.area(mk & (s.Y < s.hz + 4), m, rock(24, seed, 11, .8))


@scene('ch4-combat')
def _():
    s = cavern(41); s.air = .55; spikes(s, 90, 330, 0, 90, CAV, True, 12, 0); spikes(s, 90, 330, 156, 54, CAV, False, 9, 0, 3); s.air = .2; cavewall(s, 41); s.air = 0; spikes(s, -10, 420, 2, 56, CAV, True, 13, 14, 5); s.floor(CF, earth(14, 41, 5), k=.6)
    for x, y, h, m, c in ((66, 158, 60, 'violet', BIO), (96, 162, 34, 'teal', BIO), (40, 166, 28, 'violet', BIO), (322, 157, 48, 'plum', '#e078d8'), (352, 163, 72, 'violet', BIO), (384, 168, 34, 'plum', '#e078d8'), (206, 154, 22, 'teal', BIO)): mushroom(s, x, y, h, m, c)
    crystal(s, 250, 158, 26, 'violet', 12, glow='#a878ff'); crystal(s, 258, 159, 18, 'violet', 30); boulder(s, 146, 160, 13, CAV); s.light(206, 40, 60, 120, '#7a68e0', .4); specks(s, 40, [BIO, '#a8fff0', '#c8a8ff']); s.mist(152, 10, '#5a58a8', .4); return s


@scene('ch4-elite')
def _():
    s = cavern(42); s.air = .5; [spire(s, x, 150, h, w, 'obsid', 4, c) for x, h, w, c in ((120, 100, 16, BIO), (160, 126, 20, '#c08aff'), (204, 90, 14, BIO), (250, 118, 18, '#c08aff'), (290, 84, 14, BIO))]; s.air = 0; s.wall(Mat('#4a4464', dither=.5), blocks(24, 14, 42, 1.4), x1=66); s.wall(Mat('#4a4464', dither=.5), blocks(24, 14, 43, 1.4), x0=346); s.floor(CF, tiles(22, 22, 42, .16, .3))
    column(s, 66, 0, 153, 12, 'obsid', 5); column(s, 346, 0, 153, 12, 'obsid', 5); arch(s, 206, 156, 88, 104, 'obsid', 9, .35, fill=None); s.up(4); s.ball(206, 44, 9, 7, 'obsid', 14); s.ball(206, 55, 5, 5, 'obsid', 15); [s.limb([(206 + d * 6, 46, 1.6, 14), (206 + d * (18 + i * 5), 36 + i * 9, 1.4, 14), (206 + d * (24 + i * 6), 52 + i * 11, .6, 14)], 'obsid') for d in (-1, 1) for i in range(4)]; [s.px(204 + d, 56, '#ff4a7a') for d in (0, 3)]
    torch(s, 34, 74, 'violet', 100, 1.0); torch(s, 378, 74, 'violet', 100, 1.0); web(s, 80, 0, 66, 5, 85); web(s, 334, 0, 66, 95, 175); banner(s, 100, 20, 18, 60, 'plum', 'spider', '#c08aff'); banner(s, 312, 20, 18, 60, 'plum', 'spider', '#c08aff'); brazier(s, 134, 164, 26, 'teal', 70, .7); brazier(s, 278, 164, 26, 'teal', 70, .7); return s


@scene('ch4-boss')
def _():
    s = Scene(43, amb=.2, tint='#6a5ac0', fog='#181230'); s.wall(Mat('#464060', dither=.5), blocks(34, 18, 43, 1.6)); s.floor('obsid', tiles(26, 26, 43, .2, .3)); w = arch(s, 206, 153, 150, 150, 'obsid', 10, fill=Mat('#1c1432', dither=.4)); s.glow(206, 84, 110, '#8a4ae0', .5)
    for x in (40, 104, 308, 372): column(s, x, 0, 153, 13, 'obsid', 5)
    s.at = 10; s.up(3); s.ball(206, 48, 30, 24, 'obsid', 0); s.ball(206, 76, 15, 14, 'obsid', 8)
    for d in (-1, 1):
        for i in range(4): s.limb([(206 + d * 16, 58 + i * 4, 4, 6), (206 + d * (42 + i * 6), 28 + i * 18, 3.4, 8), (206 + d * (56 + i * 5), 82 + i * 18, 1.4, 8)], 'obsid')
    [(s.ball(206 + dx, 74 + dy, 1.8, 1.8, Mat('#ff3a6a', glow=True), 24), s.glow(206 + dx, 74 + dy, 8, '#ff3a6a', .6)) for dx, dy in ((-7, 0), (7, 0), (-3, 4), (3, 4), (-4, -5), (4, -5))]
    stairs(s, 206, 162, 80, 4, 5, 'obsid'); throne(s, 206, 144, 60, 38, 'obsid', 'plum', 5, 34, '#c08aff'); brazier(s, 130, 166, 34, 'violet', 120, 1.1); brazier(s, 282, 166, 34, 'violet', 120, 1.1); web(s, 118, 0, 60, 5, 85); web(s, 294, 0, 60, 95, 175); candles(s, 60, 164, 7, 40, 'teal', 60, .5); candles(s, 352, 164, 7, 40, 'teal', 60, .5); return s


# ================================================================ 5. the Godwake
DAWN = ['#2a2438', '#5a4658', '#a87a6c', '#e0b088', '#f4dcb0']; PALE = Mat('#a89886', dither=.45); PF = Mat('#8a7c70', dither=.5)


def dawn(seed, y=156, sun=(206, 128, 26)):
    s = Scene(seed, amb=.30, tint='#7a78a8', fog='#c89a84'); s.sky(DAWN, y, clouds=('#6a5060', '#f0c8a0'), cloudy=(20, 100), cs=(70, 11)); s.glow(sun[0], sun[1], 120, '#ffe0a0', .3); s.orb(*sun, '#fff0c8', '#ffd890', .32, False); return s


@scene('ch5-combat')
def _():
    s = dawn(51, sun=(262, 126, 22)); s.air = .6; s.up(); face(s, 118, 124, 1.0, PALE, 0); s.air = .45; hand(s, 330, 166, 1.4, PALE); s.air = .15; s.floor(PF, earth(10, 51, 4)); s.air = 0; s.light(262, 110, -10, 160, '#ffd8a0', .6); s.light(30, 40, 60, 130, '#ffc890', .55); ribs(s, 206, 160, 180, 118, 7, 'bone'); column(s, 28, 30, 156, 13, PALE, 6); column(s, 386, 84, 158, 13, PALE, 6, cap=False); s.up(); s.at = 30; s.limb([(330, 164, 11), (372, 172, 11)], PALE); rubble(s, 372, 168, 12, 60, 6, PALE); candles(s, 66, 164, 9, 50, r=60, p=.5); s.mist(150, 9, '#f0d8b8', .55); return s


@scene('ch5-elite')
def _():
    s = dawn(52, sun=(206, 116, 30)); s.air = .4; [column(s, x, y, 150, 9, PALE, 6) for x, y in ((120, 44), (156, 60), (256, 60), (292, 44))]; s.air = 0; s.floor(PF, tiles(28, 24, 52, .08, .3)); s.light(206, 100, 20, 150, '#ffe0a8', .8); s.light(20, 30, 60, 120, '#ffc890', .5)
    for x, y in ((34, 0), (84, 0), (328, 40), (378, 0)): column(s, x, y, 154, 14, PALE, 7, cap=y == 0)
    arch(s, 59, 40, 36, 40, PALE, 7, fill=None); stairs(s, 206, 166, 120, 6, 5, PALE, 10); s.ray([(180, 90), (232, 90), (330, 210), (82, 210)], '#ffe8b8', .4); statue(s, 128, 164, 74, PALE, ('low', 'ready'), 'staff'); statue(s, 284, 164, 74, PALE, ('low', 'ready'), 'staff', f=1); rubble(s, 334, 166, 12, 50, 6, PALE); candles(s, 206, 138, 11, 80, r=70, p=.5); return s


@scene('ch5-boss')
def _():
    s = dawn(53, sun=(206, 74, 74)); s.air = .22; face(s, 206, 78, 1.55, PALE, 0, eye='#ffe8a0'); s.air = 0
    for i in range(18): a = math.radians(-170 + i * 20 * .95); s.at = 0; s.up(1); s.limb([(206 + 72 * math.cos(a), 74 + 74 * math.sin(a), 2.6), (206 + (96 + 12 * (i % 2)) * math.cos(a), 74 + (96 + 12 * (i % 2)) * math.sin(a), .5)], 'gold')
    s.floor(PF, tiles(30, 26, 53, .08, .3)); s.light(120, 20, 90, 170, '#ffe4b0', .75); hand(s, 62, 172, 1.5, PALE, 20); hand(s, 350, 172, 1.5, PALE, 20); stairs(s, 206, 164, 110, 4, 5, PALE, 9); altar(s, 206, 146, 54, 16, PALE, 30, '#f0b050', 'sun'); candles(s, 206, 126, 9, 48, r=70, p=.5); column(s, 14, 0, 156, 13, PALE, 6); column(s, 398, 0, 156, 13, PALE, 6); s.mist(156, 8, '#ffe8c8', .5); return s
