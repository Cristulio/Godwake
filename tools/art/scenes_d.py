"""Title, story panels, Wakeford, the Grove, camps, rebirths, endings and the quiet rooms."""
from props import *
from scenes_a import puddle, straw, dungeon, WALL, FLOOR
from scenes_b import embers, FIRE, void, isle, drowned, kelp, war, court, elven
from scenes_c import siege, storm, pit, hellwall, HR, HF, STC, SDR, fires, SG, SF, BL, BF, RED, slain, spikes

SC = {}
STONE = Mat('#5a5a62', dither=.5); GRASS = Mat('#3a4c30', dither=.6); PINE = Mat('#2c4a3c', dither=.5); DUSK = ['#120e24', '#2c1f40', '#6a3a4a', '#d8793a']


def scene(i):
    def w(fn): SC[i] = fn; return fn
    return w


def traveller(s, x, y, h=40, m='red', back=True, lamp=None, staff=False):
    """A hooded soul on the road, seen from behind."""
    s.up(); s.at = 44; k = h / 40; s.robe([(y - 27 * k, x - 6 * k, x + 6 * k), (y - 14 * k, x - 8 * k, x + 8 * k), (y, x - 11 * k, x + 12 * k)], m, 20, 4, 3, .6, hem=2); s.ball(x, y - 32 * k, 6 * k, 7.4 * k, m, 24); s.poly([(x - 7 * k, y - 28 * k), (x + 7 * k, y - 28 * k), (x + 9 * k, y - 20 * k), (x - 9 * k, y - 20 * k)], m, 24, bevel=2)
    if staff: s.limb([(x - 13 * k, y + 1, 1.1, 26), (x - 12 * k, y - 42 * k, 1.1, 26)], 'wood')
    if lamp: s.limb([(x + 8 * k, y - 20 * k, 2.2 * k, 24), (x + 15 * k, y - 18 * k, 1.8 * k, 25)], m); lantern(s, x + 16 * k, y - 10 * k, 5 * k, r=lamp, p=1., z=46)


def campfire(s, x, y, hue='fire', r=130, p=1.15, k=1., big=True):
    s.up(); s.at = 36; [s.ball(x + 15 * k * math.cos(a), y + 3.6 * k * math.sin(a), 3.4 * k, 2.6 * k, 'stone', 4 + 4 * math.sin(a)) for a in [i * math.pi / 5 for i in range(10)]]; s.up(); [s.limb([(x - 11 * k, y + dy, 1.8 * k, 8), (x + 11 * k, y - dy - 3, 1.8 * k, 8)], 'darkwood') for dy in (-1.6, 1.6)]
    pal = 'violet' if hue == 'violet' else 'arc' if hue == 'arc' else None; c = {'fire': FIRE, 'violet': '#b070ff', 'arc': '#8af0ff', 'pale': '#c8d8ff'}.get(hue, FIRE)
    if hue in ('fire',): [flame(s, x + dx * k, y - 2 + dy, b) for dx, dy, b in ((-6, 0, False), (5, 0, False), (-2, -1, True), (2, 0, big))]
    else: brazier(s, x, y + 1, 10 * k, hue, 60, .5)
    s.glow(x, y - 6, 34 * k, c, .8); s.light(x, y - 10, 34, r, c, p, 'flame')


def angel(s, x, y, h, m):
    """A winged figure facing us, hands folded."""
    s.up(); t = y - h
    for d in (-1, 1):
        for i in range(10): a = math.radians(-78 + i * 14); L = h * (.62 - i * .036); s.limb([(x + d * 4, t + h * .24 + i * 1.6, 2.4, -8), (x + d * (5 + L * .5 * math.cos(a)), t + h * .2 + i * 1.6 + L * .5 * math.sin(a), 3.2, -9), (x + d * (5 + L * math.cos(a)), t + h * .2 + i * 1.6 + L * math.sin(a), .8, -10)], m)
    s.robe([(t + h * .2, x - h * .09, x + h * .09), (t + h * .45, x - h * .1, x + h * .1), (y, x - h * .19, x + h * .19)], m, 4, 6, 5, .6); s.ball(x, t + h * .1, h * .06, h * .075, m, 10); s.limb([(x - h * .065, t + h * .1, h * .025, 9), (x, t + h * .02, h * .03, 9), (x + h * .065, t + h * .1, h * .025, 9)], m)
    [s.limb([(x + d * h * .09, t + h * .23, h * .035, 8), (x + d * h * .1, t + h * .38, h * .03, 12), (x + d * h * .012, t + h * .33, h * .02, 17)], m) for d in (-1, 1)]; s.px(x - 2, t + h * .1, INK); s.px(x + 2, t + h * .1, INK)


def seated(s, x, y, k=1., m='leather', f=1, hood=True, skin='skin'):
    """Someone sitting by the fire, f=1 facing right."""
    s.up(); s.at = 34; s.robe([(y - 21 * k, x - 6 * k, x + 6 * k), (y - 10 * k, x - 9 * k, x + 9 * k), (y, x - 11 * k, x + 13 * k * (1 if f > 0 else .8))], m, 6, 5, 3, .5); s.limb([(x + f * 3 * k, y - 16 * k, 3.2 * k, 12), (x + f * 11 * k, y - 10 * k, 2.6 * k, 14)], m); s.ball(x + f * 12.4 * k, y - 10 * k, 2 * k, 2 * k, skin, 15)
    if hood: s.ball(x + f * 1.4 * k, y - 26 * k, 6 * k, 6.8 * k, m, 8); s.ball(x + f * 4 * k, y - 25 * k, 3.4 * k, 4.6 * k, VOIDM if hood == 'dark' else skin, 13)
    else: s.ball(x + f * 1.6 * k, y - 26 * k, 5 * k, 6 * k, skin, 10); s.ball(x, y - 28 * k, 5.4 * k, 5 * k, 'darkwood', 8)


# ================================================================ title
@scene('title')
def _():
    s = Scene(201, amb=.21, tint='#4a5a98', fog='#a8522e'); s.sky(['#0a0a1c', '#1c1838', '#4c2a44', '#a84e30', '#f0a050'], 158, stars=.004, clouds=('#1a1228', '#b8583a'), cloudy=(20, 140), cs=(64, 14)); s.glow(272, 128, 170, '#ffa050', .5)
    s.air = .5; wheel(s, 276, 78, 70, 'bronze', 12, 4, 0, 24, .1, .12); s.air = .28; s.ridge(154, 26, '#4a2430', 7, 60); s.air = .16; s.up(); s.at = 6
    m = Mat('#8a7a74', dither=.6); s.ball(276, 116, 44, 52, m, 0, rz=22); s.limb([(276, 96, 5, 22), (276, 118, 8, 25)], m); s.limb([(248, 98, 4, 17), (262, 94, 5, 20), (272, 98, 4, 21)], m); s.limb([(304, 98, 4, 17), (290, 94, 5, 20), (280, 98, 4, 21)], m); [s.ball(276 + d * 17, 106, 9, 5, m, 18, rz=3) for d in (-1, 1)]; s.line(250, 109, 268, 109, INK, .9); s.line(284, 107, 302, 107, '#ffcf6a'); s.line(287, 106, 299, 106, '#fff4d0'); s.line(287, 108, 299, 108, '#ff8a30'); s.glow(293, 107, 26, '#ffa030', .75); s.ball(276, 136, 15, 4, m, 20, rz=3)
    q = rnd(s, 3); cx, cy = 262, 66
    for i in range(46): cx += q.uniform(-1.5, 1.3); cy += 1.1; s.px(cx, cy, INK, .8); s.px(cx + 1, cy, INK, .5)
    [s.limb([(226 + i * 7 - 6, 152, 6, 8), (222 + i * 5, 140 - i * 5, 5, 10), (228 + i * 4, 130 - i * 4, 3, 12)], m) for i in range(0)]
    s.air = .1; spikes(s, 176, 250, 158, 34, Mat('#4a3236'), False, 7, 3); spikes(s, 306, 420, 158, 46, Mat('#4a3236'), False, 9, 3, 4); hand(s, 352, 158, .8, m, 10); s.air = 0
    s.floor(Mat('#5a4038', dither=.6), earth(9, 201, 5), 150, k=.6); rd = np.abs(s.X - 206 - (s.Y - 150) * -.9 - 26 * np.sin((s.Y - 150) / 15)) < 3 + (s.Y - 150) * .34; s.at = 0; s.lay += 2; s.area(rd & (s.Y > 152), Mat('#a07858', dither=.6), earth(7, 9, 2)); s.at = 30
    [s.up(2) and block(s, x, y, w, h, STONE, 30) for x, y, w, h in ((52, 170, 12, 22), (86, 160, 8, 14), (330, 176, 13, 20))]; tree(s, 28, 184, 120, 9, 'dark', None, 14, 34, 3, True); tree(s, 398, 190, 150, 11, 'dark', None, -20, 40, 5, True)
    grass(s, 0, 180, 178, 60, 8, ('#4a3424', '#6a4a2c', '#2c2018')); grass(s, 250, 412, 186, 60, 9, ('#4a3424', '#6a4a2c', '#2c2018')); traveller(s, 150, 194, 46, 'red', lamp=90, staff=True); s.light(276, 100, 60, 150, '#ff9a50', .55); return embers(s, 40)


