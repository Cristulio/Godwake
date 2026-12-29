"""Keeps one clean half of a drawing and mirrors it. mirror.py <in> <out> [left|right]"""
import sys
import numpy as np
from PIL import Image, ImageFilter
a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float); h, w, _ = a.shape; keep = sys.argv[3] if len(sys.argv) > 3 else "left"
top = a[int(h * .08):int(h * .3)]; best = min(range(int(w * .42), int(w * .58)), key=lambda x: np.abs(top[:, x - 90:x] - top[:, x:x + 90][:, ::-1]).mean())
half = a[:, :best] if keep == "left" else a[:, best:][:, ::-1]; whole = np.concatenate([half, half[:, ::-1]], 1); n = whole.shape[1]
out = np.empty((h, w, 3)); out[:] = np.repeat(a[:, 4:12].mean(1)[:, None], w, 1); s = (w - n) // 2
if s >= 0: out[:, s:s + n] = whole
else: out = whole[:, -s:-s + w]
Image.fromarray(np.clip(out, 0, 255).astype("uint8")).save(sys.argv[2]); print("axis", best, "of", w)
