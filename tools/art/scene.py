"""Godwake scene painter: rooms and vistas on the sprites' pixel grid (412x210, two board units a pixel).

Same volumes and hue-shifted ramps as sculpt.py, lit by placed lights instead of one key,
with textured walls, perspective floors, air, water and light shafts.
"""
import math
import numpy as np
from PIL import Image
from sculpt import Canvas, Mat, BAYER, PAD, _hex, mat

W, H = 412, 210
VOIDM = Mat('#0b0810', dither=0)


def hsh(a, b, s=0):
    n = np.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453
    return n - np.floor(n)


def vn(u, v, s=0):
    a, b = np.floor(u), np.floor(v); f, g = u - a, v - b
    f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
    return (hsh(a, b, s) * (1 - f) + hsh(a + 1, b, s) * f) * (1 - g) + (hsh(a, b + 1, s) * (1 - f) + hsh(a + 1, b + 1, s) * f) * g


def fbm(u, v, s=0, o=4):
    t = 0; a = .5; n = 0
    for i in range(o): t = t + a * vn(u * 2 ** i, v * 2 ** i, s + i * 7); n += a; a *= .5
    return t / n


# ---- surfaces: (u, v) -> height, tone
def blocks(bw=26, bh=13, seed=1, rough=2.2, gap=.24):
    def f(u, v):
        r = np.floor(v / bh); off = (r % 2) * bw / 2 + hsh(r, 3, seed) * bw * .35; c = np.floor((u + off) / bw)
        fu, fv = (u + off) % bw, v % bh; e = np.minimum(np.minimum(fu, bw - fu), np.minimum(fv, bh - fv))
        chip = fbm(u / 5, v / 5, seed + 5, 2); e = e - (chip > .68) * 1.6
        return np.clip(e, 0, 2) * 1.0 + fbm(u / 6, v / 6, seed) * rough + hsh(c, r, seed) * 1.4, (hsh(c, r, seed + 2) - .5) * .20 - (e < .8) * gap + (fbm(u / 40, v / 30, seed + 9) - .5) * .25
    return f


def cobble(s=9, seed=1, dome=2.2):
    def f(u, v):
        a, b = np.floor(u / s), np.floor(v / s); d1 = np.full(u.shape, 9.); d2 = d1.copy(); idn = d1 * 0
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                ca, cb = a + i, b + j; px, py = (ca + .2 + .6 * hsh(ca, cb, seed)) * s, (cb + .2 + .6 * hsh(ca, cb, seed + 3)) * s
                d = np.hypot(u - px, v - py) / s; near = d < d1
                d2 = np.where(near, d1, np.minimum(d2, d)); idn = np.where(near, hsh(ca, cb, seed + 8), idn); d1 = np.where(near, d, d1)
        e = np.clip((d2 - d1) * 4, 0, 1)
        return e * dome + fbm(u / 4, v / 4, seed) * .8, (idn - .5) * .22 - (e < .22) * .26
    return f


def planks(w=9, seed=1, vert=True, nail=True):
    def f(u, v):
        a, b = (u, v) if vert else (v, u); c = np.floor(a / w); q = a % w; off = hsh(c, 1, seed) * 60; seam = ((b + off) % 62) < 1
        g = np.sin(a * 2.1 + fbm(a / 3, b / 26, seed) * 9) * .35
        return np.clip(np.minimum(q, w - q), 0, 1.4) + g, (hsh(c, np.floor((b + off) / 62), seed) - .5) * .24 - (q < .9) * .3 - seam * .25 + g * .1
    return f


def tiles(w=20, h=20, seed=1, alt=.12, gap=.2):
    def f(u, v):
        a, b = np.floor(u / w), np.floor(v / h); fu, fv = u % w, v % h; e = np.minimum(np.minimum(fu, w - fu), np.minimum(fv, h - fv))
        crack = np.abs(fbm(u / 14, v / 14, seed) - .5) < .012
        return np.clip(e, 0, 1.4) + hsh(a, b, seed) * .4, ((a + b) % 2 - .5) * alt + (hsh(a, b, seed + 2) - .5) * .1 - (e < .7) * gap - crack * .2
    return f


