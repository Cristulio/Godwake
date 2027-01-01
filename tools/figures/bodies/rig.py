"""Puts a body that comes with its own skeleton (Mixamo's joints and weights, as Tripo gives them) on the game's. python tools/figures/bodies/rig.py <name> ... [--cells 240]

Reads styles/tripo/models/<name>.glb. What a body needs beyond that is in landmarks.json: "nod", "girth", "bighead", "bones" and "smooth", as in `fit.py`.
art/bodies/<name>.npz: points, faces, colors, bones and weights, in the skeleton's own space. Runs with styles/.cut."""
import json, os, pathlib, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from surface import align, even, own_arms, skin, whole
HERE = pathlib.Path(__file__).resolve().parent; WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', HERE.parents[4] / 'godwake-rework-2026-12/styles')); sys.path.insert(0, str(WORK / 'tripo'))
from glb import Glb

# Which of the game's bones does the work of each of Mixamo's.
TAKES = {'Hips': {'Hip': 1}, 'Spine': {'Hip': .5, 'Back': .5}, 'Spine1': {'Back': 1}, 'Spine2': {'Back': 1}, 'Neck': {'Back': .5, 'Head': .5}, 'Head': {'Head': 1}, 'HeadTop_End': {'Head': 1}}
for s in ('Left', 'Right'):
    TAKES.update({f'{s}Shoulder': {'Back': 1}, f'{s}Arm': {f'Upperarm.{s}': 1}, f'{s}ForeArm': {f'Forearm.{s}': 1}, f'{s}Hand': {f'Hand.{s}': 1}, f'{s}UpLeg': {f'Thigh.{s}': 1}, f'{s}Leg': {f'Shin.{s}': 1}, f'{s}Foot': {f'Foot.{s}': 1}, f'{s}ToeBase': {f'Toes.{s}': 1}, f'{s}Toe_End': {f'Toes.{s}': 1}})
    TAKES.update({f'{s}Hand{finger}{i}': {f'Hand.{s}' if finger == 'Thumb' else f'Fingers{1 if i == 1 else 2}.{s}': 1} for finger in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky') for i in range(1, 5)})
turn = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)  # The file has its height in y and looks along +z.


def finer(f, *points):
    """Every triangle in four, so the picture on them isn't lost when it becomes one color per point."""
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, back = np.unique(e, axis=0, return_inverse=True); n = len(points[0]); ab, bc, ca = (back.ravel() + n).reshape(3, -1); a, b, c = f.T
    return (np.concatenate([np.stack(t, 1) for t in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))]), *[np.concatenate([p, p[u].mean(1)]) for p in points])


