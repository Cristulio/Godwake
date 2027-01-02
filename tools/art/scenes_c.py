"""Chapters 11 to 14."""
from props import *
from scenes_a import puddle
from scenes_b import embers, FIRE

SC = {}


def scene(i):
    def w(fn): SC[i] = fn; return fn
    return w


# ================================================================ 11. the Trials of the Pit
HR = Mat('#5c3434', dither=.6); HF = Mat('#4e2e30', dither=.6); LV = '#ff7a2a'


def pit(seed, y=152, floor_=True):
    s = Scene(seed, amb=.20, tint='#7a3a6a', fog='#3a1218'); s.sky(['#0c0408', '#260a14', '#5a161a', '#a83a1a'], y + 6, clouds=('#180810', '#6a1e1a'), cloudy=(0, 130), cs=(50, 20)); return s


def hellwall(s, seed, w=130, amp=70, m=HR):
    n = fbm(s.X / 22, s.Y / 34, seed, 4); mk = np.abs(s.X - 206) > w - amp * (n - .3) - (s.Y - 60) * -.15; s.area(mk & (s.Y < s.hz + 4), m, rock(20, seed, 12, 1.2))


@scene('ch11-combat')
def _():
    s = pit(111); s.air = .45; spikes(s, 60, 350, 156, 100, HR, False, 13, 0); s.air = 0; hellwall(s, 111); s.floor(HF, rock(12, 111, 7), k=.5); mk = (np.abs(s.Y - 166 - 8 * np.sin(s.X / 42)) < 4 + 3 * fbm(s.X / 14, s.Y / 9, 3)) & (s.Y > 154); lava(s, mk); s.glow(110, 162, 90, LV, .4); s.glow(300, 168, 90, LV, .4); s.light(110, 160, 10, 100, LV, .9, 'flame'); s.light(310, 166, 10, 100, LV, .8, 'flame'); s.light(206, 120, -10, 90, '#ff8a4a', .5)
    [chain(s, x, -4, y) for x, y in ((150, 90), (176, 60), (250, 76), (276, 110))]; cage(s, 150, 118, 22, 28, 4, full=True); cage(s, 276, 136, 20, 26, 4); skull(s, 48, 82, 13, 'oldbone', 14, '#ff6a2a'); skull(s, 366, 90, 12, 'oldbone', 14, '#ff6a2a'); bones(s, 206, 158, 8, 50); return embers(s)


@scene('ch11-elite')
def _():
    s = pit(112); s.air = .3; hellwall(s, 112, 150); s.air = 0; s.floor('obsid', tiles(26, 24, 112, .16, .3)); s.light(206, 130, 0, 90, '#ff6a4a', .6)
    for i, (x, c) in enumerate(((46, '#8a78d8'), (126, '#e8c050'), (286, '#ff5a3a'), (366, '#70c860'))): column(s, x, 0, 154, 12, 'obsid', 5); mask(s, x, 60, 11, 'iron', c, -1 if i % 2 else 1, 22, horn=True); s.light(x, 62, 40, 46, c, .6)
    altar(s, 206, 160, 80, 26, 'obsid', 30, '#ff5a3a', 'eye'); s.up(3); hand(s, 206, 134, .8, HR, 34); flame(s, 206, 94); s.glow(206, 90, 50, FIRE, .8); s.light(206, 90, 50, 110, FIRE, 1., 'flame'); [chain(s, x, -4, 70) for x in (166, 246)]; candles(s, 206, 158, 9, 110, r=50, p=.4, z=44); return embers(s, 50)


