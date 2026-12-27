"""python tools/art/busts.py [zoomed-preview.png]: the three voices, close up (96x96)."""
import sys, pathlib
sys.path.insert(0, 'tools/art')
from sculpt import *
OUT = pathlib.Path('src/assets/busts'); N = 96


def face(c, x, y, skin, *, w=19, h=25, jaw=.62, chin=0, nose=1.0, z=20):
    """Head turned a little to the left, lit from the upper left."""
    c.limb([(x + 2, y + h * .55, w * .5, z - 16), (x + 4, y + h + 14, w * .58, z - 18)], skin, bias=-.12)
    c.ball(x, y - h * .18, w, h * .82, skin, z, rz=15)
    c.ball(x - 1, y + h * .30, w * .86, h * .60, skin, z, rz=14)
    c.ball(x - 2, y + h * .66 + chin, w * jaw, h * .30, skin, z + 1, rz=12)
    c.limb([(x - w * .62, y - h * .13, 3.2, z + 11), (x - 3, y - h * .10, 2.6, z + 13), (x + w * .5, y - h * .13, 3.2, z + 11)], skin, bias=.02)
    c.ball(x - w * .50, y + h * .22, w * .34, h * .16, skin, z + 9, rz=4.5, bias=.03); c.ball(x + w * .42, y + h * .22, w * .36, h * .16, skin, z + 9, rz=4.5, bias=-.02)
    c.limb([(x - 3, y - h * .08, 1.9, z + 13), (x - 4, y + h * .22, 2.7 * nose, z + 15)], skin, bias=.05)
    c.ball(x - 4.2, y + h * .27, 3.3 * nose, 2.4, skin, z + 16, rz=3, bias=.04)
    c.ball(x - 4, y + h * .74 + chin, w * .30, h * .12, skin, z + 11, rz=3, bias=.02)


def soft_face(c, x, y, skin, *, w=17, h=23, z=20):
    """A younger, smoother head: few planes, most of it turned to the light."""
    c.limb([(x + 1, y + h * .6, w * .46, z - 14), (x + 2, y + h + 8, w * .5, z - 19)], skin, bias=-.05)
    c.ball(x, y - h * .12, w, h * .86, skin, z, rz=8)
    c.poly([(x - w * .93, y + h * .10), (x - w * .70, y + h * .52), (x - w * .30, y + h * .86), (x + w * .02, y + h * .90), (x + w * .50, y + h * .62), (x + w * .90, y + h * .08), (x, y - h * .3)], skin, z + 7.6, bevel=5, tilt=(-.05, .02), dome=.32)
    c.ball(x - 1, y + h * .74, w * .42, h * .18, skin, z + 6, rz=5)
    c.limb([(x - 3, y - h * .02, 1.3, z + 9), (x - 4, y + h * .24, 1.9, z + 11)], skin, bias=.06); c.ball(x - 4, y + h * .27, 2.4, 1.8, skin, z + 11.5, rz=2.4, bias=.05)
    for dx in (-3, -2, -1): c.px(x - 4 + dx + 2, y + h * .27 + 2, '#8a4a3a', .7)


def eye(c, x, y, iris, *, white='#e4dcd2', lid='#1c1014', wide=False, left=True, lash=False):
    r = 3 if wide else 2
    for dy in range(-r + 1, r): 
        half = 4 if abs(dy) < r - 1 else 3
        for dx in range(-half, half + 1): c.px(x + dx, y + dy, white if dy > -r + 2 or wide else '#a89c98')
    for dx in range(-4, 5): c.px(x + dx, y - r + (1 if abs(dx) == 4 else 0), lid)
    for dx in range(-3, 4): c.px(x + dx, y + r, '#5a3a38', .55)
    for dx, dy in ((-1, -1), (0, -1), (1, -1), (-1, 0), (0, 0), (1, 0), (-1, 1), (0, 1), (1, 1)):
        if abs(dy) < r: c.px(x - 1 + dx, y + dy, iris)
    c.px(x - 1, y, '#08060a'); c.px(x - 1, y + (1 if wide else 0), '#08060a'); c.px(x - 2, y - 1, '#ffffff')
    if lash: c.px(x + (5 if not left else -5), y - r, lid); c.px(x + (5 if not left else -5), y - r + 1, lid)


