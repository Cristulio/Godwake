"""Puts a generated four-legged body on the wolf's skeleton, so it moves like one. python tools/figures/bodies/fitbeast.py <name> [cells per length]

The drawing is a side view looking left. landmarks.json has its joints in pixels of models/<name>-cut.png, for the legs nearest to the viewer; the far ones are found by depth. `crisp` 10 instead of 4 is for bare bones, that bend only at the joints.
art/bodies/<name>.npz: points and colors, the animal's own bones and which of them move each point. Runs with styles/.cut."""
import json, os, pathlib, struct, sys
import numpy as np
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent; WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', HERE.parents[4] / 'godwake-rework-2026-12/styles'))
name = sys.argv[1]; want = int(sys.argv[2]) if len(sys.argv) > 2 else 200; marks = json.loads((HERE / 'landmarks.json').read_text()).get(name)
sys.argv = ['fit', name]; source = (HERE / 'fit.py').read_text(encoding='utf8'); exec(source[source.index('def skin('):source.index('\nv, c, f = even(')])  # Its two cleaning tools.
d = np.load(WORK / f'models/{name}.npz'); v, f, c = d['v'].astype(float), d['f'], d['color'].astype(float)
mask = np.asarray(Image.open(WORK / f'models/{name}-cut.png'))[..., 3] > 128; ys, xs = np.nonzero(mask)


def outline(v, n=96):
    """What the model covers seen from the drawing's side, stretched to a square."""
    p = v[:, [0, 2]]; p = (p - p.min(0)) / np.ptp(p, axis=0); out = np.zeros((n, n), bool); out[((1 - p[:, 1]) * (n - 1)).astype(int), (p[:, 0] * (n - 1)).astype(int)] = True; return out


# The model comes out facing wherever it likes. The right turn is the one that covers what the drawing covers.
box = np.asarray(Image.fromarray(mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]).resize((96, 96), 0)); ways = []
for turn in range(4): q = v[:, :2] @ np.linalg.matrix_power(np.array([[0, 1], [-1, 0]]), turn); w = np.c_[q, v[:, 2]]; o = outline(w); ways.append(((o & box).sum() / (o | box).sum() - .5 * abs(np.log(np.ptp(w[:, 0]) / np.ptp(w[:, 2]) / (np.ptp(xs) / np.ptp(ys)))), turn, w))
best = max(ways, key=lambda q: q[0]); v = best[2]; print('turns', [round(float(q[0]), 2) for q in ways], '-> quarter turns:', best[1])
v, c, f = even(v, c, f, want * 2); f = skin(v, f); used, f = np.unique(f, return_inverse=True); v, c, f = even(v[used], c[used], f.reshape(-1, 3), want)

if 'joints' not in (marks or {}):  # Without joints it is one piece that floats (`Drift` in wings.py): only clean.
    np.savez_compressed(WORK.parent / f'workspace/bl/art/bodies/{name}.npz', v=v.astype('float32'), f=f.astype('int32'), color=np.clip(c, 0, 1).astype('float32')); print(name, len(v), 'points', len(f), 'faces'); sys.exit()

# The wolf at rest: where each joint is. x to its left, y towards its tail, z up.
raw = open(WORK.parent / 'free-3d-cc0/Wolf.glb', 'rb').read(); size = struct.unpack('<I', raw[12:16])[0]; j = json.loads(raw[20:20 + size]); data = raw[28 + size:]; skin_ = j['skins'][0]; a = j['accessors'][skin_['inverseBindMatrices']]; view = j['bufferViews'][a['bufferView']]
bind = np.frombuffer(data, '<f4', a['count'] * 16, view.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 4, 4).transpose(0, 2, 1); names = [j['nodes'][n]['name'] for n in skin_['joints']]; W = {n: np.linalg.inv(bind[i].astype(float))[:3, 3] for i, n in enumerate(names)}

