"""Brings the big renders down to art pixels: one color, one direction and one distance per pixel."""
import glob, json, pathlib
import numpy as np
from PIL import Image

from book import load

DATA = load(pathlib.Path(__file__).parent / 'figures.json')
SIDE, SS = DATA['side'], DATA['ss']


def read(path, bits=8):
    a = np.asarray(Image.open(path))
    return a.astype(np.float32) / (255 if a.dtype == np.uint8 else 65535)


def small(folder, piece, move, k):
    """color (0-255), direction (-1..1), distance (0 near, 1 far) and the mask, one of each per art pixel."""
    path = lambda name: glob.glob(f'{folder}/{piece}_{move}_{k:02d}_{name}_*.png')[0]
    c, way, far = read(path('color')), read(path('way')), read(path('far'))
    if far.ndim == 3: far = far[..., 0]
    side = len(c) // SS; cell = lambda a: a.reshape(side, SS, side, SS, -1)
    cover = c[..., 3]; share = cell(cover).mean((1, 3))[..., 0]; mask = share >= .3
    # A bowstring covers a tenth of its pixels. What is the most of its row, with nothing solid at its sides, is a line and stays.
    left, right = np.roll(share, 1, 1), np.roll(share, -1, 1); mask |= (share > .08) & (share >= left) & (share > right) & (left < .3) & (right < .3)
    w = np.maximum(cell(cover).sum((1, 3)), 1e-6)
    color = cell(c[..., :3] * cover[..., None]).sum((1, 3)) / w * 255
    d = cell((way[..., :3] * 2 - 1) * cover[..., None]).sum((1, 3)); d /= np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-6)
    dist = np.where(mask, cell(np.where(cover > .5, far, 1)).min((1, 3))[..., 0], 1)
    return color, d, dist, mask


def join(parts):
    """The nearest part wins each pixel."""
    side = len(parts[0][3]); color = np.zeros((side, side, 3)); way = np.zeros((side, side, 3)); dist = np.full((side, side), 2.); mask = np.zeros((side, side), bool)
    for c, w, d, m in parts:
        near = m & (d < dist); color[near] = c[near]; way[near] = w[near]; dist[near] = d[near]; mask |= m
    return color, way, dist, mask