@scene('ch11-boss')
def _():
    s = pit(113); mk = np.hypot((s.X - 206) / 1.2, s.Y - 60) < 62; s.paint(mk, '#12040a'); d = np.hypot((s.X - 206) / 1.2, s.Y - 60)
    for r, c in ((62, '#ff9a4a'), (60, '#c8401e'), (48, '#5a1418'), (34, '#7a1e1a')): s.paint(np.abs(d - r - 2 * np.sin(np.arctan2(s.Y - 60, s.X - 206) * 9 + r)) < 1.2, c)
    s.glow(206, 60, 100, '#ff4a2a', .3); s.air = .1; hellwall(s, 113, 120, 50); s.air = 0; [s.limb([(206 + d_ * 150, 160, 16, 6), (206 + d_ * 128, 90, 11, 8), (206 + d_ * 84, 30, 7, 10), (206 + d_ * 46, 6, 2, 10)], HR) for d_ in (-1, 1)]
    s.floor(HF, rock(14, 113, 6), k=.5); stairs(s, 206, 164, 100, 5, 5, 'obsid'); throne(s, 206, 141, 84, 46, 'obsid', 'plum', 7, 30, '#58e0ff'); s.light(206, 60, 60, 110, '#58d0ff', .6); s.light(206, 40, -20, 120, '#ff5a2a', .7); lava(s, (np.abs(np.abs(s.X - 206) - 150 - 8 * np.sin(s.Y / 9)) < 10 + (s.Y - 160) * .5) & (s.Y > 162)); s.light(50, 180, 14, 100, LV, .9, 'flame'); s.light(362, 180, 14, 100, LV, .9, 'flame')
    [skull(s, 206 + d_ * 62, 154, 6, 'oldbone', 40, '#58e0ff') for d_ in (-1, 1)]; [chain(s, x, -4, y) for x, y in ((116, 80), (300, 88))]; return embers(s, 80)


# ================================================================ 12. the Siege of Karthen
SG = Mat('#7a5e4e', dither=.5); SF = Mat('#5e4c46', dither=.6)


def siege(seed, y=152):
    s = Scene(seed, amb=.23, tint='#5a5a88', fog='#8a3a20'); s.sky(['#140c16', '#3a1820', '#8a3420', '#e8802a'], y + 4, clouds=('#1a1014', '#a8482a'), cloudy=(0, 120), cs=(44, 18)); s.glow(206, y, 180, '#ff8a2a', .4); return s


def fires(s, pts, r=26, light=True):
    for x, y in pts: flame(s, x, y); flame(s, x + 6, y + 1, False); s.glow(x + 2, y - 5, r, FIRE, .8)
    if light: x = sum(p[0] for p in pts) / len(pts); y = sum(p[1] for p in pts) / len(pts); s.light(x, y - 4, 30, 90, FIRE, .8, 'flame')


@scene('ch12-combat')
def _():
    s = siege(121); s.air = .5; battlement(s, 60, 360, 152, 60, SG, 3, (220, 40, 30)); s.up(); s.limb([(248, 150, 11), (246, 96, 13), (246, 62, 10)], 'dark'); s.ball(246, 44, 9, 10, 'dark'); s.limb([(256, 74, 6), (280, 50, 5), (282, 20, 4)], 'dark'); s.limb([(278, 24, 3), (300, 6, 5)], 'dark'); [s.px(243 + d, 43, '#ffcf6a') for d in (0, 5)]; s.air = 0; s.floor(SF, cobble(11, 121)); house(s, 48, 156, 104, 100, SG, None, 0, 1, c='#ff8a30'); house(s, 130, 154, 54, 66, SG, 'dark', 1, 2, c='#ff8a30'); house(s, 366, 156, 100, 112, SG, None, 1, 4, c='#ff8a30')
    fires(s, [(20, 58), (54, 60), (84, 56)]); fires(s, [(330, 46), (366, 48), (396, 44)]); fires(s, [(140, 74)]); rubble(s, 100, 164, 18, 80, 8, SG); rubble(s, 312, 162, 14, 60, 7, SG); s.up(); s.at = 34; s.ball(286, 160, 13, 13, 'wood', 0, rz=3); s.ball(286, 160, 3, 3, 'iron', 5); bones(s, 206, 160, 6, 40); return embers(s, 100)