lo, hi = v.min(0), v.max(0); mid = np.median(v[:, 1])
flat = lambda p: np.array([lo[0] + (p[0] - xs.min()) / np.ptp(xs) * (hi[0] - lo[0]), hi[2] - (p[1] - ys.min()) / np.ptp(ys) * (hi[2] - lo[2])]); J = {k: flat(p) for k, p in marks['joints'].items()}
# Side view: the drawing's x is the length of the animal and its depth is the width. The nearest side is the wolf's left one when it looks left.
P = np.c_[mid - v[:, 1], v[:, 2], v[:, 0]]  # width, height, length
seg, legs = {}, {}
def bone(joint, a, b, wa, wb, side=0): seg[joint] = (np.array([0, a[1], a[0]]), np.array([0, b[1], b[0]]), wa, wb, side)
spine = [('Neck3', 'head', 'nose', 'Head', None), ('Neck1', 'neck', 'head', 'Neck1', 'Head'), ('Torso2', 'chest', 'neck', 'Torso2', 'Neck1'), ('Torso', 'loin', 'chest', 'Torso', 'Torso2'), ('Back', 'rump', 'loin', 'Tail1', 'Torso')]
nose = W['Head'] + (W['Head'] - W['Neck3']) * 2.2 + np.array([0, -.002, -.006])
for joint, p, q, wp, wq in spine: bone(joint, J[p], J[q], W[wp], W[wq] if wq else nose)
if 'tail' in J: bone('Tail4', J['rump'], J['tail'], W['Tail1'], W['Tail8'])
for s, side in (('L', 1), ('R', -1)):
    toe = lambda q: W[q] + np.array([0, -.0008, -.0022])
    for joint, p, q, wp, wq in ((f'FrontUpperLeg.{s}', 'shoulder', 'elbow', W[f'FrontUpperLeg.{s}'], W[f'FrontLowerLeg.{s}']), (f'FrontLowerLeg.{s}', 'elbow', 'wrist', W[f'FrontLowerLeg.{s}'], W[f'IKFrontLeg.{s}']), (f'FF.{s}', 'wrist', 'paw', W[f'IKFrontLeg.{s}'], toe(f'FF.{s}')),
                                (f'BackLeg.{s}', 'hip', 'knee', W[f'BackLeg.{s}'], W[f'BackUpperLeg.{s}']), (f'BackUpperLeg.{s}', 'knee', 'hock', W[f'BackUpperLeg.{s}'], W[f'BackLowerLeg.{s}']), (f'BackLowerLeg.{s}', 'hock', 'ankle', W[f'BackLowerLeg.{s}'], W[f'IKBackLeg.{s}']), (f'FFB.{s}', 'ankle', 'hindpaw', W[f'IKBackLeg.{s}'], toe(f'FFB.{s}'))):
        bone(joint, J[p], J[q], wp, wq, side)
order = list(seg); long = hi[0] - lo[0]
def far(p, a, b, side):
    a, b = a[1:], b[1:]; q = p[:, 1:]; ab = b - a; t = np.clip(((q - a) @ ab) / (ab @ ab), 0, 1); out = np.linalg.norm(q - a - t[:, None] * ab, axis=1)
    if side: out = out + np.where(p[:, 0] * side < -.004 * long, .3 * long, 0)
    return out
D = np.stack([np.maximum(far(P, s[0], s[1], s[4]) - (.05 if not s[4] else .012) * long, .001 * long) for s in seg.values()], 1)
# Above the belly it is the trunk that moves the skin, not the legs under it.
belly = min(J['chest'][1], J['loin'][1]) - .02 * long; leg = np.array([bool(s[4]) for s in seg.values()]); D[np.ix_(P[:, 1] > belly, leg)] += .08 * long
w = 1 / D ** marks.get('crisp', 4); w /= w.sum(1, keepdims=True); top = np.argsort(-w, 1)[:, :4]; w4 = np.take_along_axis(w, top, 1); w4 /= w4.sum(1, keepdims=True)
# Where each piece turns. A leg turns around its own middle, the trunk around the middle of the animal.
start = np.array([a for a, *_ in seg.values()]); tip = np.array([b for _, b, *_ in seg.values()])
for i, (*_, side) in enumerate(seg.values()):
    if side and (top[:, 0] == i).any(): start[i, 0] = tip[i, 0] = np.median(P[top[:, 0] == i, 0])
# The shadow on the floor sometimes becomes a slab. Whatever lies that low belongs to a paw or goes.
floor, tall = P[:, 1].min(), np.ptp(P[:, 1]); paws = [order.index(n) for n in order if n.startswith('FF')]
def beside(i): a, b = start[i][[0, 2]], tip[i][[0, 2]]; q = P[:, [0, 2]] - a; t = np.clip(q @ (b - a) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(q - t[:, None] * (b - a), axis=1)
slab = (P[:, 1] < floor + .035 * tall) & (np.min([beside(i) for i in paws], 0) > marks.get('paw', .06) * long); f = f[~slab[f].any(1)]
# It keeps its own shape and bones, as tall as the wolf: only the turns are the wolf's (`Beast.turned` in beast.py).
near = {'Torso': 'Back', 'Torso2': 'Torso', 'Neck1': 'Torso2', 'Neck3': 'Neck1', 'Tail4': 'Back', **{f'{a}.{s}': b if b in ('Torso2', 'Back') else f'{b}.{s}' for s in 'LR' for a, b in (('FrontUpperLeg', 'Torso2'), ('FrontLowerLeg', 'FrontUpperLeg'), ('FF', 'FrontLowerLeg'), ('BackLeg', 'Back'), ('BackUpperLeg', 'BackLeg'), ('BackLowerLeg', 'BackUpperLeg'), ('FFB', 'BackLowerLeg'))}}
# In the file the wolf has its length in y and its height in z.
k = (W['Tail1'][2] - min(W[n][2] for n in ('FF.L', 'FFB.L'))) / (J['rump'][1] - floor); own = lambda q: (q - [0, floor, 0])[..., [0, 2, 1]] * k
np.savez_compressed(WORK.parent / f'workspace/bl/art/bodies/{name}.npz', v=own(P).astype('float32'), f=f.astype('int32'), color=np.clip(c, 0, 1).astype('float32'), bones=top.astype('int16'), weights=w4.astype('float32'),
                    start=own(start), tip=own(tip), joints=np.array([names.index(n) for n in order]), parent=np.array([order.index(near[n]) if n in near else -1 for n in order]), hip=W['Tail1'])
print(name, len(v), 'points', len(f), 'faces', int(slab.sum()), 'of the floor taken off')
