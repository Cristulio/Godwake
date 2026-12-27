"""python tools/art/logo.py: the GODWAKE wordmark, cut in gold with the wheel for its O, and the favicon."""
import sys, math, pathlib
sys.path.insert(0, 'tools/art')
from sculpt import *
from PIL import Image
W, H, T, S = 324, 66, 9, 10.5
c = Canvas(W, H, 5); X, Y = c.X, c.Y; top, bot = T, T + 46; mid = (top + bot) / 2
slab = lambda x0, x1, y0=top, y1=bot: (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)
flare = lambda x0, x1: slab(x0, x1) | (slab(x0 - 3, x1 + 3) & ((Y < top + 3.4 - np.abs(X - (x0 + x1) / 2) * .0) | (Y > bot - 3.4)))
diag = lambda xa, xb, w, y0=top, y1=bot: (np.abs(X - (xa + (xb - xa) * (Y - y0) / (y1 - y0))) < w / 2) & (Y >= y0) & (Y < y1)
ell = lambda cx, rx, ry: ((X - cx) / rx) ** 2 + ((Y - mid) / ry) ** 2


def G(x): r = (ell(x + 20, 20, 24) < 1) & (ell(x + 21, 10, 15.6) > 1); cut = (X > x + 24) & (Y > mid - 9) & (Y < mid + 1); return (r & ~cut) | slab(x + 22, x + 40, mid, mid + 6.6) | slab(x + 30.4, x + 40, mid, bot - 3)
def D(x): return flare(x, x + S) | ((ell(x + 9, 28, 23) < 1) & (ell(x + 9, 17.4, 15.4) > 1) & (X > x + 6))
def Wl(x): return diag(x + 6, x + 17, 10.4) | diag(x + 28, x + 17, 7.6) | diag(x + 27, x + 39, 10.4) | diag(x + 51, x + 39, 7.6) | slab(x - 2, x + 14, top, top + 3.4) | slab(x + 44, x + 57, top, top + 3.4)
def A(x): return diag(x + 20, x + 6, 7.6) | diag(x + 20, x + 35, 11) | slab(x + 9, x + 30, bot - 17, bot - 11.4) | slab(x - 1, x + 13, bot - 3.4) | slab(x + 27, x + 42, bot - 3.4)
def K(x): return flare(x, x + S) | diag(x + 34, x + 10, 9, top, mid + 4) | diag(x + 14, x + 36, 11, mid - 5, bot) | slab(x + 26, x + 41, top, top + 3.4) | slab(x + 28, x + 43, bot - 3.4)
def E(x): return flare(x, x + S) | slab(x, x + 30, top, top + 7) | slab(x, x + 30, bot - 7, bot) | slab(x, x + 24, mid - 3.6, mid + 3.4) | (slab(x + 25, x + 30, top, top + 12)) | slab(x + 25, x + 30, bot - 12, bot) | slab(x + 20, x + 24, mid - 7, mid + 7)


def height(m, b):
    d = np.zeros(m.shape); cur = m.copy()
    for i in range(int(b)):
        d += cur; n = cur.copy()
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)): n &= np.roll(cur, s, ax)
        cur = n
    for _ in range(1): d = (d * 2 + sum(np.roll(d, s, a) for a in (0, 1) for s in (-1, 1))) / 6 * m
    return d


def cut(m, mt, z=0):
    h = height(m, 5); gy, gx = np.gradient(h); c._put(m, z + h, -gx * .9, -gy * .9, 0 * gx + .75, mt, (np.clip((Y - mid) / 46, -.5, .5)) * -.18)


GOLD = Mat('#c08a34', spec=.9, gloss=18, dither=.25, span=1.15)
LAY = [(G, 4), (D, 102), (Wl, 143), (A, 198), (K, 243), (E, 290)]
for fn, x in LAY: cut(fn(x), GOLD)
ox = 73; d = np.hypot(X - ox, Y - mid); a = np.arctan2(Y - mid, X - ox)
c._put(np.abs(d - 18.6) < 4, 3 * np.sqrt(np.clip(1 - ((d - 18.6) / 4) ** 2, 0, 1)), (X - ox) / d * (d - 18.6) / 4, (Y - mid) / d * (d - 18.6) / 4, 0 * d + .6, GOLD)
c._put((d > 21) & (d < 26) & ((a * 16 / math.pi) % 2 < 1), 0 * d + 1, (X - ox) / d * .3, (Y - mid) / d * .3, 0 * d + 1, GOLD)
for i in range(8): t = i * math.pi / 4 + .2; c.limb([(ox + 9 * math.cos(t), mid + 9 * math.sin(t), 1.7, 0), (ox + 17 * math.cos(t), mid + 17 * math.sin(t), 1.4, 0)], GOLD)
c.poly([(ox - 13, mid), (ox - 6, mid - 6), (ox, mid - 7.6), (ox + 6, mid - 6), (ox + 13, mid), (ox + 6, mid + 6), (ox, mid + 7.6), (ox - 6, mid + 6)], GOLD, 5, bevel=2); c.poly([(ox - 9.6, mid), (ox - 4, mid - 4.4), (ox, mid - 5.2), (ox + 4, mid - 4.4), (ox + 9.6, mid), (ox + 4, mid + 4.4), (ox, mid + 5.2), (ox - 4, mid + 4.4)], Mat('#2a0c08', dither=0), 9, bevel=.3); c.ball(ox, mid, 4.4, 4.6, Mat('#f07a1e', dither=.3), 10); c.ball(ox, mid, 1.3, 3.6, Mat('#1a0806', dither=0), 16); c.px(ox - 2, mid - 2, '#fff0c0')

if __name__ == '__main__':
    im = c.render(outline=True); im = im.crop(im.getbbox()); out = pathlib.Path('src/assets/ui'); out.mkdir(parents=True, exist_ok=True); im.quantize(128, method=2, dither=0).save(out / 'logo.png', optimize=True); print(im.size)
    from icons import draw
    f = draw('intel'); f.resize((96, 96), 0).save('public/favicon.png')
    if len(sys.argv) > 1: bg = Image.new('RGBA', im.size, (40, 28, 40, 255)); bg.alpha_composite(im); bg.resize((im.width * 4, im.height * 4), 0).convert('RGB').save(sys.argv[1])