def rock(s=22, seed=1, amp=9, strata=0):
    def f(u, v):
        n = fbm(u / s, v / s, seed, 5); r = 1 - np.abs(2 * fbm(u / s * 1.6, v / s * 1.2, seed + 4, 3) - 1)
        st = np.sin((v + n * 18) / 4.5) * strata
        return (n * 1.2 + r * .9) * amp + st, (n - .5) * .35 - (r > .93) * .16
    return f


def marble(s=40, seed=1):
    def f(u, v):
        w = np.abs(np.sin((u + v * .6) / s * 3 + fbm(u / 18, v / 18, seed, 4) * 7)); return fbm(u / 9, v / 9, seed) * .5, (w < .06) * -.16 - (w < .14) * .06 + (fbm(u / 30, v / 30, seed + 2) - .5) * .12
    return f


def earth(s=7, seed=1, amp=3):
    return lambda u, v: (fbm(u / s, v / s, seed, 4) * amp + (hsh(np.floor(u / 2), np.floor(v / 2), seed) > .94) * 1.6, (fbm(u / 26, v / 12, seed + 3) - .5) * .4)


def ribbed(w=14, seed=1, depth=3):
    return lambda u, v: (np.abs(np.sin(u / w * math.pi)) * depth + fbm(u / 5, v / 9, seed) * 1.4, (hsh(np.floor(u / w), 1, seed) - .5) * .1 - (np.abs(np.sin(u / w * math.pi)) < .12) * .25)