@scene('ch12-elite')
def _():
    s = siege(122); s.air = .5; [house(s, x, 150, 30, h, SG, 'dark', 1, x, 0, door_=False, c='#ff8a30') for x, h in ((60, 40), (100, 54), (180, 36), (240, 50), (300, 40), (350, 56))]; fires(s, [(100, 78), (246, 84), (350, 76)], 20, False); s.air = 0; battlement(s, -40, 460, 158, 36, SG, 7, (160, 26, 22), w=20); s.floor(SF, tiles(28, 24, 122, .08, .3), 157); s.at = 26; s.up()
    x = 306; [s.limb([(x + d * 34, 164, 3), (x + d * 6, 112, 2.6)], 'darkwood') for d in (-1, 1)]; s.limb([(x - 44, 150, 3.4, 6), (x + 44, 150, 3.4, 6)], 'wood'); s.limb([(x + 30, 138, 3, 8), (x - 6, 108, 3, 9), (x - 56, 62, 2.4, 9)], 'wood'); s.ball(x - 58, 58, 8, 6, 'iron', 8); s.ball(x - 58, 54, 6, 6, 'stone', 12); flame(s, x - 58, 50); s.glow(x - 58, 44, 34, FIRE, .8); s.light(x - 58, 46, 40, 80, FIRE, .8, 'flame'); [wheel(s, x + d * 34, 160, 9, 'wood', 6, 2, 30) for d in (-1, 1)]
    tower(s, 40, 158, 60, 130, SG, lit=0); banner(s, 40, 52, 24, 54, 'wine', 'flame', '#f0a030'); brazier(s, 112, 170, 30, r=110, p=1); [s.ball(196 + i * 9 + (i > 3) * -27, 168 - (i > 3) * 8, 5, 5, 'stone', 30 + i) for i in range(6)]; return embers(s, 90)


@scene('ch12-boss')
def _():
    s = Scene(123, amb=.18, tint='#5a4a88', fog='#3a1410'); s.wall(Mat('#6a4438', dither=.5), blocks(34, 17, 123, 2.4)); d = np.hypot(s.X - 206, (s.Y - 76) * .92); s.at = 0; arch(s, 206, 153, 136, 148, 'iron', 9, fill=None); lava(s, arch_mask(s, 206, 153, 136, 148), 5, 22); s.glow(206, 80, 110, '#ff9a30', .35)
    s.at = 10; s.up(); h = Mat('#a82a1a', tex='lava', dither=.4); u, v = (s.X - 206) / 46, (s.Y - 72) / 50; hrt = (u * 1.25 + .12 * v) ** 2 + (v * 1.05 - .42 * np.abs(u) ** .8 * (u > -.1)) ** 2 < .62 + .1 * (u < 0); s.area(hrt & (s.Y < 126), h, rock(13, 9, 5)); s.ball(212, 82, 20, 26, h, 6, rot=24); s.ball(196, 72, 20, 24, h, 4, rot=-14); [s.limb([(200 + dx, 52 + dy, 2, 24), (204 + dx * 1.6, 78 + dy, 1.8, 26), (200 + dx * 2.4, 102 + dy, 1, 20)], Mat('#ffcf6a', glow=True)) for dx, dy in ((0, 0), (8, 4), (-9, 6))]; s.limb([(206, 46, 7, 10), (204, 26, 6, 8), (214, 6, 5, 8)], h); s.limb([(224, 48, 5, 10), (240, 26, 4, 8), (262, 10, 3, 6)], h); s.glow(206, 78, 60, '#ffb040', .5); s.light(206, 78, 70, 170, '#ff8a30', 1.15, 'flame')
    s.floor('iron', tiles(26, 26, 123, .1, .34))
    for x in (40, 104, 308, 372): column(s, x, 0, 154, 13, 'iron', 5)
    [chain(s, x, -4, y) for x, y in ((146, 60), (266, 60), (72, 40), (340, 44))]; s.at = 40; s.up(); s.poly([(180, 146), (236, 146), (226, 154), (218, 160), (224, 170), (188, 170), (194, 160), (190, 154)], 'darksteel', 0, bevel=2); s.limb([(232, 144, 1.4, 6), (252, 134, 1.4, 6)], 'wood'); s.ball(230, 144, 5, 4, 'steel', 8); brazier(s, 72, 168, 30, r=80, p=.8); brazier(s, 340, 168, 30, r=80, p=.8); return embers(s, 110)


# ================================================================ 13. the Last of the Five
ST = '#9ad0ff'; SDR = Mat('#565a6e', dither=.5); STC = Mat('#3e4e6a', dither=.6)


@scene('ch13-combat')
def _():
    s = Scene(131, amb=.22, tint='#6a78c0', fog='#1a1c30'); s.wall(SDR, blocks(32, 17, 131, 2)); s.floor(SDR, tiles(26, 24, 131, .14, .3)); [arch(s, x, 153, 58, 112, SDR, 8, fill=Mat('#1c1c30', dither=.3)) for x in (56, 156, 256, 356)]
    for i, (x, p, w) in enumerate(((56, ('ready', 'high'), 'sword'), (156, ('low', 'fwd'), 'staff'), (256, ('guard', 'ready'), 'sword'), (356, ('ready', 'high'), 'sword'))): statue(s, x, 158, 84, 'stone', p, w, robe=i % 2 == 1, head='skull', f=1 if i < 2 else -1, eye='#c87aff' if i == 2 else None)
    [torch(s, x, 70, 'violet', 90, .9) for x in (106, 306)]; torch(s, 206, 70, 'violet', 90, .9); web(s, 27, 40, 34, 10, 80); web(s, 385, 40, 34, 100, 170); rubble(s, 206, 160, 9, 50, 5, 'stone'); return s


