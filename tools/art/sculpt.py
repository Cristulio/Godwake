"""Godwake sprite sculptor.

A creature is described as volumes (balls, limbs, plates, robes) made of materials.
The canvas keeps depth and normals per pixel, lights everything with one amber key
from the upper left and a cool fill from the right, then quantises to short
hue-shifted ramps with a little ordered dither and a warm-black outline.
Coordinates are sprite pixels, y grows downward, z grows toward the viewer.
"""
import math
import numpy as np
from PIL import Image

KEY = np.array([-0.52, -0.62, 0.59]); KEY /= np.linalg.norm(KEY)
OUTLINE = (16, 9, 11)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 - 0.47


def _hex(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _to_lch(rgb):
    c = np.array(rgb, float) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    l = np.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2])
    m = np.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2])
    s = np.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2])
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    b = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(a, b), math.degrees(math.atan2(b, a)) % 360


def _from_lch(L, C, h):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    c = np.array([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
                  -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
                  -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s])
    c = np.clip(c, 0, 1)
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    return tuple(int(round(x * 255)) for x in np.clip(c, 0, 1))


def _hue_toward(h, target, amt):
    d = ((target - h + 540) % 360) - 180
    return (h + d * amt) % 360


def ramp(base, n=7, span=1.0):
    """Dark to light. Shadows drift to cool violet, lights to amber."""
    L, C, h = _to_lch(_hex(base) if isinstance(base, str) else base)
    out = []
    mid = 3
    for i in range(n):
        if i <= mid:
            t = i / mid
            l = L * (0.34 + 0.66 * t ** 0.92)
            c = C * (0.72 + 0.28 * t)
            hh = _hue_toward(h, 292, 0.30 * (1 - t))
            c = max(c, 0.012 * (1 - t) + 0.008)
        else:
            t = (i - mid) / (n - 1 - mid)
            l = L + (min(0.97, L + (0.27 if span <= 1 else 0.40) * span) - L) * t
            c = C * (1 - 0.16 * t) + 0.018 * t
            hh = _hue_toward(h, 78, 0.24 * t)
        out.append(_from_lch(l, c, hh))
    return out


class Mat:
    def __init__(self, base, spec=0.0, gloss=14, dither=0.25, tex=None, amb=0.0, ramp_=None, span=1.0, glow=False):
        self.ramp = np.array(ramp_ or ramp(base, span=span), float)
        self.spec, self.gloss, self.dither, self.tex, self.amb, self.glow = spec, gloss, dither, tex, amb, glow


# Shared materials. Creatures may add their own.
M = dict(
    steel=Mat('#76839a', spec=0.75, gloss=18, dither=0.25, span=1.15),
    darksteel=Mat('#4b5468', spec=0.6, gloss=16, dither=0.25),
    iron=Mat('#5d5a5e', spec=0.4, gloss=10, dither=0.4),
    rust=Mat('#7a4a30', spec=0.2, gloss=8, dither=0.8, tex='grit'),
    gold=Mat('#c08a2c', spec=0.8, gloss=16, dither=0.25, span=1.1),
    bronze=Mat('#8f6231', spec=0.55, gloss=12, dither=0.35),
    leather=Mat('#6d4427', spec=0.12, gloss=6, dither=0.6),
    darkleather=Mat('#43291e', spec=0.12, gloss=6, dither=0.6),
    wood=Mat('#6b4426', dither=0.6, tex='grain'),
    darkwood=Mat('#452c20', dither=0.6, tex='grain'),
    bone=Mat('#c9b58c', spec=0.1, gloss=6, dither=0.5),
    oldbone=Mat('#9c8a68', spec=0.05, dither=0.7, tex='grit'),
    skin=Mat('#c48a62', dither=0.45),
    paleskin=Mat('#c9b0a0', dither=0.45),
    dead=Mat('#7d8a76', dither=0.7, tex='grit'),
    linen=Mat('#b7a786', dither=0.22),
    white=Mat('#c4bcb4', dither=0.22),
    black=Mat('#2c2632', dither=0.22),
    red=Mat('#a02428', dither=0.22),
    blood=Mat('#7a1a20', spec=0.35, gloss=12, dither=0.4),
    teal=Mat('#2f6e6a', dither=0.22),
    violet=Mat('#5a3f8c', dither=0.22),
    navy=Mat('#2f3f72', dither=0.22),
    green=Mat('#4b6b33', dither=0.22),
    moss=Mat('#56682f', dither=0.9, tex='grit'),
    fur=Mat('#7a5230', dither=0.8, tex='fur'),
    stone=Mat('#77716c', dither=0.8, tex='grit'),
    grass=Mat('#6b7a2e', dither=0.6),
)