def brow(c, x0, y0, x1, y1, col, thick=2):
    for k in range(thick): c.line(x0, y0 + k, x1, y1 + k, col)


def mouth(c, x, y, w, col, lip, up=0):
    for dx in range(-w, w + 1): c.px(x + dx, y - round(up * (abs(dx) / w) ** 2), col)
    for dx in range(-w + 2, w - 1): c.px(x + dx, y + 1, lip, .75); c.px(x + dx, y - 1, lip, .5)


def lock(c, pts, m, z): c.limb([(px, py, r, z) for px, py, r in pts], m)


def inara():
    c = Canvas(N, N, 3); skin = Mat('#dcab8c', dither=.3, amb=.10); hair = Mat('#a8442a', dither=.4, spec=.2, gloss=9); cloak = Mat('#33605f', dither=.25); shirt = Mat('#d8c8a4', dither=.25)
    x, y = 45, 42
    c.robe([(68, 30, 64), (75, 14, 82), (96, 4, 94)], cloak, 0, 12, folds=2.2, fold=.35, seed=2)
    c.poly([(35, 70), (45, 93), (60, 69), (54, 64), (39, 64)], shirt, 12, bevel=3)
    c.ball(47, 38, 27, 31, hair, 0, rz=10)
    for pts in ([(68, 36, 9), (72, 56, 8), (69, 74, 6), (74, 86, 2.5)], [(62, 48, 8), (64, 70, 6), (59, 84, 2.6)], [(24, 38, 8), (20, 56, 7), (24, 72, 5), (19, 84, 2.2)], [(29, 52, 6), (28, 70, 4.4), (33, 80, 2)]): lock(c, pts, hair, 6)
    soft_face(c, x, y, skin, w=17.5, h=23)
    for pts in ([(50, 15, 6), (38, 18, 6), (30, 26, 5), (26, 38, 3.4), (27, 50, 1.6)], [(50, 15, 6), (59, 20, 6), (64, 32, 5), (64, 48, 2.6)], [(51, 14, 5.5), (43, 21, 4.6), (37, 29, 1.8)], [(52, 15, 5), (54, 23, 4), (51, 30, 1.6)]): lock(c, pts, hair, 36)
    c.ball(46, 73, 3.4, 3.8, Mat('#c08a2c', spec=.8), 26)
    for ex, l in ((36, True), (52, False)): eye(c, ex, 43, '#4a8a52', left=l, lash=True)
    brow(c, 31, 38, 38, 36, '#7a2e1c'); brow(c, 48, 36, 56, 38, '#7a2e1c')
    mouth(c, 41, 57, 5, '#7a3030', '#c8706a', up=-1.2)
    for fx, fy in ((32, 49), (35, 51), (38, 49), (48, 50), (51, 49), (54, 51), (42, 47)): c.px(fx, fy, '#b0704e', .75)
    c.glow(8, 10, 50, '#ffb35a', .14); return c