# ================================================================ intro
@scene('intro-0')
def _():
    s = dungeon(210); s.light(206, -10, 60, 130, '#7aa8c0', .7); s.ray([(180, -20), (214, -20), (260, 170), (170, 170)], '#a0c8e0', .34); window(s, 197, 14, 30, 18, True, '#9ac0d8', 'iron', True, 0); bars(s, 180, 214, 3, 26, 7); cell(s, 60, 153, 84, 108, WALL, eyes=[(-10, 30)]); cell(s, 352, 153, 84, 108, WALL, eyes=None)
    straw(s, 150, 270, 166, 120); [chain(s, x, 40, y) for x, y in ((178, 128), (238, 128))]; s.up(); s.at = 30; s.robe([(136, 198, 214), (150, 194, 220), (166, 184, 236)], 'linen', 10, 5, 4, .6, hem=3); s.limb([(200, 140, 3.4, 14), (184, 134, 2.6, 14), (178, 126, 2, 14)], 'paleskin'); s.limb([(212, 140, 3.4, 14), (230, 134, 2.6, 14), (238, 126, 2, 14)], 'paleskin'); s.ball(204, 128, 6.4, 7.6, 'paleskin', 16); s.ball(203, 124, 7.4, 6, 'dark', 17); s.poly([(196, 126), (200, 126), (199, 142), (195, 138)], 'dark', 17, bevel=1); [s.ball(x, 126, 3, 2.4, 'iron', 18) for x in (178, 238)]; bones(s, 110, 164, 6, 30); puddle(s, 268, 184, 40, 6); return s


@scene('intro-1')
def _():
    s = Scene(211, amb=.2, tint='#4a78a0', fog='#4a6a80'); s.sky(['#0a1424', '#1a3048', '#4a6a80'], 160, stars=.003); s.orb(300, 40, 15, '#e0e8f0', '#8ab0d0', .5, True); q = rnd(s)
    for a, n in ((.62, 12), (.36, 9), (.12, 6)):
        s.air = a; s.at = 20 - a * 30
        for i in range(n): x = q.uniform(-10, 422); abs(x - 206) > (30 + (1 - a) * 60) and tree(s, x, 156 + (1 - a) * 12, 170, 4 + (1 - a) * 6, 'bark', None, q.uniform(-10, 10), 10, i, True)
    s.air = 0; s.floor(Mat('#3a4438', dither=.6), earth(9, 211, 5), 150, k=.6); rd = np.abs(s.X - 206 - 20 * np.sin((s.Y - 150) / 18)) < 6 + (s.Y - 150) * .8; s.at = 0; s.lay += 2; s.area(rd & (s.Y > 152), Mat('#7a6a5a', dither=.6), earth(7, 9, 2)); s.light(206, 60, 20, 170, '#8ab0d8', .7); s.mist(158, 22, '#9ab8d0', .4)
    s.up(); s.at = 40; s.ball(176, 184, 22, 7, 'navy', 0, rz=6); s.ball(152, 185, 6, 5, 'paleskin', 2); s.ball(149, 183, 6, 4.6, 'dark', 3); s.limb([(168, 187, 3, 6), (150, 193, 2.2, 6), (142, 192, 2, 6)], 'paleskin'); s.limb([(196, 186, 5, 4), (222, 189, 4, 4), (236, 187, 3, 4)], 'dark'); s.poly([(181, 182), (184, 182), (190, 152), (187, 151)], 'steel', 16, bevel=1); s.poly([(180, 152), (197, 155), (196, 158), (180, 155)], 'gold', 17, bevel=1); s.limb([(189, 152, 1.6, 18), (191, 143, 1.6, 18)], 'leather'); puddle(s, 178, 192, 28, 5, '#4a1014', '#a83a34'); s.up(); s.robe([(141, 249, 255), (164, 243, 262)], 'linen', 4, 3, 3, .5); s.ball(252, 137, 3.4, 4.2, 'paleskin', 6); s.ball(252, 135, 4.4, 4, 'rust', 5); s.limb([(250, 146, 1.6, 8), (240, 141, 1.3, 8)], 'linen'); grass(s, 0, 150, 176, 60, 9); grass(s, 270, 412, 178, 60, 9); return s


@scene('intro-2')
def _():
    s = Scene(212, amb=.12, tint='#3a4a78', fog='#0a0a14'); s.wall(WALL, blocks(34, 17, 212)); s.light(206, 90, -30, 120, '#7a5ab8', .8); s.light(100, 60, 40, 80, '#5a80b0', .4); s.up(); s.at = 20; s.robe([(84, 168, 244), (120, 128, 284), (224, 96, 316)], 'obsid', 0, 10, 6, .5); s.poly([(168, 92), (150, 44), (182, 66), (206, 74), (230, 66), (262, 44), (244, 92), (206, 110)], 'plum', 8, bevel=5); s.ball(206, 56, 23, 30, 'pale', 14, rz=16); s.ball(206, 34, 24, 15, 'pale', 12); s.limb([(206, 50, 2.4, 30), (206, 66, 4, 32)], 'pale'); s.line(196, 77, 216, 77, INK, .9)
    for d in (-1, 1): s.limb([(206 + d * 5, 46, 1.6, 29), (206 + d * 17, 43, 1.8, 25)], 'pale'); s.up(); e = ((s.X - 206 - d * 10) / 7) ** 2 + ((s.Y - 53) / 4) ** 2; s.paint(e < 1.4, '#10101a'); s.paint(e < 1, '#e8f4f8'); s.paint(np.hypot(s.X - 206 - d * 10, s.Y - 53) < 3.2, '#4ab0e0'); s.paint(np.hypot(s.X - 206 - d * 10, s.Y - 53) < 1.3, '#05050a'); s.up(-60); s.glow(206 + d * 10, 53, 12, '#8ad8ff', .9); s.limb([(206 + d * 22, 50, 2, 10), (206 + d * 28, 40, 1, 10)], 'pale')
    s.light(206, 60, 90, 100, '#9ac0e8', .9); return s


@scene('intro-3')
def _():
    s = dungeon(213); s.light(206, 60, 30, 110, '#ff8a4a', .4); arch(s, 206, 160, 150, 146, WALL, 10, fill=Mat('#141018', dither=.2)); torch(s, 60, 66, r=110); torch(s, 352, 66, r=90, p=.7); s.light(206, 96, 30, 80, '#8ab0e0', .9); s.up(); s.at = 20; s.robe([(104, 194, 218), (124, 190, 222), (164, 178, 234)], 'linen', 2, 5, 4, .6, hem=3); s.ball(206, 92, 8.6, 10.4, 'paleskin', 8); s.ball(206, 85, 10.4, 8, 'rust', 6); [s.limb([(206 + d * 9, 88, 3.4, 7), (206 + d * 11, 104, 3, 7), (206 + d * 9, 118, 1.4, 7)], 'rust') for d in (-1, 1)]; [s.px(206 + d * 3.4, 92, INK) for d in (-1, 1)]; s.ball(206, 98, 1.8, 2.4, VOIDM, 16)
    [s.limb([(206 + d * 11, 110, 3.2, 10), (206 + d * 22, 100, 2.6, 16), (206 + d * 24, 88, 2.4, 20)], 'paleskin') for d in (-1, 1)]; bars(s, 133, 280, 14, 160, 12, 'iron', (.22, .78), 2); [s.ball(206 + d * 24, 88, 3.4, 2.8, 'paleskin', 36) for d in (-1, 1)]; straw(s, 140, 270, 168, 80); return s