@scene('ch13-elite')
def _():
    s = Scene(132, amb=.22, tint='#6a5ac0', fog='#1a1430'); s.wall(SDR, blocks(36, 18, 132, 2)); s.floor('obsid', tiles(28, 26, 132, .2, .3)); w = arch(s, 206, 153, 128, 146, 'obsid', 10, .1, fill=Mat('#1c1236', dither=.3)); s.glow(206, 80, 90, '#9a4ae0', .5); [web(s, 206, 10, 70, a, a + 60) for a in (0, 60, 120)]
    [statue(s, x, 160, 80, 'stone', ('guard', 'ready'), 'sword', robe=False, head='skull', f=1 if x < 206 else -1) for x in (60, 112, 300, 352)]; stairs(s, 206, 162, 84, 4, 5, 'obsid'); throne(s, 206, 143, 78, 42, 'obsid', 'wine', 5, 34, '#ff5a9a'); brazier(s, 146, 168, 32, 'violet', 110, 1.); brazier(s, 266, 168, 32, 'violet', 110, 1.); column(s, 16, 0, 154, 14, SDR, 5); column(s, 396, 0, 154, 14, SDR, 5); return s


def storm(seed):
    s = Scene(seed, amb=.22, tint='#4a78c8', fog='#16243c'); s.sky(['#070c18', '#101c34', '#1c3658', '#2c5478'], 160, clouds=('#0e1a30', '#4a7aa8'), cloudy=(0, 130), cs=(46, 18)); return s


@scene('ch13-boss')
def _():
    s = storm(133); bolt(s, 120, 0, 110, ST); bolt(s, 316, 0, 90, ST, 2); s.air = .3; spikes(s, 40, 380, 156, 80, STC, False, 11, 0); s.air = 0; n = fbm(s.X / 24, s.Y / 30, 133, 4); s.area(((np.abs(s.X - 206) > 176 - 60 * (n - .3)) | (s.Y < 20 * n)) & (s.Y < 156), STC, rock(22, 133, 12, 1)); s.floor(STC, rock(12, 133, 6), k=.5); ribs(s, 206, 158, 190, 92, 7, 'bone')
    mk = s.Y > 164 - 26 * np.exp(-((s.X - 330) / 50) ** 2) - 18 * np.exp(-((s.X - 70) / 46) ** 2) + (hsh(np.floor(s.X / 2), np.floor(s.Y / 2), 4) - .5) * 4; s.at = 26; s.area(mk & (s.Y < 172 + 6 * np.sin(s.X / 30)) & (np.abs(s.X - 206) > 56), 'gold', cobble(4, 133, 1.4)); [crystal(s, x, y, h, 'glassy', a, glow=ST) for x, y, h, a in ((40, 160, 44, -12), (56, 162, 30, 16), (368, 160, 50, 10), (350, 164, 28, -20), (392, 166, 34, 20))]
    s.light(120, 40, 50, 130, ST, .9, 'storm'); s.light(316, 40, 50, 120, ST, .8, 'storm'); s.light(330, 150, 40, 80, '#ffd070', .5); specks(s, 40, ['#ffe89a', ST], 130, 180); return s


# ================================================================ 14. the Throne of the Slain God
BL = Mat('#4c3238', dither=.5); BF = Mat('#44303a', spec=.3, dither=.5); RED = '#ff3a3a'


def slain(seed, y=152):
    s = Scene(seed, amb=.19, tint='#7a3a78', fog='#2a0c14'); s.wall(BL, blocks(40, 20, seed, 2.4)); s.floor(BF, tiles(30, 26, seed, .1, .3)); return s


def bloodpool(s, x, y, w, h=6): puddle(s, x, y, w, h, '#6a0c14', '#ff6a5a'); s.glow(x, y, w * 1.1, '#c8202a', .35); s.light(x, y, 14, w * 1.5, '#ff3a3a', .5)


