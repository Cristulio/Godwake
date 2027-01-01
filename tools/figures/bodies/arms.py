"""Weapons and shields from Tripo's files, ready for a hand. python tools/figures/bodies/arms.py [name ...]

art/arms/<name>.npz: points, faces and colors. A weapon lies as the ones in staff.py do: along x, its top towards -x, its edge towards -y and the hand at 0, in the same lengths.
A shield stands with its height in z, its front towards -y and the arm at 0. Runs with styles/.cut."""
import os, pathlib, sys
import numpy as np
from PIL import Image
from surface import even, skin
HERE = pathlib.Path(__file__).resolve().parent; WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', HERE.parents[4] / 'godwake-rework-2026-12/styles')); sys.path.insert(0, str(WORK / 'tripo'))
from glb import Glb
from rig import finer
OUT = WORK.parent / 'workspace/bl/art/arms'
# How long, in staff.py's lengths, and where the hand holds it, from the bottom. Those drawn with the handle up are turned over.
DOWN = {'longsword', 'greatsword', 'dagger', 'ritual-dagger', 'lute'}
ARMS = {'longsword': (8.9, .13), 'greatsword': (11.3, .2), 'scimitar': (9.2, .13), 'rapier': (10, .13), 'dagger': (4.4, .2), 'ritual-dagger': (4.6, .2), 'cleaver': (5.4, .17), 'battleaxe': (9, .2), 'greataxe': (11, .28), 'headsman-axe': (12.5, .27), 'pickaxe-war': (9, .2), 'warhammer': (8.2, .22), 'maul': (11.5, .3),
        'mace': (7, .2), 'morningstar': (7.4, .2), 'club': (7.8, .2), 'spear': (15.9, .48), 'trident': (15.9, .48), 'halberd': (16.5, .45), 'glaive': (16.5, .45), 'scythe': (14.5, .42), 'wizard-staff': (14, .62), 'druid-staff': (14, .62), 'bone-staff': (12.5, .68), 'gold-scepter': (8.4, .25), 'crossbow': (7.4, .24), 'lute': (9.5, .24)}
CUTS = {'scimitar', 'cleaver', 'battleaxe', 'greataxe', 'headsman-axe', 'pickaxe-war', 'halberd', 'glaive'}  # Their edge is the side that leads the blow, towards -y.
HEADS = {'battleaxe', 'greataxe', 'headsman-axe', 'pickaxe-war', 'warhammer', 'maul'}
SHIELDS = {'round-shield': .95, 'kite-shield': 1.25, 'tower-shield': 1.35}


def arm(name):
    g = Glb(WORK / f'tripo/models/{name}.glb'); f, v, uv = finer(*finer(g.f, g.v, g.uv)); t = np.asarray(g.paint().resize((1024, 1024), Image.LANCZOS)).astype(float) / 255; c = t[np.clip((uv[:, 1] * 1024).astype(int), 0, 1023), np.clip((uv[:, 0] * 1024).astype(int), 0, 1023)]; x, y, z = v.T
    if name in SHIELDS: p, long, cells = np.stack([-z, -x, y], 1), SHIELDS[name], 130
    else: long, hold = ARMS[name]; p, cells = np.stack([-z, y, x] if name == 'crossbow' else [x, z, -y] if name in DOWN else [-x, z, y], 1), int(70 + long * 9)
    p = p - (p.min(0) + p.max(0)) / 2; p, c, f = even(p, c, f, cells * 2); f = skin(p, f); used, f = np.unique(f, return_inverse=True); p, c, f = even(p[used], c[used], f.reshape(-1, 3), cells); h = np.ptp(p[:, 2]); k = long / h
    if name in SHIELDS: q = p * k
    else:  # Around the middle of the handle, which isn't the middle of the blade.
        up = (p[:, 2] - p[:, 2].min()) / h; grip = np.abs(up - hold) < .04; p[:, :2] -= (p[grip, :2].min(0) + p[grip, :2].max(0)) / 2; q = np.stack([-(up - hold) * long, p[:, 1] * k, p[:, 0] * k], 1)
        if name == 'crossbow': q = np.stack([q[:, 0], p[:, 0] * k, p[:, 1] * k], 1)
    if name in HEADS:  # The pictures have handles as thick as a wrist, and a giant's becomes a trunk.
        q[:, 1:] *= (.6 + .4 * np.clip((up - .58) / .1, 0, 1))[:, None]
    if name in CUTS: q = q * [1, -1, -1]
    # Out is out: the turns above may have mirrored the faces.
    a, b, d = q[f[:, 0]], q[f[:, 1]], q[f[:, 2]]
    if (a * np.cross(b, d)).sum() < 0: f = f[:, ::-1]
    np.savez_compressed(OUT / f'{name}.npz', v=q.astype('float32'), f=f.astype('int32'), color=np.clip(c, 0, 1).astype('float32')); print(f'{name}: {len(q)} points, {len(f)} faces, from {q.min(0).round(2)} to {q.max(0).round(2)}', flush=True)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for n in sys.argv[1:] or [*ARMS, *SHIELDS]: arm(n)