@scene('intro-4')
def _():
    s = dungeon(214); arch(s, 206, 154, 78, 118, WALL, 9, fill=Mat('#2a1a14', dither=.2)); s.glow(206, 110, 60, '#ff9a40', .5); s.light(206, 80, 10, 90, '#ff9a40', 1.1, 'flame'); s.ray([(172, 154), (240, 154), (320, 230), (92, 230)], '#ffb060', .3); s.up(); s.at = 36
    for i in range(6): x = 250 + i * 7; s.limb([(x, 34 - i * 2.4, 1.6, 6), (x, 160 + i * 4, 1.6, 6)], 'iron')
    for f in (.2, .5, .8): s.limb([(250, 34 + 126 * f, 1.8, 7), (285, 22 + 158 * f, 1.8, 7)], 'iron')
    s.ball(256, 104, 4, 5, 'iron', 9); chain(s, 256, 106, 130); s.limb([(244, 34, 2.4, 6), (244, 160, 2.4, 6)], 'iron'); cell(s, 56, 153, 84, 108, WALL, eyes=None); cell(s, 366, 153, 74, 108, WALL, eyes=None); straw(s, 60, 150, 172, 80); traveller(s, 176, 200, 48, 'linen'); return s


@scene('intro-5')
def _():
    s = dungeon(215); [arch(s, x, 153, 60, 104, WALL, 8, fill=Mat('#141420', dither=.2)) for x in (50, 206, 362)]; s.at = 12
    for x, c in ((30, '#7af0c0'), (72, '#b88aff'), (342, '#7ac8ff'), (382, '#7af0c0')): s.up(2); mk = (np.abs(s.X - x) < 11) & (s.Y > 92) & (s.Y < 146); s.paint(mk, np.array([20, 36, 44.]) + np.clip((s.Y - 92) / 54, 0, 1)[..., None] * np.array([40, 60, 50.])); s.glow(x, 120, 26, c, .7); s.up(); s.ball(x, 114, 4, 5, 'dark', 2); s.limb([(x, 120, 4, 2), (x, 134, 3, 2)], 'dark'); block(s, x, 152, 28, 8, 'bronze', 26); block(s, x, 94, 28, 6, 'bronze', 26); s.light(x, 120, 24, 46, c, .5)
    table(s, 206, 166, 96, 24, 'darkwood', 40); s.up(3); s.at = 52; s.ball(192, 138, 16, 4.6, 'linen', 2, rz=3); s.ball(214, 138, 4.4, 4, 'pale', 3); [s.ball(168 + i * 7, 139, 1.8, 3, m, 3) for i, m in enumerate(('green', 'red', 'violet'))]; candles(s, 246, 142, 3, 10, r=70, p=.8, z=54); lantern(s, 206, 74, 60, 'arc', 80, .8); bookcase(s, 128, 153, 40, 86, z=10); bookcase(s, 284, 153, 40, 86, z=10, seed=4); s.up(); s.at = 60; s.robe([(120, 258, 280), (146, 250, 290), (206, 238, 304)], 'plum', 6, 6, 4, .5); s.ball(270, 110, 7, 8.4, 'pale', 14); s.poly([(256, 122), (250, 100), (262, 112), (270, 116), (280, 112), (290, 100), (284, 122)], 'plum', 12, bevel=2); [s.px(267 + a, 109, '#c8f0ff') for a in (-1, 3)]; s.glow(268, 109, 9, '#8ad8ff', .8); return s


@scene('intro-6')
def _():
    s = Scene(216, amb=.05, tint='#2a3a68', fog='#05050c'); s.paint(s.Y < 260, '#050409'); s.up(); s.at = 0
    for d in (-1, 1):
        x = 206 + d * 74; u, v = (s.X - x) / 46, (s.Y - 104) / 17; lid = u * u + v * v < 1; g = np.clip(1 - u * u - v * v, 0, 1)[..., None]; s.paint(lid, np.array([34, 44, 64.]) + g * np.array([150, 170, 185.])); r = np.hypot(s.X - x, s.Y - 104); a = np.arctan2(s.Y - 104, s.X - x); st = (.75 + .25 * np.sin(a * 23 + r * .4))[..., None]
        s.paint(lid & (r < 16), np.array([70, 170, 215.]) * st); s.paint(lid & (np.abs(r - 15.5) < 1.2), '#1a3a58'); s.paint(lid & (r < 6), '#04040a'); s.paint(np.hypot(s.X - x + 5, s.Y - 98) < 2.6, '#f4fcff'); s.glow(x, 104, 60, '#6ac0ff', .35)
        s.at = 20; s.limb([(x - 50, 104 + d * 2, 3, 6), (x - 26, 88, 5, 8), (x + 4, 83, 6, 8), (x + 30, 89, 5, 8), (x + 50, 104 - d * 2, 3, 6)], 'pale'); s.limb([(x - 48, 106, 2.4, 6), (x - 20, 121, 3.4, 8), (x + 16, 122, 3.4, 8), (x + 48, 106, 2.4, 6)], 'pale')
    s.light(206, 104, 60, 150, '#7ab0e0', .55); return s


@scene('intro-7')
def _():
    s = Scene(217, amb=.14, tint='#4a3a78', fog='#0a0a14'); s.wall(WALL, blocks(34, 17, 217)); s.light(206, 40, -10, 100, '#5a7ab0', .5); s.floor(FLOOR, tiles(26, 22, 217, .06, .3)); s.up(); s.air = .1; wheel(s, 206, 78, 72, 'bronze', 10, 5, 0, 26, .15, .1); s.air = 0; threads(s, 206, 6, 206, 120, 16, '#e8c060', (150, 34), .7); s.light(206, 80, 60, 110, '#ffb050', .8); s.up(); s.at = 40; k = 1.2
    s.robe([(112, 194, 218), (136, 190, 222), (182, 176, 238)], 'linen', 6, 6, 4, .6, hem=3); s.ball(206, 100, 8.4, 10, 'paleskin', 10); s.ball(206, 94, 10, 7, 'dark', 9); [s.limb([(206 + d * 11, 116, 3.6, 10), (206 + d * 30, 110, 3, 12), (206 + d * 46, 94, 2.4, 12)], 'paleskin') for d in (-1, 1)]; s.ball(206, 124, 4, 5, Mat('#ff8a3a', glow=True), 14); s.glow(206, 124, 26, '#ff9a40', .9); [s.px(206 + d * 3, 100, INK) for d in (-1, 1)]; candles(s, 206, 186, 13, 120, r=90, p=.8, z=50); return s