def velnaris():
    c = Canvas(N, N, 5); skin = Mat('#a9aebb', dither=.35); robe = Mat('#241a30', dither=.3); collar = Mat('#5b2f80', dither=.25, spec=.2, gloss=8); trim = Mat('#a8803a', spec=.7, gloss=14)
    x, y = 48, 39
    c.robe([(64, 26, 70), (74, 8, 88), (96, 0, 96)], robe, 0, 12, folds=2.6, fold=.4, seed=1)
    c.poly([(30, 74), (12, 26), (24, 34), (40, 68)], collar, 10, bevel=2.4, tilt=(.35, 0)); c.poly([(66, 74), (88, 24), (76, 34), (56, 68)], collar, 10, bevel=2.4, tilt=(-.35, 0))
    c.limb([(12, 26, 1.3, 14), (30, 74, 1.5, 14), (48, 84, 1.8, 16), (66, 74, 1.5, 14), (88, 24, 1.3, 14)], trim)
    c.poly([(68, 38), (80, 25), (72, 48)], skin, 12, bevel=2, tilt=(.3, 0)); c.poly([(30, 38), (18, 27), (27, 48)], skin, 12, bevel=2, tilt=(-.3, 0))
    face(c, x, y, skin, w=19, h=27, jaw=.54, chin=2, nose=1)
    c.ball(48, 80, 4, 5, Mat('#4ab0ff', glow=True), 22); c.glow(48, 80, 13, '#4ab0ff', .5)
    for ex, l in ((38, True), (54, False)): eye(c, ex, 38, '#58b8f0', white='#e8f0f6', wide=True, left=l); c.glow(ex, 38, 8, '#58b8f0', .32)
    brow(c, 31, 30, 42, 33, '#3a3444'); brow(c, 48, 33, 60, 30, '#3a3444')
    mouth(c, 43, 56, 6, '#3a2a38', '#7a6a7a', up=.6)
    for k in range(7):
        sx, sy = 52 + k * 1.6, 13 + k * 2.1; c.px(sx, sy, '#4a3444')
        if k % 2: c.line(sx - 2, sy + 1, sx + 2, sy - 1, '#4a3444')
    c.line(35, 45, 36, 50, '#6a6878', .8); c.line(61, 45, 60, 51, '#5a5868', .8); c.line(44, 28, 44, 31, '#6a6878', .8); c.line(47, 27, 47, 31, '#6a6878', .8)
    return c


def maevra():
    c = Canvas(N, N, 7); skin = Mat('#d8b4a4', dither=.3, amb=.10); hair = Mat('#2c1c28', dither=.35, spec=.4, gloss=10); robe = Mat('#8a1a2c', dither=.25); gold = Mat('#c08a2c', spec=.85, gloss=16)
    x, y = 47, 44
    c.robe([(70, 32, 62), (77, 12, 84), (96, 4, 92)], robe, 0, 12, folds=2.4, fold=.4, seed=4)
    c.ball(48, 40, 25, 29, hair, 0, rz=9)
    for pts in ([(67, 40, 8), (71, 62, 7), (68, 84, 5)], [(28, 40, 7), (23, 62, 6), (26, 86, 4.4)]): lock(c, pts, hair, 6)
    soft_face(c, x, y, skin, w=16.5, h=24)
    for pts in ([(48, 19, 5), (36, 22, 5), (30, 32, 3.8), (28, 48, 2.2), (27, 60, 1.4)], [(48, 19, 5), (60, 23, 5), (65, 34, 4), (66, 50, 2.4)]): lock(c, pts, hair, 36)
    c.limb([(26, 26, 2, 44), (47, 20, 2.4, 48), (69, 26, 2, 44)], gold)
    for k in (-20, -10, 0, 10, 20): h = 14 - abs(k) * .3; b = 21 + abs(k) * .26; c.poly([(47 + k - 3, b), (47 + k * 1.12, b - h), (47 + k + 3, b)], gold, 46, bevel=1.6)
    c.ball(47, 20, 3, 3.4, Mat('#ff3a3a', glow=True), 52)
    c.limb([(33, 72, 2, 20), (47, 81, 2.4, 22), (61, 72, 2, 20)], gold); c.ball(47, 84, 3.4, 4, Mat('#ff3a3a', glow=True), 26); c.glow(47, 84, 12, '#ff4a3a', .4)
    for ex, l in ((38, True), (54, False)): eye(c, ex, 45, '#e08a2a', left=l, lash=True)
    brow(c, 32, 39, 41, 38, '#2a1418', 1); brow(c, 49, 38, 58, 39, '#2a1418', 1)
    mouth(c, 43, 60, 5, '#6a1420', '#c03444', up=1.6)
    c.glow(90, 6, 54, '#ff7a3a', .14); return c


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); ims = []
    for fn in (inara, velnaris, maevra):
        im = fn().render().crop((PAD, PAD, PAD + N, PAD + N)); im.save(OUT / f'{fn.__name__}.png', optimize=True); ims.append(im)
    if len(sys.argv) > 1:
        s = Image.new('RGB', (N * 3 * 5, N * 5), '#1a1210')
        for i, im in enumerate(ims): b = im.resize((N * 5, N * 5), 0); s.paste(b, (i * N * 5, 0), b)
        s.save(sys.argv[1])