def mat(m):
    return m if isinstance(m, Mat) else M[m]


def _noise(x, y, seed=0):
    n = np.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
    return n - np.floor(n)


PAD = 44


class Canvas:
    def __init__(self, w, h, seed=1):
        self.cw, self.ch, self.seed = w, h, seed
        w, h = w + 2 * PAD, h + 2 * PAD  # poses may reach past the nominal box; sheet() crops
        self.w, self.h = w, h
        self.z = np.full((h, w), -1e9)
        self.n = np.zeros((h, w, 3)); self.n[..., 2] = 1
        self.m = np.full((h, w), -1, int)
        self.bias = np.zeros((h, w))
        self.fade = np.ones((h, w))
        self.mats, self._mi = [], {}
        self.stamps, self.glows = [], []
        ys, xs = np.mgrid[0:h, 0:w]
        self.X, self.Y = xs + 0.5 - PAD, ys + 0.5 - PAD
        self.ox = self.oy = 0.0  # global offset, used by poses

    def _mid(self, m):
        m = mat(m)
        if id(m) not in self._mi:
            self._mi[id(m)] = len(self.mats); self.mats.append(m)
        return self._mi[id(m)]

    def _put(self, mask, z, nx, ny, nz, m, bias=0.0, fade=1.0):
        ln = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9
        win = mask & (z > self.z)
        self.z[win] = z[win]
        self.n[..., 0][win] = (nx / ln)[win]; self.n[..., 1][win] = (ny / ln)[win]; self.n[..., 2][win] = (nz / ln)[win]
        self.m[win] = self._mid(m)
        self.bias[win] = bias if np.isscalar(bias) else bias[win]
        self.fade[win] = fade if np.isscalar(fade) else fade[win]

    # ---- volumes ----
    def ball(self, cx, cy, rx, ry, m, z=0, rz=None, rot=0, bias=0.0, cut=None):
        cx += self.ox; cy += self.oy
        rz = rz if rz is not None else min(rx, ry)
        c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        dx, dy = self.X - cx, self.Y - cy
        u, v = (dx * c + dy * s) / rx, (-dx * s + dy * c) / ry
        r2 = u * u + v * v
        mask = r2 <= 1
        if cut is not None:
            mask &= cut(self.X - self.ox, self.Y - self.oy)
        h = np.sqrt(np.clip(1 - r2, 0, 1))
        nu, nv = u / rx, v / ry
        self._put(mask, z + rz * h, (nu * c - nv * s), (nu * s + nv * c), h / rz, m, bias)
        return self

    def limb(self, pts, m, bias=0.0, flat=1.0):
        """Tapered capsule chain. pts: (x, y, r[, z])."""
        P = [(p[0] + self.ox, p[1] + self.oy, p[2], p[3] if len(p) > 3 else 0) for p in pts]
        for (x0, y0, r0, z0), (x1, y1, r1, z1) in zip(P, P[1:]):
            vx, vy = x1 - x0, y1 - y0
            L2 = vx * vx + vy * vy + 1e-9
            t = np.clip(((self.X - x0) * vx + (self.Y - y0) * vy) / L2, 0, 1)
            r = r0 + (r1 - r0) * t
            dx, dy = self.X - (x0 + vx * t), self.Y - (y0 + vy * t)
            d2 = (dx * dx + dy * dy) / (r * r + 1e-9)
            h = np.sqrt(np.clip(1 - d2, 0, 1))
            self._put(d2 <= 1, z0 + (z1 - z0) * t + r * h * flat, dx / (r + 1e-9), dy / (r + 1e-9), h + 0.05, m, bias)
        return self

    def poly(self, pts, m, z=0, bevel=1.6, tilt=(0, 0), bias=0.0, dome=0.0):
        """Flat plate with bevelled rim. tilt leans the face, dome rounds it."""
        P = np.array([(x + self.ox, y + self.oy) for x, y in pts], float)
        n = len(P)
        inside = np.zeros_like(self.X, bool)
        best = np.full_like(self.X, 1e9); bx = np.zeros_like(best); by = np.zeros_like(best)
        area = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n))
        sg = 1 if area > 0 else -1
        j = n - 1
        for i in range(n):
            (xi, yi), (xj, yj) = P[i], P[j]
            c = ((yi > self.Y) != (yj > self.Y))
            with np.errstate(divide='ignore', invalid='ignore'):
                xcross = (xj - xi) * (self.Y - yi) / (yj - yi + 1e-12) + xi
            inside ^= c & (self.X < xcross)
            ex, ey = xi - xj, yi - yj
            L2 = ex * ex + ey * ey + 1e-9
            t = np.clip(((self.X - xj) * ex + (self.Y - yj) * ey) / L2, 0, 1)
            d = np.hypot(self.X - (xj + ex * t), self.Y - (yj + ey * t))
            L = math.sqrt(L2)
            near = d < best
            best = np.where(near, d, best)
            bx = np.where(near, sg * ey / L, bx); by = np.where(near, -sg * ex / L, by)
            j = i
        k = np.clip(1 - best / max(bevel, 1e-6), 0, 1)
        nx, ny = bx * k * 0.9 + tilt[0], by * k * 0.9 + tilt[1]
        zz = z - k * 0.6
        if dome:
            c0 = P.mean(0); hw = np.abs(P - c0).max(0) + 1e-6
            u, v = (self.X - c0[0]) / hw[0], (self.Y - c0[1]) / hw[1]
            nx = nx + u * dome; ny = ny + v * dome * 0.6
            zz = zz + 3 * dome * (1 - np.clip(u * u + v * v, 0, 1))
        self._put(inside, zz * np.ones_like(self.X), nx, ny, np.ones_like(self.X), m, bias)
        return self

    def robe(self, prof, m, z=0, depth=6, folds=3.0, fold=0.45, seed=0, hem=0.0, sway=0.0, bias=0.0, fade=None):
        """Hanging cloth. prof: (y, left, right) rows, top to bottom."""
        ys = np.array([p[0] for p in prof], float) + self.oy
        yl = self.Y
        L = np.interp(yl, ys, [p[1] for p in prof]) + self.ox
        R = np.interp(yl, ys, [p[2] for p in prof]) + self.ox
        tt = np.clip((yl - ys[0]) / (ys[-1] - ys[0] + 1e-9), 0, 1)
        L = L + sway * tt ** 2; R = R + sway * tt ** 2
        c, hw = (L + R) / 2, np.maximum((R - L) / 2, 0.5)
        u = (self.X - c) / hw
        bottom = ys[-1] + (np.sin(u * folds * math.pi * 1.3 + seed) * hem if hem else 0)
        mask = (np.abs(u) <= 1) & (yl >= ys[0]) & (yl <= bottom)
        h = np.sqrt(np.clip(1 - u * u, 0, 1))
        amp = fold * (0.25 + 0.75 * tt)
        ph = u * folds * math.pi + seed
        nx = u * 0.95 + np.cos(ph) * amp
        f = 1.0 if fade is None else np.clip((fade[1] + self.oy - yl) / (fade[1] - fade[0]), 0, 1)
        self._put(mask, z + depth * h + np.sin(ph) * amp, nx, np.full_like(u, -0.12), h * 0.9 + 0.12, m, bias, f)
        return self

    # ---- flat marks, drawn after lighting ----
    def px(self, x, y, color, a=1.0):
        self.stamps.append((x + self.ox, y + self.oy, _hex(color) if isinstance(color, str) else color, a)); return self

    def row(self, x, y, s, pal, a=1.0):
        """Stamp a row of characters using a palette dict; space or '.' skips."""
        for i, ch in enumerate(s):
            if ch in pal: self.px(x + i, y, pal[ch], a)
        return self

    def art(self, x, y, rows, pal, flip=False):
        for j, r in enumerate(rows):
            self.row(x, y + j, r[::-1] if flip else r, pal)
        return self

    def line(self, x0, y0, x1, y1, color, a=1.0):
        n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for i in range(n + 1):
            self.px(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), color, a)
        return self

    def glow(self, x, y, r, color, a=0.5):
        self.glows.append((x + self.ox, y + self.oy, r, _hex(color) if isinstance(color, str) else color, a)); return self

    # ---- lighting ----
    def render(self, outline=True, shade=0.0, ink=OUTLINE):
        H, W = self.h, self.w
        solid = self.m >= 0
        N = self.n
        diff = np.clip((N * KEY).sum(-1), 0, 1)
        hv = KEY + np.array([0, 0, 1]); hv /= np.linalg.norm(hv)
        sp = np.clip((N * hv).sum(-1), 0, 1)
        X, Y = (self.X + PAD).astype(int), (self.Y + PAD).astype(int)
        v = 0.08 + 0.60 * diff ** 1.15 + 0.10 * np.clip(-N[..., 1], 0, 1) + self.bias + shade
        z = self.z

        def shift(a, dy, dx, fill):
            o = np.full_like(a, fill); 
            o[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = a[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]
            return o
        for k, amt in ((1, 0.10), (2, 0.10), (3, 0.07)):
            v -= amt * (solid & (shift(z, k, k, -1e9) > z + 2.2 + k * 0.6))
        tex = np.zeros((H, W)); spec = np.zeros((H, W)); dith = np.zeros((H, W))
        for i, m in enumerate(self.mats):
            q = self.m == i
            if not q.any(): continue
            dith[q] = m.dither
            v[q] += m.amb
            if m.spec: spec[q] = m.spec * sp[q] ** m.gloss
            if m.tex == 'grit': tex[q] = (_noise(X, Y, self.seed)[q] - 0.5) * 0.24
            elif m.tex == 'fur':
                f = np.sin((X * 0.9 + Y * 0.35 + _noise(X // 2, Y // 3, self.seed) * 4) * 1.7)
                tex[q] = f[q] * 0.13
            elif m.tex == 'grain': tex[q] = (np.sin(X * 1.9 + np.sin(Y * 0.35) * 1.4)[q]) * 0.09
            elif m.tex == 'scale':
                s = ((X + (Y // 2 % 2) * 2) % 4 == 0) | (Y % 2 == 0) & ((X + (Y // 2 % 2) * 2) % 4 == 1)
                tex[q] = np.where(s, -0.13, 0.04)[q]
            elif m.tex == 'chain': tex[q] = np.where((X + Y) % 2 == 0, 0.10, -0.10)[q]
            elif m.tex == 'lava':
                c = np.abs(np.sin(X * 0.55 + np.sin(Y * 0.6 + self.seed) * 1.6) + np.sin(Y * 0.5 + X * 0.21 + self.seed))
                tex[q] = np.where(c < 0.26, 9.0, 0.0)[q]
        v = v + tex * (tex < 5) + spec
        up, lf = shift(solid, 1, 0, False), shift(solid, 0, 1, False)
        rt, dn = shift(solid, 0, -1, False), shift(solid, -1, 0, False)
        lit = solid & (~up | ~lf) & (diff > 0.35)
        v = v + 0.13 * lit
        crease = np.zeros((H, W), bool)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nb = shift(z, dy, dx, -1e9)
            crease |= solid & (nb > z + 3.4)
        img = np.zeros((H, W, 4))
        for i, m in enumerate(self.mats):
            q = self.m == i
            if not q.any(): continue
            n = len(m.ramp)
            lv = v[q] * (n - 0.35) + (np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W][q]) * dith[q]
            idx = np.clip(np.floor(lv), 0, n - 1).astype(int)
            idx = np.where(crease[q], np.minimum(idx, 0), idx)
            col = m.ramp[idx].copy()
            if m.tex == 'lava':
                hot = tex[q] > 5
                col[hot] = np.where(diff[q][hot][:, None] > 0.45, (255, 196, 92), (232, 98, 32))
            if m.glow: col = m.ramp[np.clip(idx + 2, 0, n - 1)]
            img[q, :3] = col
            img[q, 3] = 255
        # cool light on the far edge keeps dark shapes off dark walls
        rim = solid & ~rt & (v < 0.62) & ~crease
        img[rim, :3] = img[rim, :3] * 0.58 + np.array([86, 132, 148]) * 0.42
        if (self.fade < 1).any():
            th = np.tile(BAYER + 0.5, (H // 4 + 1, W // 4 + 1))[:H, :W]
            img[solid & (self.fade < th), 3] = 0
            solid = img[..., 3] > 0
        if outline:
            s = solid
            edge = ~s & (shift(s, 1, 0, False) | shift(s, -1, 0, False) | shift(s, 0, 1, False) | shift(s, 0, -1, False))
            if (self.fade < 1).any():
                near = shift(self.fade, 1, 0, 1) * shift(self.fade, -1, 0, 1)
                edge &= near > 0.85
            img[edge, :3] = ink; img[edge, 3] = 255
        for x, y, c, a in self.stamps:
            xi, yi = int(math.floor(x)) + PAD, int(math.floor(y)) + PAD
            if 0 <= xi < W and 0 <= yi < H:
                if a >= 1: img[yi, xi] = (*c, 255)
                else:
                    img[yi, xi, :3] = img[yi, xi, :3] * (1 - a) + np.array(c) * a
                    img[yi, xi, 3] = max(img[yi, xi, 3], a * 255)
        for x, y, r, c, a in self.glows:
            d = np.hypot(self.X - x, self.Y - y) / r
            q = np.floor(np.clip(1 - d, 0, 1) * 4 + (np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]) * 0.6) / 4
            k = (np.clip(q, 0, 1) * a)[..., None]
            c = np.array(c, float)
            al = img[..., 3:4] / 255
            lit_ = np.clip(img[..., :3] + c * k * 0.75, 0, 255)
            img[..., :3] = np.where(al > 0, lit_, c)
            img[..., 3:4] = np.where(al > 0, img[..., 3:4], k * 150)
        out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGBA')
        out.info.update(cw=self.cw, ch=self.ch, face=getattr(self, 'face', None))
        return out


def crop_box(frames):
    """Shared crop for every pose, cut at the ground line."""
    ground = PAD + frames[0].info['ch'] - 1
    b = [f.getbbox() for f in frames]
    return min(q[0] for q in b), min(q[1] for q in b), max(q[2] for q in b), ground


def sheet(frames):
    x0, y0, x1, y1 = crop_box(frames)
    w, h = x1 - x0, y1 - y0
    s = Image.new('RGBA', (w * len(frames), h))
    for i, f in enumerate(frames): s.paste(f.crop((x0, y0, x1, y1)), (i * w, 0))
    return s