# ================================================================ Wakeford
@scene('hub')
def _():
    s = Scene(220, amb=.23, tint='#5a68a8', fog='#b8623e'); s.sky(['#141230', '#33244c', '#8a4650', '#f0924a'], 134, stars=.003, clouds=('#2a1c3a', '#d8704a'), cloudy=(10, 110), cs=(58, 12)); s.orb(330, 26, 9, '#f0e8d8', '#d8c0d8', .3); s.air = .55; s.ridge(134, 46, '#6a3c50', 9, 70); s.air = .35; q = rnd(s)
    [tree(s, x, 136, q.uniform(34, 54), 2, 'bark', PINE, 0, 0, i) for i, x in enumerate(range(286, 420, 13))]; s.air = 0; s.floor(Mat('#6a5a4a', dither=.6), cobble(10, 220), 134, k=.55)
    s.at = 4; n = fbm(s.X / 22, s.Y / 30, 220, 4); s.area((s.X < 104 - (134 - s.Y) * .34 + 20 * (n - .5)) & (s.Y < 150) & (s.Y > 44 + 26 * n - s.X * -.32), 'cave', rock(18, 220, 9)); arch(s, 48, 150, 46, 60, STONE, 7, fill=Mat('#120a10', dither=.2)); s.glow(48, 128, 26, '#ff6a2a', .55); s.at = 8; bars(s, 28, 69, 90, 122, 6, 'iron', (.5,), 1.2); torch(s, 14, 102, r=62, p=.9); torch(s, 84, 102, r=62, p=.9); skull(s, 48, 84, 6, 'oldbone', 26, '#ff8a30')
    house(s, 142, 144, 58, 62, 'warm', 'wine', 4, 1, 6); s.up(2); s.limb([(172, 104, 1.2, 14), (184, 104, 1.2, 14)], 'iron'); block(s, 181, 116, 13, 10, 'wood', 22); sigil(s, 181, 111, 'sun', '#e8b050')
    column(s, 218, 60, 144, 17, STONE, cap=False, z=6); s.up(2); s.poly([(196, 62), (218, 28), (240, 62)], 'navy', 10, bevel=3, dome=.8); window(s, 218, 80, 11, 16, True); window(s, 218, 110, 9, 12, True, light=.2); s.up(2); s.poly([(211, 144), (211, 128), (218, 122), (225, 128), (225, 144)], 'darkwood', 26, bevel=1.4); s.limb([(218, 28, 1), (218, 14, .8)], 'gold'); s.ball(218, 14, 2.6, 2.6, Mat('#ffcf6a', glow=True), 4); s.glow(218, 14, 16, '#ffcf6a', .8)
    s.at = 10; stairs(s, 284, 146, 44, 3, 4, STONE); [column(s, 284 + d * 17, 92, 134, 4.4, 'marble', 4) for d in (-1, 1)]; s.up(2); s.poly([(258, 92), (284, 72), (310, 92)], 'marble', 14, bevel=2); s.poly([(259, 92), (309, 92), (309, 97), (259, 97)], 'marble', 14, bevel=1); s.up(2); s.at = 16; s.ball(284, 112, 5, 6, Mat('#ffd76a', glow=True), 4); s.glow(284, 112, 24, '#ffcf6a', .9); s.light(284, 112, 24, 50, '#ffcf6a', .7); block(s, 284, 134, 14, 14, 'marble', 20)
    s.at = 14; [tree(s, x, 150, h, 7, 'bark', 'leaf', b, 16, i + 9) for i, (x, h, b) in enumerate(((346, 104, 6), (398, 112, -8)))]; s.glow(372, 124, 40, '#7af0a0', .7); s.light(372, 124, 16, 74, '#7af0a0', 1.); s.up(); s.at = 10; [s.limb([(372 + 17 * math.cos(a), 148 + 17 * math.sin(a) * 1.5, 2.4, 8), (372 + 17 * math.cos(a + .35), 148 + 17 * math.sin(a + .35) * 1.5, 2.4, 8)], 'bark') for a in [math.radians(-180 + i * 20) for i in range(9)]]; specks(s, 0, ['#fff'], 0, 1)
    [s.px(q.uniform(350, 394), q.uniform(94, 146), '#c8ffd8') for i in range(22)]; brazier(s, 206, 174, 18, r=130, p=1.1); lantern(s, 116, 158, 14, r=50, p=.6); barrel(s, 168, 152, 14, 6); crate(s, 104, 156, 16, 12); s.up(); s.at = 44; [s.limb([(x, 196, 2, 30), (x, 178, 2, 30)], 'wood') for x in (6, 40, 372, 406)]; [s.limb([(a, yy, 1.4, 31), (b, yy + 1, 1.4, 31)], 'wood') for a, b in ((-6, 44), (368, 418)) for yy in (183, 190)]; grass(s, 0, 60, 199, 30, 8); grass(s, 350, 412, 199, 30, 8); return embers(s, 16)


def grove(seed, stops, moon, glowc, clouds=None, canopy_='leaf', stars=.006):
    s = Scene(seed, amb=.22, tint='#4a88a8', fog=stops[-1]); s.sky(stops, 160, stars=stars, clouds=clouds, cloudy=(10, 100), cs=(50, 14)); moon and s.orb(206, 46, 24, moon, moon, .6); q = rnd(s); s.air = .5; [tree(s, x, 150, 130, 4, 'bark', canopy_, q.uniform(-6, 6), 0, i) for i, x in enumerate((70, 112, 300, 344))]; s.air = 0; s.floor(GRASS, earth(8, seed, 6), 148, k=.6)
    [(s.up(2), block(s, x, y, w, h, STONE, 20), s.px(x, y - h * .5, glowc), s.px(x, y - h * .5 + 2, glowc), s.px(x + 1, y - h * .5 + 1, glowc)) for x, y, w, h in ((118, 158, 15, 44), (152, 153, 12, 36), (260, 153, 12, 38), (296, 158, 15, 46))]; s.at = 14; [tree(s, x, 164, 170, 13, 'bark', canopy_, b, 22, i + 5) for i, (x, b) in enumerate(((22, 18), (392, -18)))]
    s.at = 20; u, v = (s.X - 206) / 92, (s.Y - 178) / 15; d = u * u + v * v; g = np.clip(1.1 - d, 0, 1)[..., None]; gc = np.array([int(glowc[i:i + 2], 16) for i in (1, 3, 5)], float); s.paint(d < 1, np.array([14, 34, 46.]) + g * gc * .55); [s.line(206 + math.cos(a) * r, 178 + math.sin(a) * r * .16, 206 + math.cos(a + .5) * r, 178 + math.sin(a + .5) * r * .16, '#e8fff8', .6) for a, r in ((.2, 60), (2.2, 40), (3.6, 66), (5.0, 30), (1.4, 74))]; s.glow(206, 172, 100, glowc, .45); s.light(206, 172, 26, 130, glowc, .95); s.up(); [s.ball(206 + 96 * math.cos(a), 178 + 16 * math.sin(a), 6 + 2 * math.sin(i * 7), 4.6, STONE, 6 + 6 * math.sin(a)) for i, a in enumerate([j * math.pi / 13 for j in range(26)])]
    grass(s, 0, 104, 180, 50, 9); grass(s, 306, 412, 180, 50, 9); [mushroom(s, x, y, h, 'violet', glowc) for x, y, h in ((60, 176, 12), (72, 180, 8), (346, 178, 11))]; [s.px(q.uniform(110, 302), q.uniform(90, 176), glowc) for _ in range(36)]; return s


@scene('grove')
def _(): return grove(221, ['#0a1024', '#16284a', '#2c5a68', '#5a9a7c'], '#e8f0e0', '#8affc0')


REB = dict(moonrise=(230, ['#080c1c', '#141f3c', '#2a4a60', '#4a7a74'], '#f0ecd8', '#9affd0', None, 'leaf', .008), dawn=(231, ['#2a2450', '#8a4a68', '#f0905a', '#ffd890'], None, '#ffe0a0', ('#5a3458', '#ffb070'), 'autumn', 0), frost=(232, ['#0c1830', '#28486c', '#7aa8c8', '#c8e0f0'], '#f4fbff', '#c8f0ff', None, PINE, .008), blood=(233, ['#100408', '#3a0c14', '#7a1c1c', '#c84a2a'], '#ff6a4a', '#ff8a7a', ('#1a060c', '#8a2420'), 'autumn', 0), tempest=(234, ['#060a10', '#122028', '#24424a', '#3a645e'], None, '#7af0f0', ('#0c1820', '#4a7a80'), PINE, 0))


def _reb(name, i):
    def fn():
        s = grove(*REB[name])
        if name == 'dawn': s.orb(206, 118, 26, '#fff0c0', '#ffc070', .9, False)
        if name == 'frost': specks(s, 160, ['#f4fbff', '#c8e8ff'], 0, 206)
        if name == 'blood': embers(s, 60)
        if name == 'tempest': bolt(s, 150, 0, 120, '#c8f8ff'); s.light(150, 60, 50, 130, '#a0f0ff', .7, 'storm'); q = rnd(s, 8); [s.line(x, y, x - 3, y + 9, '#8ac0c8', .45) for x, y in [(q.uniform(0, 412), q.uniform(0, 200)) for _ in range(120)]]
        s.up(); s.at = 40; s.robe([(150, 199, 213), (164, 196, 217), (180, 188, 226)], 'linen', 8, 5, 4, .6, hem=2); s.ball(206, 142, 5.6, 7, 'paleskin', 12); s.ball(206, 138, 6.6, 5, 'dark', 11); s.limb([(198, 154, 2.6, 12), (190, 164, 2, 14), (194, 172, 1.6, 14)], 'paleskin'); s.limb([(214, 154, 2.6, 12), (222, 164, 2, 14), (218, 172, 1.6, 14)], 'paleskin'); s.glow(206, 150, 40, REB[name][3], .5); return s
    SC[f'rebirth-{i}'] = fn