class Scene(Canvas):
    def __init__(s, seed=1, hz=152, amb=.20, tint='#5a7088', fog='#1a1a26'):
        super().__init__(W, H, seed)
        z = (s.h, s.w)
        s.hz, s.amb, s.tint, s.fogc = hz, amb, _hex(tint), np.array(_hex(fog), float)
        s.lay = 0; s.air = 0.0; s.at = 0.0
        s.fog = np.zeros(z); s.wz = np.zeros(z); s.flat = np.zeros((*z, 3)); s.isflat = np.zeros(z, bool)
        s.lights, s.rays, s.haze, s.water, s.anim = [], [], [], None, []
        s.vig = .5

    def up(s, n=30): s.lay += n; return s

    def _put(s, mask, z, nx, ny, nz, m, bias=0.0, fade=1.0):
        z = z + s.lay; win = mask & (z > s.z)
        super()._put(mask, z, nx, ny, nz, m, bias, fade)
        s.fog[win] = s.air; s.wz[win] = s.at if np.isscalar(s.at) else s.at[win]; s.isflat[win] = False

    def px(s, x, y, color, a=1.0):
        s.stamps.append((x + s.ox, y + s.oy, _hex(color) if isinstance(color, str) else color, a, s.lay + 29)); return s

    # ---- shapes only touch their own box
    _ARR = ('X', 'Y', 'z', 'n', 'm', 'bias', 'fade', 'fog', 'wz', 'isflat')

    def _box(s, x0, y0, x1, y1, fn):
        a, b = max(0, int(x0) + PAD - 3), min(s.w, int(x1) + PAD + 4); c, d = max(0, int(y0) + PAD - 3), min(s.h, int(y1) + PAD + 4)
        if a >= b or c >= d: return s
        full = {k: getattr(s, k) for k in s._ARR}; at = s.at
        try:
            for k, v in full.items(): setattr(s, k, v[c:d, a:b])
            if not np.isscalar(at): s.at = at[c:d, a:b]
            fn()
        finally:
            for k, v in full.items(): setattr(s, k, v)
            s.at = at
        return s

    def ball(s, cx, cy, rx, ry, *a, **k):
        r = max(rx, ry); return s._box(cx - r, cy - r, cx + r, cy + r, lambda: Canvas.ball(s, cx, cy, rx, ry, *a, **k))

    def limb(s, pts, *a, **k):
        for p, q in zip(pts, pts[1:]): r = max(p[2], q[2]); s._box(min(p[0], q[0]) - r, min(p[1], q[1]) - r, max(p[0], q[0]) + r, max(p[1], q[1]) + r, lambda: Canvas.limb(s, [p, q], *a, **k))
        return s

    def poly(s, pts, *a, **k):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]; return s._box(min(xs), min(ys), max(xs), max(ys), lambda: Canvas.poly(s, pts, *a, **k))

    def robe(s, prof, m, z=0, depth=6, folds=3.0, fold=.45, seed=0, hem=0.0, sway=0.0, **k):
        return s._box(min(p[1] for p in prof) - abs(sway), prof[0][0], max(p[2] for p in prof) + abs(sway), prof[-1][0] + abs(hem) + 1, lambda: Canvas.robe(s, prof, m, z, depth, folds, fold, seed, hem, sway, **k))

    # ---- planes
    def _tex(s, mask, m, tex, u, v, kind, k=.5):
        h, t = tex(u, v); gy, gx = np.gradient(h); o = np.ones_like(h)
        n = (-gx * k, -gy * k, o) if kind == 'wall' else (-gx * k, -o * .9, .42 - gy * k)
        s._put(mask, np.zeros_like(h), *n, m, t)

    def wall(s, m, tex, y0=-PAD, y1=None, x0=-PAD, x1=W + PAD, k=.5, slant=0):
        y1 = s.hz if y1 is None else y1; s.up()
        s._tex((s.Y >= y0) & (s.Y < y1) & (s.X >= x0) & (s.X < x1), m, tex, s.X + slant * s.Y, s.Y, 'wall', k); return s

    def area(s, mask, m, tex, k=.5): s.up(); s._tex(mask, m, tex, s.X, s.Y, 'wall', k); return s

    def floor(s, m, tex, y0=None, k=.45, far=46., zoom=1.0, dark=.20):
        y0 = s.hz if y0 is None else y0; s.up(); d = np.maximum(s.Y - y0, .4) + 9
        dep = far * 14 / d; u = (s.X - W / 2) * (46 / d) * zoom ** -1 * .9; v = dep * 5.2 / zoom
        keep = s.at; s.at = np.clip(s.Y - y0, 0, 80) * 1.5
        h, t = tex(u, v); gy, gx = np.gradient(h); o = np.ones_like(h); near = np.clip((s.Y - y0) / 14, .25, 1)
        s._put(s.Y >= y0, np.zeros_like(h), -gx * k * near, -o * .85, .5 - gy * k * near, m, t * near - dark * np.exp(-(s.Y - y0) / 5)); s.at = keep; return s

    def paint(s, mask, col):
        """Unlit colour: skies, light through glass, lava."""
        s.up(); col = np.broadcast_to(np.array(_hex(col) if isinstance(col, str) else col, float), (*mask.shape, 3))
        s.z[mask] = s.lay; s.flat[mask] = col[mask]; s.isflat[mask] = True; s.m[mask] = s._mid(VOIDM); s.fog[mask] = 0; s.n[mask] = (0, 0, 1); s.bias[mask] = 0; s.wz[mask] = 0; return s

    def sky(s, stops, y1=None, stars=0, clouds=None, cloudy=(20, 90), cs=(46, 12)):
        y1 = s.hz + 4 if y1 is None else y1; t = np.clip(s.Y / y1, 0, 1); ks = np.linspace(0, 1, len(stops)); cols = np.array([_hex(c) for c in stops], float)
        col = np.stack([np.interp(t, ks, cols[:, i]) for i in range(3)], -1)
        if stars:
            st = hsh(np.floor(s.X), np.floor(s.Y), s.seed) > 1 - stars; col = np.where((st & (t < .8))[..., None], col * .4 + np.array([200, 205, 225]) * .6 * hsh(s.X // 1, s.Y // 1, 4)[..., None] + 30, col)
        if clouds:
            n = fbm(s.X / cs[0], s.Y / cs[1], s.seed + 3, 5); b = np.clip(1 - np.abs(s.Y - sum(cloudy) / 2) / ((cloudy[1] - cloudy[0]) / 2 + 12), 0, 1); q = np.clip((n - .5 + b * .12) * 5, 0, 1) * np.minimum(b * 2, 1)
            n2 = fbm((s.X + 5) / cs[0], (s.Y + 4) / cs[1], s.seed + 3, 5); lit = np.clip((n - n2) * 9 + .45, 0, 1)[..., None]
            col = col * (1 - q[..., None]) + (np.array(_hex(clouds[0]), float) * (1 - lit) + np.array(_hex(clouds[1]), float) * lit) * q[..., None]
        return s.paint(s.Y < y1, col)

    def orb(s, x, y, r, c='#e8e0c8', halo=None, a=.6, craters=True):
        d = np.hypot(s.X - x, s.Y - y); base = np.array(_hex(c), float); n = fbm(s.X / 5, s.Y / 5, 3, 3)[..., None] if craters else .5
        s.paint(d <= r, base * (1 - .28 * (n > .55)) if craters else base); s.glow(x, y, r * 4, halo or c, a); return s

    def ridge(s, y, amp, c, seed=1, sc=40, rough=4, x0=-PAD, x1=W + PAD):
        """Distant silhouette of hills."""
        top = y - amp * fbm(s.X / sc, s.X * 0 + 1.5, seed, rough); return s.paint((s.Y > top) & (s.Y < s.hz + 6) & (s.X >= x0) & (s.X < x1), c)

    # ---- light
    def light(s, x, y, z=22, r=95, c='#ffb050', p=.95, flick=None):
        s.lights.append((x, y, z, r, np.array(_hex(c), float) / 255, p))
        if flick: s.anim.append((round(x), round(y), round(r * .55), c, flick))
        return s

    def ray(s, pts, c='#a0c0e0', a=.35): s.rays.append((pts, _hex(c), a)); return s

    def mist(s, y, h, c='#8a9ab0', a=.35, seed=2, sc=46): s.haze.append((y, h, _hex(c), a, seed, sc)); return s

    # ---- render
    def render(s, colors=128):
        HH, WW = s.h, s.w; by = np.tile(BAYER, (HH // 4 + 1, WW // 4 + 1))[:HH, :WW]
        N, z = s.n, s.z; I = np.zeros((HH, WW)) + s.amb * (.72 + .28 * np.clip(-N[..., 1] + .3, 0, 1)); T = np.array(s.tint, float) / 255; T = T / T.max(); C = I[..., None] * T
        for lx, ly, lz, r, c, p in s.lights:
            dx, dy, dz = lx - s.X, ly - s.Y, lz - s.wz; d = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6
            ndl = np.clip((N[..., 0] * dx + N[..., 1] * dy + N[..., 2] * dz) / d * .85 + .15, 0, 1); f = np.clip(1 - (d / (r * 1.9)) ** 2, 0, 1) ** 2 / (1 + (d / r) ** 2 * .9)
            q = p * ndl * f; I += q; C += q[..., None] * c / max(c.max(), .01)
        tint = C / (I[..., None] + 1e-6); tint = tint / (tint @ np.array([.35, .5, .15]))[..., None]
        v = I * (1 + s.bias * 1.6) + s.bias * .10

        def shift(a, dy, dx, fill):
            o = np.full_like(a, fill); o[max(dy, 0):HH + min(dy, 0), max(dx, 0):WW + min(dx, 0)] = a[max(-dy, 0):HH + min(-dy, 0), max(-dx, 0):WW + min(-dx, 0)]; return o
        for k, amt in ((1, .16), (2, .13), (3, .10), (5, .07), (7, .05)): v *= 1 - amt * 1.6 * (shift(z, k, k, -1e9) > z + 2.4 + k * .5)
        lit = (shift(z, 1, 0, 1e9) < z - 2.4) & (I > .3); v += .10 * lit
        crease = np.zeros((HH, WW), bool)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): crease |= shift(z, dy, dx, -1e9) > z + 5
        img = np.zeros((HH, WW, 3))
        for i, m in enumerate(s.mats):
            q = s.m == i
            if not q.any(): continue
            n = len(m.ramp); vv = v[q] + m.amb
            if m.spec: vv = vv + m.spec * .5 * np.clip(I[q] - .35, 0, 1) * (N[q][:, 0] < -.2) * (N[q][:, 1] < .3)
            idx = np.clip(np.floor(np.clip(vv, 0, 1.1) * (n - .35) * .92 + by[q] * .62), 0, n - 1).astype(int); col = m.ramp[idx]
            low = np.clip(vv * 3.2, .30, 1)[:, None]  # below the ramp's floor the dark keeps deepening
            if m.glow: col = m.ramp[np.clip(idx + 3, 0, n - 1)]; low = 1
            else: col = col * (1 - .74 + .74 * tint[q])
            col = col * low; col = np.where(crease[q][:, None], col * .42, col); img[q] = col
        img = np.where(s.isflat[..., None], s.flat + by[..., None] * 9, img)
        fg = np.clip(np.floor(s.fog * 14 + by * .9 + .5) / 14, 0, 1)[..., None]; img = img * (1 - fg) + s.fogc * fg
        for y, h, c, a, sd, sc in s.haze:
            n = fbm(s.X / sc, s.Y / 9, sd, 4); q = np.exp(-((s.Y - y) / h) ** 2) * (.45 + .9 * n) * a; q = np.clip(np.floor(q * 12 + by * .9 + .5) / 12, 0, 1)[..., None]; img = img * (1 - q) + np.array(c, float) * q
        for pts, c, a in s.rays:
            P = np.array(pts, float); ins = np.zeros((HH, WW), bool); j = len(P) - 1
            for i in range(len(P)):
                (xi, yi), (xj, yj) = P[i], P[j]; ins ^= ((yi > s.Y) != (yj > s.Y)) & (s.X < (xj - xi) * (s.Y - yi) / (yj - yi + 1e-9) + xi); j = i
            fall = np.clip(1 - (s.Y - P[:, 1].min()) / (np.ptp(P[:, 1]) + 1e-6), 0, 1) ** .8; q = np.floor(ins * fall * a * 10 + by * .8 + .4) / 10; img = img + np.array(c, float) * np.clip(q, 0, 1)[..., None] * .8
        for x, y, r, c, a in s.glows:
            d = np.hypot(s.X - x, s.Y - y) / r; q = np.floor(np.clip(1 - d, 0, 1) ** 1.6 * 9 + by * .8) / 9; img = img + np.array(c, float) * np.clip(q, 0, 1)[..., None] * a * .7
        for x, y, c, a, top in s.stamps:
            xi, yi = int(math.floor(x)) + PAD, int(math.floor(y)) + PAD
            if a < 1 and 0 <= xi < WW and 0 <= yi < HH and s.z[yi, xi] <= top: img[yi, xi] = img[yi, xi] * (1 - a) + np.array(c) * a
        if s.water:
            y0, c, a, amp = s.water; r0 = int(y0) + PAD; src = img.copy(); c = np.array(_hex(c), float)
            for r in range(r0, HH):
                k = r - r0; w = np.sin(np.arange(WW) * .05 + r * 1.7) * amp * (1 + k * .05); xs = np.clip((np.arange(WW) + w + np.sin(r * 2.3) * amp).astype(int), 0, WW - 1); sr = max(0, r0 - 1 - int(k * 1.35))
                keep = s.z[r] > s.waterlay; m = np.clip(a + k * .006, 0, .92); row = src[sr, xs] * (1 - m) + c * m
                g = (hsh(np.floor(np.arange(WW) / 5 + r * 3.1), np.full(WW, r), 5) > .965) & (r % 2 == 0); row = np.where(g[:, None], row * .6 + np.array([190, 215, 215]) * .28, row); img[r] = np.where(keep[:, None], src[r], row)
        vg = np.hypot((s.X - W / 2) / (W * .62), (s.Y - H * .46) / (H * .78)); img = img * (1 - s.vig * np.clip(vg - .45, 0, 1))[..., None]
        out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)[PAD:PAD + H, PAD:PAD + W], 'RGB')
        px = np.array(out.quantize(colors, method=0, dither=0).convert('RGB'))
        for x, y, c, a, top in s.stamps:
            xi, yi = int(math.floor(x)), int(math.floor(y))
            if a >= 1 and 0 <= xi < W and 0 <= yi < H and s.z[yi + PAD, xi + PAD] <= top: px[yi, xi] = c
        im = Image.fromarray(px, 'RGB'); n = len(np.unique(px.reshape(-1, 3), axis=0)); return im.quantize(min(n, 256), method=0, dither=0) if n > 256 else im.convert('P', palette=Image.ADAPTIVE, colors=256)

    def lake(s, y, c='#0e2a30', a=.45, amp=2): s.water = (y, c, a, amp); s.waterlay = s.lay + 15; s.up(40); return s