@scene('ch14-combat')
def _():
    s = slain(141); [arch(s, x, 153, 62, 118, BL, 8, .2, fill=Mat('#1c080e', dither=.3)) for x in (112, 206, 300)]
    for x in (28, 159, 253, 384): column(s, x, 0, 154, 13, 'obsid', 5); skull(s, x, 58, 9, 'oldbone', 26, RED)
    [(chain(s, x, -4, 60), s.up(2), s.ball(x, 72, 7, 11, 'blood', 0), s.glow(x, 72, 20, RED, .6)) for x in (112, 300)]; brazier(s, 70, 166, 32, r=110, p=1); brazier(s, 342, 166, 32, r=110, p=1); s.light(206, 90, 10, 100, RED, .7); bloodpool(s, 206, 178, 60); bloodpool(s, 90, 194, 40, 5); bones(s, 260, 162, 7, 40); return s


@scene('ch14-elite')
def _():
    s = Scene(142, amb=.2, tint='#7a3a78', fog='#4a1018'); s.sky(['#0c0308', '#2a0810', '#6a1418', '#a82a20'], 170, clouds=('#16060c', '#7a1a1c'), cloudy=(0, 130)); s.glow(206, 60, 120, '#ff4a3a', .4); s.air = .25; throne(s, 206, 76, 50, 30, 'obsid', 'wine', 5, 0); s.air = 0
    for i in range(15): y = 164 - i * 6.2; w = 250 - i * 14; s.at = 46 - i * 3; s.up(3); s.poly([(206 - w / 2, y - 6), (206 + w / 2, y - 6), (206 + w / 2, y), (206 - w / 2, y)], BL, 0, bevel=.8, bias=-.1); s.poly([(206 - w / 2 - 1, y - 7.6), (206 + w / 2 + 1, y - 7.6), (206 + w / 2 + 1, y - 5.6), (206 - w / 2 - 1, y - 5.6)], BL, 1, bevel=.5, tilt=(0, -.8), bias=.06)
    s.floor(BF, tiles(30, 26, 142, .1, .3), 162); s.up(); s.robe([(76, 200, 212), (164, 186, 226)], 'wine', 40, 1, 2, .3)
    for x, y in ((40, 0), (372, 0)): column(s, x, y, 166, 16, 'obsid', 5); skull(s, x, 60, 11, 'oldbone', 28, RED)
    [brazier(s, 206 + d * w, y, 26, r=70, p=.7) for d in (-1, 1) for w, y in ((136, 168), (106, 126), (76, 92))]; bloodpool(s, 110, 188, 44, 5); bloodpool(s, 310, 190, 44, 5); return embers(s, 40)


@scene('ch14-boss')
def _():
    s = slain(143); w = arch(s, 206, 153, 210, 152, 'obsid', 10, fill=None); d = np.hypot(s.X - 206, s.Y - 60); s.paint(w, np.stack([np.interp(d, [0, 120], [190, 30]), np.interp(d, [0, 120], [44, 6]), np.interp(d, [0, 120], [36, 14])], -1)); s.at = 4; skull(s, 206, 54, 44, 'oldbone', 6, RED); [s.limb([(206 + d_ * 36, 30, 9, 8), (206 + d_ * 76, 4, 7, 10), (206 + d_ * 70, -30, 3, 10)], 'oldbone') for d_ in (-1, 1)]; s.light(206, 150, 30, 120, RED, .7); s.light(206, 20, 90, 130, '#ff8a5a', .7)
    stairs(s, 206, 164, 120, 5, 5, 'obsid'); throne(s, 206, 141, 72, 48, 'obsid', 'blood', 7, 36, '#ffd24a')
    for x in (30, 84, 328, 382): column(s, x, 0, 156, 14, 'obsid', 5); skull(s, x, 50, 9, 'oldbone', 28, RED)
    brazier(s, 122, 168, 36, r=120, p=1.1); brazier(s, 290, 168, 36, r=120, p=1.1); bloodpool(s, 60, 180, 50, 6); bloodpool(s, 352, 180, 50, 6); [(chain(s, x, -4, 44), s.up(2), s.ball(x, 56, 6, 10, 'blood', 0), s.glow(x, 56, 18, RED, .6)) for x in (57, 355)]; return embers(s, 50)