[_reb(n, i) for i, n in enumerate(REB)]


# ================================================================ camps, one between each pair of chapters
@scene('camp-1')
def _():
    s = Scene(241, amb=.22, tint='#5a68a8', fog='#a85a40'); s.sky(DUSK, 156, stars=.003, clouds=('#221a38', '#c8684a'), cloudy=(20, 120), cs=(60, 13)); s.air = .5; s.ridge(156, 44, '#5a3448', 5, 60); s.air = .2; [tree(s, x, 156, h, 4, 'bark', PINE, 0, 0, x) for x, h in ((40, 80), (62, 66), (84, 52), (330, 58), (352, 74), (376, 90), (400, 70))]; s.air = 0; s.floor(GRASS, earth(9, 241, 6), 152, k=.6); rd = np.abs(s.X - 290 + (s.Y - 152) * 1.3 - 24 * np.sin((s.Y - 152) / 16)) < 3 + (s.Y - 152) * .5; s.lay += 2; s.at = 0; s.area(rd & (s.Y > 153), Mat('#8a6a50', dither=.6), earth(7, 9, 2)); tent(s, 118, 166, 64, 42, 'linen'); block(s, 330, 172, 8, 26, STONE, 30); campfire(s, 206, 176); grass(s, 0, 100, 182, 40, 8); grass(s, 330, 412, 190, 40, 8); return embers(s, 24)


@scene('camp-2')
def _():
    s = Scene(242, amb=.22, tint='#4a68a8', fog='#5a4a68'); s.sky(['#0a0e22', '#1c2444', '#4a3c5c', '#a8705a'], 150, stars=.007); s.orb(96, 34, 12, '#f0ecd8', '#a8b8d8', .4); s.air = .5; [tower(s, x, 146, w, h, 'gold', r, 3, '#ffd070', z=0) for x, w, h, r in ((236, 14, 54, 'wine'), (262, 18, 84, 'wine'), (290, 13, 60, None), (318, 20, 72, 'wine'), (350, 14, 48, None))]; s.air = .4; [house(s, x, 146, 20, 18, 'warm', 'dark', 3, x, 0, door_=False, timber=False) for x in range(226, 380, 22)]; s.air = 0; s.lake(146, '#1c2c4c', .5, 2); s.up(); s.at = 20; mast(s, 340, 176, 84, 36); s.up(); s.limb([(306, 172, 3, 4), (322, 180, 7, 6), (352, 180, 7, 6), (374, 170, 3, 4)], 'darkwood'); s.at = 30; s.area((s.X < 292) & (s.Y > 172 + 0 * s.X), 'wood', planks(12, 242, 60)); [s.limb([(x, 206, 4, 8), (x, 160, 4, 8)], 'darkwood') for x in (12, 100, 188, 284)]; s.up(); s.ball(206, 176, 17, 6, 'linen', 10, rz=5); s.ball(206, 172, 12, 4, 'linen', 14, rz=4); lantern(s, 206, 158, 2, r=130, p=1.2, z=44); barrel(s, 60, 184, 24, 10); crate(s, 92, 184, 24, 18); return s


@scene('camp-3')
def _():
    s = Scene(243, amb=.18, tint='#5a4a98', fog='#120e1e'); s.wall('cave', rock(24, 243, 10)); s.at = 0; s.area(((s.X - 220) / 130) ** 2 + ((s.Y - 96) / 74) ** 2 < 1 + .3 * fbm(s.X / 16, s.Y / 16, 3), Mat('#1a1626', dither=.4), rock(30, 4, 6)); spikes(s, 20, 392, -4, 50, 'cave', True, 14, 10); s.floor('cave', rock(12, 243, 6), k=.5); [crate(s, x, y, w, h) for x, y, w, h in ((66, 166, 34, 26), (96, 170, 26, 20), (74, 141, 26, 18), (344, 168, 34, 28), (374, 172, 24, 18))]; barrel(s, 126, 168, 24, 10); barrel(s, 312, 168, 22, 9); [mushroom(s, x, y, h) for x, y, h in ((24, 172, 30), (38, 176, 20), (396, 168, 34))]; s.up(); s.at = 36; brazier(s, 206, 182, 16, 'arc', 130, 1.1); s.at = 12; web(s, 412, 0, 60, 90, 180); return s


@scene('camp-4')
def _():
    s = Scene(244, amb=.18, tint='#5a4a98', fog='#1a1426'); s.wall('cave', rock(26, 244, 11)); s.floor('cave', rock(12, 244, 6), k=.5); n = 9 * np.sin(s.Y / 11) + 5 * fbm(s.X / 9, s.Y / 9, 3); w = 8 + np.abs(s.Y - 90) * .22; mk = np.abs(s.X - 300 + n) < w * (s.Y < 210); s.paint(mk, np.stack([np.interp(np.abs(s.X - 300 + n) / w, [0, 1], q) for q in ((255, 190), (236, 110), (176, 40))], -1)); s.glow(300, 110, 110, '#ffd070', .8); s.light(300, 110, 30, 180, '#ffcf70', 1.1); s.ray([(290, 200), (312, 200), (350, -20), (250, -20)], '#ffe0a0', .3); specks(s, 40, ['#ffe8b0'], 0, 170); block(s, 60, 172, 40, 20, 'cave', 26); campfire(s, 150, 178, 'arc', 80, .7); spikes(s, 0, 220, -4, 40, 'cave', True, 9, 10); return s


@scene('camp-5')
def _():
    s = void(245); wheel(s, 206, 66, 86, 'bronze', 12, 6, 0, 30, .1, .12); isle(s, 206, 164, 270, 40, seed=2); s.light(206, 60, 30, 160, '#ffc070', .5); campfire(s, 206, 176, r=120); seated(s, 262, 180, 1.1, 'linen', -1); s.up(); s.ball(246, 168, 2.6, 2.4, 'bronze', 30); return s


@scene('camp-6')
def _():
    s = drowned(246, False); s.floor(STONE, tiles(26, 22, 246, .1, .3)); s.up(); stairs(s, 292, 206, 60, 8, 6, STONE); s.at = 22; block(s, 96, 176, 150, 14, STONE, 26); s.up(); s.limb([(150, 160, 1.4, 34), (186, 132, 1.4, 34), (262, 118, 1.4, 34)], 'wood'); s.line(262, 118, 262, 200, '#c8b890', .8); lantern(s, 100, 150, 4, r=130, p=1.2, z=44); s.up(); s.ball(130, 160, 9, 4, 'linen', 34, rz=4); seated(s, 60, 164, 1.1, 'navy', 1); specks(s, 60, ['#a8fff0', '#5ac8b8'], 60, 206); return s


@scene('camp-7')
def _():
    s = war(247); s.floor(Mat('#5a4a44', dither=.6), earth(9, 247, 5), 150, k=.6); s.lake(190, '#101820', .5, 2); s.at = 26; block(s, 206, 184, 230, 12, STONE, 30); campfire(s, 206, 178, r=120); seated(s, 146, 178, 1.15, 'wine', 1); stakes(s, 356, 168, 5, 60, 32); return embers(s, 70)


@scene('camp-8')
def _():
    s = court(248); q = rnd(s, 2)
    for x, h, a in ((60, 96, -8), (112, 70, 6), (300, 78, -5), (352, 108, 9)): s.up(2); s.at = 18; r = math.radians(a); top = (x + h * math.sin(r), 158 - h); s.poly([(x - 14, 160), (top[0] - 9, top[1] + 12), (top[0] + 2, top[1] - 6), (top[0] + 13, top[1] + 16), (x + 15, 160)], 'glassy', 4, bevel=2); s.line(x - 8, 150, top[0] - 2, top[1] + 18, '#e8f0ff', .6); s.line(x + 2, 154, top[0] + 6, top[1] + 30, '#e8f0ff', .35)
    campfire(s, 206, 180, r=120); seated(s, 264, 182, 1.15, 'plum', -1, 'dark'); s.up(); s.at = 20; mask(s, 356, 96, 9, 'pale', INK, 1, 26); return s