def rig(job):
    name, cells = job; marks = json.loads((HERE / 'landmarks.json').read_text()).get(name, {}); B = json.loads((HERE / marks.get('bones', 'bones.json')).read_text())
    g = Glb(WORK / f'tripo/models/{name}.glb'); bind = g.get(g.skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float); bones = [b.split(':')[-1] for b in g.bones]; M = {b: turn(np.linalg.inv(m)[:3, 3]) for b, m in zip(bones, bind)}
    pairs = {'Head': ('Head', 'HeadTop_End')}
    for s in ('Left', 'Right'): pairs.update({f'Upperarm.{s}': (f'{s}Arm', f'{s}ForeArm'), f'Forearm.{s}': (f'{s}ForeArm', f'{s}Hand'), f'Hand.{s}': (f'{s}Hand', f'{s}HandMiddle1'), f'Fingers1.{s}': (f'{s}HandMiddle1', f'{s}HandMiddle2'), f'Fingers2.{s}': (f'{s}HandMiddle2', f'{s}HandMiddle4'), f'Thigh.{s}': (f'{s}UpLeg', f'{s}Leg'), f'Shin.{s}': (f'{s}Leg', f'{s}Foot'), f'Foot.{s}': (f'{s}Foot', f'{s}ToeBase'), f'Toes.{s}': (f'{s}ToeBase', f'{s}Toe_End')})
    names = [n for n in B if n in ('Back', 'Hip') or n in pairs]; give = np.zeros((len(bones), len(names)))
    for i, b in enumerate(bones):
        b = b if b in TAKES else 'Hips'
        for n, much in TAKES[b].items():
            while n not in names: n = B[n]['parent'] if n in B else {'Fingers2': 'Fingers1', 'Fingers1': 'Hand', 'Toes': 'Foot'}[n.split('.')[0]] + '.' + n.split('.')[1]
            give[i, names.index(n)] += much
    full = np.zeros((len(g.v), len(bones))); np.add.at(full, (np.arange(len(g.v))[:, None], g.joints), g.weights); W = full @ give
    f, v, uv, W = finer(*finer(g.f, turn(g.v), g.uv, W)); t = np.asarray(g.paint().resize((2048, 2048), Image.LANCZOS)).astype(float) / 255; c = t[np.clip((uv[:, 1] % 1 * 2048).astype(int), 0, 2047), np.clip((uv[:, 0] % 1 * 2048).astype(int), 0, 2047)]
    v, c, f, W = even(v, c, f, cells * 2, W); f = skin(v, f); used, f = np.unique(f, return_inverse=True); v, c, f, W = even(v[used], c[used], f.reshape(-1, 3), cells, W[used]); W = own_arms(v, f, W, names, M, np.ptp(v[:, 2]))
    up = np.radians(marks.get('nod', 10)); pin = M['Head']; k = up * np.clip((v[:, 2] - pin[2]) / (.03 * np.ptp(v[:, 2])) + .5, 0, 1) * (W[:, names.index('Head')] > .5); dy, dz = (v - pin)[:, 1], (v - pin)[:, 2]
    v[:, 1], v[:, 2] = pin[1] + dy * np.cos(k) + dz * np.sin(k), pin[2] + dz * np.cos(k) - dy * np.sin(k)
    # The trunk and the legs of the skeleton stand straight, and the waist is where the trunk isn't stretched.
    seg = {n: tuple(M[j].copy() for j in pairs[n]) for n in names if n in pairs}; hips = (M['LeftUpLeg'] + M['RightUpLeg']) / 2; ankles = (M['LeftFoot'][2] + M['RightFoot'][2]) / 2; neck = M['Neck'].copy(); long = lambda n: np.linalg.norm(np.subtract(B[n]['tail'], B[n]['head']))
    size = (B['Back']['head'][2] - B['Shin.Left']['tail'][2]) / (neck[2] - ankles); back = np.median([neck[1], M['Spine'][1], hips[1]]) + marks.get('back', 0); crotch = hips - [0, 0, (B['Thigh.Left']['head'][2] - B['Hip']['tail'][2]) / size]; neck[1] = crotch[1] = back; waist = crotch + (neck - crotch) * long('Hip') / (long('Hip') + long('Back'))
    seg['Back'], seg['Hip'] = (neck, waist), (waist, crotch); seg['Head'] = (np.array([pin[0], back, pin[2]]), np.array([pin[0], back, pin[2] + .1]))
    for s in ('Left', 'Right'): h, kn, an = (seg[f'Thigh.{s}'][0], seg[f'Thigh.{s}'][1], seg[f'Shin.{s}'][1]); h[1] = back; kn[1] = (back + an[1]) / 2; seg[f'Shin.{s}'][0][1] = kn[1]
    top = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, top, 1); w4 /= w4.sum(1, keepdims=True); W = np.zeros_like(W); np.put_along_axis(W, top, w4, 1); foot = W[:, [names.index(n) for n in names if n.startswith(('Foot', 'Toes'))]].sum(1) > .5
    for _ in range(3):
        out = np.zeros_like(v)
        for i, n in enumerate(names):
            a, b = seg[n]; far = np.linalg.norm(b - a); R = np.array(B[n]['axes']); R /= np.linalg.norm(R, axis=0); N = align(R, (b - a) / far); girth = size * marks.get('girth', 1); along = long(n) / far
            if n == 'Head': girth = along = size * marks.get('bighead', 1)
            out += W[:, i:i + 1] * ((v - a) @ N * np.array([girth, along, girth]) @ R.T + np.array(B[n]['head']))
        # High heels or thick soles: the ankle moves until the foot stands on the floor.
        deep = np.percentile(out[foot, 2], .5)
        for s in ('Left', 'Right'): seg[f'Shin.{s}'][1][2] += deep / size; seg[f'Foot.{s}'][0][2] += deep / size
    f = whole(v, out, f, size); np.savez_compressed(WORK.parent / f'workspace/bl/art/bodies/{name}.npz', v=out.astype('float32'), f=f.astype('int32'), color=np.clip(c, 0, 1).astype('float32'), names=np.array(names), bones=top.astype('int16'), weights=w4.astype('float32'))
    return f'{name}: {len(v)} points, {len(f)} faces, size {size:.2f}, from {out.min(0).round(2)} to {out.max(0).round(2)}'


if __name__ == '__main__':
    args = sys.argv[1:]; cells = int(args.pop(args.index('--cells') + 1)) if '--cells' in args else 240; names = [a for a in args if a != '--cells']
    with Pool(min(4, len(names))) as pool:
        for line in pool.imap(rig, [(n, cells) for n in names]): print(line, flush=True)