@scene('camp-9')
def _():
    s = elven(249); s.floor(GRASS, earth(9, 249, 6), 150, k=.6); s.glow(206, 0, 190, '#ff8a2a', .8); s.at = 14; [tree(s, x, 164, 180, 12, 'bark', 'autumn', b, 18, i) for i, (x, b) in enumerate(((36, 12), (120, -10), (310, 12), (384, -12)))]; fires(s, [(60, 40), (100, 26), (150, 34)], 24, False); fires(s, [(270, 30), (320, 40), (370, 26)], 24, False); s.light(206, 20, 40, 170, '#ff8a3a', .8, 'flame'); campfire(s, 206, 180, r=110); seated(s, 262, 182, 1.15, 'green', -1); s.up(); s.limb([(240, 176, 1.1, 44), (262, 170, 1.4, 44), (286, 177, 1.1, 44)], 'wood'); return embers(s, 130)


@scene('camp-10')
def _():
    s = pit(250); hellwall(s, 250, 150); s.floor(HF, rock(14, 250, 7), k=.5); lava(s, (s.Y > 192 + 4 * np.sin(s.X / 20)) & (s.X > 150)); s.glow(300, 206, 120, '#ff7a2a', .6); s.light(300, 200, 20, 120, '#ff7a2a', .8, 'flame'); s.at = 24; block(s, 90, 178, 200, 22, HR, 24); campfire(s, 150, 160, 'arc', 110, .9, .9); q = rnd(s); [s.line(30 + i % 6 * 9, 74 + i // 6 * 9, 30 + i % 6 * 9 + q.uniform(3, 7), 74 + i // 6 * 9 + q.uniform(-3, 3), '#ffcf9a', .8) for i in range(22)]; return embers(s, 80)


@scene('camp-11')
def _():
    s = siege(251, 128); s.floor(Mat('#4a3a34', dither=.6), earth(9, 251, 5), 126, k=.5); s.air = .4; [house(s, 126 + i * 15, 118, 16, 20 + (i * 7) % 16, SG, 'dark', 1, i, 0, door_=False, timber=False, c='#ff9a30') for i in range(12)]; tower(s, 206, 118, 20, 62, SG, 'wine', 2); battlement(s, 104, 310, 134, 26, SG, 8, (250, 20, 16), w=8); fires(s, [(140, 90), (180, 92), (240, 90), (280, 94)], 22, False); [s.limb([(x, 138, 4), (x, 120, 5), (x, 112, 3)], 'dark') for x in (86, 330, 350)]; s.air = 0; s.at = 26; s.area(s.Y > 156 + 8 * np.sin(s.X / 60) + 4 * fbm(s.X / 12, s.X * 0, 5), GRASS, earth(9, 251, 6)); campfire(s, 206, 188, r=110, k=.9); [seated(s, x, y, 1., m, f) for x, y, m, f in ((150, 186, 'linen', 1), (126, 192, 'leather', 1), (262, 187, 'navy', -1), (290, 193, 'wine', -1))]; return embers(s, 90)


@scene('camp-12')
def _():
    s = Scene(252, amb=.2, tint='#5a68b0', fog='#1a1828'); s.sky(['#0a0c1c', '#1c2038', '#3c3a54'], 156, stars=.006, clouds=('#12121f', '#4a4a6a'), cloudy=(20, 110)); s.air = .1; s.at = 4; n = fbm(s.X / 24, s.Y / 30, 252, 4); s.area((np.abs(s.X - 206) > 96 - 50 * (n - .4) - (s.Y - 100) * .3) & (s.Y < 160), SDR, rock(20, 252, 11)); arch(s, 66, 157, 54, 80, 'obsid', 8, .25, fill=Mat('#1a1030', dither=.2)); s.glow(66, 120, 36, '#a85af0', .6); s.light(66, 120, 20, 70, '#a85af0', .8); web(s, 42, 78, 26, 0, 90); arch(s, 346, 157, 72, 74, STC, 10, fill=Mat('#101c30', dither=.2)); ribs(s, 346, 158, 60, 56, 4, 'bone', 14); s.glow(346, 124, 40, '#6ab8ff', .6); s.light(346, 124, 20, 70, '#6ab8ff', .8); s.air = 0; s.floor(Mat('#5a5560', dither=.6), earth(9, 252, 5), 154, k=.6); s.up(); s.limb([(206, 160, 2, 6), (206, 122, 2, 6)], 'wood'); [s.poly([(206, y), (206 + d * 24, y), (206 + d * 29, y + 4), (206 + d * 24, y + 8), (206, y + 8)], 'wood', 8, bevel=1.4) for d, y in ((-1, 124), (1, 136))]; campfire(s, 206, 184, r=110); seated(s, 258, 186, 1.15, 'leather', -1); s.up(); s.poly([(242, 176), (244, 174), (226, 160), (224, 160)], 'steel', 50, bevel=.8); return s


@scene('camp-13')
def _():
    s = void(253, ('#1c0e30', '#5a2058')); isle(s, 206, 166, 280, 44, seed=5); arch(s, 206, 164, 40, 72, 'obsid', 7, fill=Mat('#08040c', dither=.1)); s.glow(206, 124, 34, '#c83a6a', .5); s.light(206, 124, 20, 60, '#ff5a7a', .5); campfire(s, 176, 184, r=110); seated(s, 118, 186, 1.15, 'violet', -1); return s


@scene('camp-14')
def _():
    s = slain(254); s.sky(['#080206', '#2a0810', '#8a1c1c'], 158, stars=.004); s.glow(206, 90, 130, '#ff3a2a', .6); stairs(s, 206, 164, 100, 5, 6, 'obsid'); throne(s, 206, 136, 90, 50, 'obsid', 'blood', 7, 30, '#ffd24a'); s.light(206, 60, -20, 130, RED, .7); campfire(s, 206, 190, r=100, k=.8); [column(s, x, 0, 158, 14, 'obsid', 5) for x in (40, 372)]; return s


# ================================================================ endings
@scene('end-pit')
def _():
    s = pit(261); s.paint(((s.X - 206) / 60) ** 2 + ((s.Y - 40) / 34) ** 2 < 1, '#ffe8c0'); s.glow(206, 40, 130, '#ffd8a0', .8); hellwall(s, 261, 120, 60); s.floor(HF, rock(12, 261, 6), k=.5); s.ray([(170, 20), (242, 20), (290, 190), (122, 190)], '#ffe0b0', .36); s.light(206, 60, 40, 150, '#ffe0b0', .9); throne(s, 92, 172, 70, 44, 'obsid', 'plum', 3, 26); rubble(s, 110, 176, 14, 60, 7, HR); s.up(); s.at = 36; s.ball(318, 180, 24, 6, 'plum', 0, rz=6); s.ball(344, 181, 5, 4.6, 'pale', 3); s.limb([(312, 184, 2.4, 6), (296, 190, 1.6, 6)], 'pale'); traveller(s, 206, 188, 42, 'red'); return embers(s, 50)


@scene('end-road')
def _():
    s = Scene(262, amb=.22, tint='#5a68a8', fog='#c86a3a'); s.sky(['#141430', '#3a2850', '#a85048', '#ffb060'], 150, stars=.002, clouds=('#2a1c3a', '#f0804a'), cloudy=(10, 120), cs=(60, 12)); s.glow(300, 146, 130, '#ff9a40', .6); s.air = .5; s.ridge(152, 40, '#6a3a48', 5, 60); s.air = .3; [tower(s, x, 150, 10, h, SG, None, 1, '#ffb040') for x, h in ((276, 26), (292, 38), (310, 30), (326, 22))]; fires(s, [(284, 126), (314, 120)], 16, False); s.air = 0; s.floor(GRASS, earth(9, 262, 6), 148, k=.6); rd = np.abs(s.X - 298 + (s.Y - 150) * 1.6 - 26 * np.sin((s.Y - 150) / 14)) < 2 + (s.Y - 150) * .5; s.lay += 2; s.at = 0; s.area(rd & (s.Y > 151), Mat('#a88058', dither=.6), earth(7, 9, 2)); tree(s, 40, 176, 140, 9, 'bark', 'autumn', 16, 26, 2); traveller(s, 206, 194, 44, 'red', staff=True); s.light(260, 130, 70, 190, '#ff9a50', .9); grass(s, 0, 150, 186, 60, 9); return embers(s, 26)


@scene('end-throne')
def _():
    s = slain(263); s.sky(['#0a0308', '#3a0c14', '#a82420', '#ff8a5a'], 158, clouds=('#1a060c', '#c83a2a'), cloudy=(0, 130)); s.glow(206, 60, 130, '#ffd0a0', .5); stairs(s, 206, 168, 110, 6, 6, 'obsid'); throne(s, 206, 134, 96, 54, 'obsid', 'blood', 7, 30, '#ffd24a'); s.at = 40; s.up()
    for d in (-1, 1):
        for i in range(9): a = math.radians(-74 + i * 15); L = 58 - i * 4; s.limb([(310 + d * 5, 66 + i * 2.4, 2.6, 4), (310 + d * (6 + L * .55 * math.cos(a)), 66 + i * 2 + L * .55 * math.sin(a), 3.2, 3), (310 + d * (6 + L * math.cos(a)), 66 + L * math.sin(a) + i * 2, 1, 2)], 'gold')
    s.robe([(70, 303, 317), (92, 300, 320), (140, 292, 330)], 'linen', 10, 5, 4, .6, hem=5); s.ball(310, 60, 5, 6.4, 'skin', 14); s.ball(310, 57, 6, 5, 'gold', 13); s.limb([(320, 82, 1.8, 16), (324, 126, 1, 16)], 'steel'); s.glow(310, 76, 70, '#ffe0a0', .8); s.light(310, 80, 50, 120, '#ffe0a0', 1.); [column(s, x, 0, 160, 14, 'obsid', 5) for x in (26, 388)]; traveller(s, 150, 196, 44, 'red'); s.light(190, 160, 70, 80, '#ffd0a0', .7); puddle(s, 60, 186, 50, 6, '#6a0c14', '#ff6a5a'); return embers(s, 40)


@scene('end-ascend')
def _():
    s = Scene(264, amb=.18, tint='#7a3a78', fog='#8a1e1e'); s.sky(['#080206', '#2a0810', '#a82420', '#ffb070'], 262, clouds=('#12050a', '#c83a2a'), cloudy=(0, 160), cs=(56, 20)); s.up(); s.air = .1; wheel(s, 206, 84, 92, 'gold', 14, 6, 0, 30, .1, .3); s.air = 0; s.glow(206, 70, 150, '#ffb050', .6); throne(s, 206, 186, 130, 78, 'obsid', 'blood', 7, 20, '#ffd24a'); s.up(); s.at = 50; s.robe([(104, 188, 224), (136, 180, 232), (232, 156, 256)], 'blood', 8, 8, 5, .6); s.ball(206, 88, 10, 13, 'obsid', 18); [s.px(206 + d * 4 + a, 88, '#ffe08a') for d in (-1, 1) for a in (-1, 0, 1)]; s.glow(206, 88, 18, '#ffb040', .8); s.poly([(192, 80), (194, 62), (200, 72), (206, 56), (212, 72), (218, 62), (220, 80)], 'gold', 24, bevel=1.4); [s.limb([(206 + d * 18, 112, 6, 14), (206 + d * 36, 138, 5, 18), (206 + d * 40, 152, 4, 22)], 'blood') for d in (-1, 1)]; s.light(206, 60, 60, 160, '#ffa050', 1.); s.light(206, 200, 60, 90, RED, .7); return embers(s, 110)


@scene('end-mortal')
def _():
    s = Scene(265, amb=.28, tint='#7a88b8', fog='#f0c088'); s.sky(['#4a5a98', '#a87a98', '#f0a878', '#ffe8b0'], 150, clouds=('#8a6a90', '#ffd8a8'), cloudy=(10, 110), cs=(64, 11)); s.orb(268, 132, 19, '#fff8dc', '#ffd890', .9, False); s.air = .55; s.ridge(152, 42, '#8a6a80', 5, 60); s.air = .25; [tree(s, x, 154, h, 3, 'bark', 'leaf', 0, 0, x) for x, h in ((330, 40), (346, 52), (366, 46), (390, 56))]; s.air = 0; s.floor(Mat('#6a7a48', dither=.6), earth(8, 265, 6), 146, k=.6); rd = np.abs(s.X - 268 + (s.Y - 148) * 1.2 - 20 * np.sin((s.Y - 148) / 14)) < 2 + (s.Y - 148) * .46; s.lay += 2; s.at = 0; s.area(rd & (s.Y > 149), Mat('#c8a070', dither=.6), earth(7, 9, 2)); s.light(268, 120, 60, 220, '#ffd8a0', .9); house(s, 92, 158, 52, 40, 'warm', 'rust', 4, 2, 6); s.at = 20; tree(s, 34, 172, 120, 8, 'bark', 'leaf', 10, 22, 6); traveller(s, 214, 192, 44, 'linen', staff=True); q = rnd(s); [s.px(q.uniform(0, 412), q.uniform(166, 206), q.choice(['#ffe08a', '#ff9aa8', '#fff4e0'])) for _ in range(90)]; grass(s, 0, 160, 182, 70, 8, ('#5a7a3a', '#8aa050', '#3a5a2c')); grass(s, 270, 412, 184, 70, 8, ('#5a7a3a', '#8aa050', '#3a5a2c')); [s.line(x, y, x + 3, y - 2, '#4a3a58', .8) or s.line(x + 3, y - 2, x + 6, y, '#4a3a58', .8) for x, y in ((150, 40), (164, 34), (180, 46), (330, 50))]; return s


# ================================================================ the quiet rooms
@scene('shrine')
def _():
    s = Scene(271, amb=.2, tint='#4a5a98', fog='#14121e'); s.wall(STONE, blocks(30, 15, 271)); s.floor(STONE, tiles(26, 22, 271, .1, .3)); arch(s, 206, 153, 96, 134, STONE, 10, .15, fill=Mat('#241c30', dither=.3)); s.ray([(180, 0), (232, 0), (262, 170), (150, 170)], '#ffe0a0', .3); s.at = 12; angel(s, 206, 148, 104, STONE); altar(s, 206, 166, 86, 18, STONE, 34, '#e8b050', 'sun'); candles(s, 206, 149, 9, 70, r=90, p=.7, z=46); candles(s, 120, 166, 5, 26, r=60, p=.5); candles(s, 292, 166, 5, 26, r=60, p=.5); [column(s, x, 0, 154, 12, STONE, 4) for x in (90, 322)]; s.light(206, 40, 50, 110, '#ffe0a0', .55); vines(s, 100, 146, 0, 7, 40); vines(s, 270, 316, 0, 7, 34); return s


@scene('shop')
def _():
    s = Scene(272, amb=.19, tint='#4a6a98', fog='#120e12'); s.wall(WALL, blocks(30, 15, 272)); s.floor(FLOOR, cobble(11, 272)); s.at = 14; block(s, 206, 160, 190, 34, 'wood', 24, top=4); s.up(3); s.poly([(104, 124), (308, 124), (304, 130), (108, 130)], 'wood', 30, bevel=1.4); [s.limb([(x, 160, 2.4, 22), (x, 40, 2.4, 22)], 'darkwood') for x in (106, 306)]; s.up(2); [s.poly([(100 + i * 21, 34), (121 + i * 21, 34), (122 + i * 21, 54), (111 + i * 21, 60), (99 + i * 21, 54)], 'wine' if i % 2 else 'linen', 34, bevel=1.6) for i in range(10)]; s.up(3); s.at = 44
    [s.ball(122 + i * 9, 118, 3.4, 5, Mat(c, spec=.6), 4) or s.limb([(122 + i * 9, 113, 1.2, 5), (122 + i * 9, 110, 1.2, 5)], 'linen') for i, c in enumerate(('#c83a3a', '#3a78c8', '#4aa858', '#a85ac8'))]; s.poly([(168, 122), (171, 122), (190, 92), (187, 91)], 'steel', 6, bevel=1); s.limb([(166, 125, 1.6, 7), (170, 119, 1.6, 7)], 'leather'); s.ball(214, 114, 9, 10, 'darksteel', 4); s.poly([(207, 114), (221, 114), (221, 117), (207, 117)], VOIDM, 14, bevel=.2); s.ball(244, 117, 8, 4, 'gold', 4, rz=3); s.ball(270, 114, 9, 9, 'bronze', 4); s.ball(270, 114, 3, 3, 'gold', 12); [s.ball(290 + i % 2 * 5, 120 - i * 2, 4, 2, 'linen', 5) for i in range(3)]
    s.at = 10; s.up(); s.robe([(82, 195, 219), (100, 188, 226), (122, 186, 228)], Mat('#33503e', dither=.5), 4, 6, 6, .8); [s.limb([(206 + d * 14, 90, 5, 9), (206 + d * 25, 106, 4.4, 14), (206 + d * 20, 119, 3.6, 20)], Mat('#33503e', dither=.5)) or s.ball(206 + d * 19, 121, 3.4, 2.8, 'skin', 26) for d in (-1, 1)]; s.poly([(200, 82), (212, 82), (210, 122), (202, 122)], 'leather', 14, bevel=2); s.ball(206, 71, 7.4, 8.6, 'skin', 10); s.ball(206, 79, 7, 7, 'linen', 14, rz=5); s.ball(206, 72, 1.8, 2.2, 'skin', 20); s.ball(206, 63, 12, 3.6, 'wine', 12); s.ball(206, 59, 8, 5.4, 'wine', 12); [s.px(206 + d * 3, 69, INK) for d in (-1, 1)]; lantern(s, 146, 78, 26, r=100, p=1.); lantern(s, 268, 78, 26, r=100, p=1.); rack(s, 52, 156, 56); barrel(s, 348, 166, 28, 11); barrel(s, 372, 170, 28, 11); crate(s, 26, 172, 30, 22); s.light(206, 90, 70, 80, '#ffc070', .3); return s


@scene('treasure')
def _():
    s = dungeon(273); [arch(s, x, 153, 70, 116, WALL, 9, fill=Mat('#1a1410', dither=.3)) for x in (62, 206, 350)]; s.at = 26; mk = s.Y > 172 - 34 * np.exp(-((s.X - 206) / 62) ** 2) + (hsh(np.floor(s.X / 2), np.floor(s.Y / 2), 4) - .5) * 4; s.area(mk & (s.Y < 178 + 4 * np.sin(s.X / 20)) & (np.abs(s.X - 206) < 120), 'gold', cobble(4, 273, 1.4)); s.up(3); block(s, 206, 154, 62, 28, 'wood', 34, top=3); s.up(3); s.poly([(172, 122), (178, 96), (234, 96), (240, 122)], 'wood', 6, bevel=4, dome=.8); [s.poly([(x, y0), (x + 6, y0), (x + 6, y1), (x, y1)], 'bronze', 44, bevel=1.4) for x in (181, 225) for y0, y1 in ((96, 122), (130, 155))]; [s.ball(184 + i * 7, 127 - (i % 3) * 2, 5, 4, 'gold', 40) for i in range(8)]; s.poly([(200, 132), (212, 132), (212, 145), (200, 145)], 'gold', 48, bevel=2); [s.px(206, yy, INK) for yy in (138, 139, 140)]; s.glow(206, 122, 44, '#ffd070', .6); s.light(206, 112, 60, 110, '#ffd070', .6); crystal(s, 140, 170, 14, 'violet', -20, glow='#c08aff'); crystal(s, 276, 168, 12, 'glassy', 16, glow='#8ad8ff'); s.up(); s.limb([(286, 172, 1.6, 40), (300, 134, 1.4, 40)], 'steel'); torch(s, 134, 62, r=90, p=.8); torch(s, 278, 62, r=90, p=.8); specks(s, 40, ['#ffe89a', '#fff8d8'], 90, 170); return s


@scene('library')
def _():
    s = Scene(274, amb=.17, tint='#4a5a98', fog='#120e14'); s.wall('darkwood', planks(16, 274)); [bookcase(s, x, 154, 66, 148, 'darkwood', 8, i, .06) for i, x in enumerate((34, 104, 308, 378))]; arch(s, 206, 154, 82, 128, STONE, 8, .2, fill=Mat('#1a2036', dither=.3)); s.orb(206, 60, 13, '#e8ecf4', '#8ab0e0', .5); s.floor('wood', planks(13, 274, 70)); table(s, 206, 178, 120, 30, 'darkwood', 38); s.up(3); s.at = 54; s.poly([(180, 146), (206, 143), (206, 137), (182, 139)], 'linen', 4, bevel=1); s.poly([(232, 146), (206, 143), (206, 137), (230, 139)], 'linen', 4, bevel=1); [s.line(186 + (i % 2) * 24, 141 + i // 2 * 1.6, 200 + (i % 2) * 24, 140 + i // 2 * 1.6, INK, .5) for i in range(6)]; [s.ball(156, 144 - i * 4, 11, 2.4, m, 3, rz=2) for i, m in enumerate(('wine', 'navy', 'green'))]; skull(s, 252, 141, 5.4, z=58); candles(s, 242, 147, 1, 4, r=60, p=.5, z=58); lantern(s, 206, 92, 60, r=120, p=1.05); return s


@scene('souls')
def _():
    s = Scene(275, amb=.17, tint='#4a4a98', fog='#1a1430'); s.sky(['#070814', '#141432', '#2c2450'], 160, stars=.012, clouds=('#161238', '#4a3a7a'), cloudy=(10, 130), cs=(60, 16)); s.air = .35; wheel(s, 206, 74, 82, 'bronze', 12, 5, 0, 28, .13, .1); s.air = 0; s.floor('marble', tiles(26, 26, 275, .1, .3), 150); [column(s, x, 0, 152, 12, 'marble', 5) for x in (28, 104, 308, 384)]; [brazier(s, x, 164, 34, 'arc', 90, .7) for x in (66, 346)]; s.at = 0; [s.paint(np.abs(((s.X - 206) / r) ** 2 + ((s.Y - 178) / (r * .17)) ** 2 - 1) < .05, '#e8c060') for r in (60, 84)]; s.glow(206, 176, 90, '#ffd080', .4); s.light(206, 150, 40, 120, '#ffd8a0', .9); specks(s, 40, ['#c8d8ff', '#ffe0a0'], 20, 170); return s


@scene('omen')
def _():
    s = Scene(276, amb=.18, tint='#4a3a88', fog='#1a0e1e'); s.sky(['#08060f', '#1c1230', '#4a1c3c', '#8a2c3a'], 158, stars=.004, clouds=('#140c20', '#6a2a4a'), cloudy=(10, 120)); s.orb(206, 54, 22, '#e8503a', '#ff5a3a', .7); s.air = .4; s.ridge(158, 34, '#2c1428', 4); s.air = 0; s.floor(Mat('#4a3c44', dither=.6), earth(9, 276, 5), 152, k=.6); [(s.up(2), block(s, x, y, w, h, STONE, 22)) for x, y, w, h in ((110, 164, 16, 60), (150, 158, 12, 46), (262, 158, 12, 50), (302, 164, 16, 64))]; altar(s, 206, 168, 60, 20, STONE, 30, '#ff5a3a', 'eye'); candles(s, 206, 148, 5, 30, r=90, p=.9, z=40); tree(s, 36, 176, 150, 9, 'dark', None, 20, 26, 3, True); tree(s, 382, 176, 140, 9, 'dark', None, -18, 26, 6, True); s.mist(160, 14, '#6a4a7a', .35); return s


@scene('fallen')
def _():
    s = Scene(277, amb=.14, tint='#4a4a78', fog='#0c0a10'); s.wall(WALL, blocks(30, 15, 277)); s.floor(FLOOR, tiles(26, 22, 277, .06, .3)); s.ray([(180, -10), (226, -10), (268, 190), (140, 190)], '#b8c8e8', .34); s.light(206, 60, 50, 120, '#a8c0e8', .8); s.up(); s.at = 40; s.ball(196, 180, 30, 7, 'red', 0, rz=7); s.ball(164, 181, 6.6, 5.4, 'red', 3); s.limb([(222, 183, 5, 5), (246, 186, 4, 5)], 'dark'); s.limb([(180, 185, 2.8, 8), (160, 192, 2, 8)], 'paleskin'); s.poly([(118, 186), (152, 192), (152, 195), (117, 188)], 'steel', 8, bevel=1); s.limb([(152, 193, 1.8, 9), (162, 195, 1.8, 9)], 'leather'); puddle(s, 206, 190, 58, 7, '#5a1018', '#c8483a'); s.glow(200, 150, 30, '#a8e0ff', .5); [s.px(196 + 5 * math.sin(i * .7) + i * .3, 168 - i * 3, '#d8f4ff', .9 - i * .02) for i in range(34)]; column(s, 60, 0, 154, 13, WALL); column(s, 352, 0, 154, 13, WALL); chain(s, 110, 0, 60); chain(s, 304, 0, 80); return s
