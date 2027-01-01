"""Bones for whoever has more than four legs, for `crawl.py`. python tools/figures/bodies/rigspider.py <name> ... [--cells 300] [--show folder]

Reads styles/tripo/models/<name>.glb. Its own skeleton can't be trusted here (it joins some legs and forgets others), so the legs are found on the surface: each place where it touches the floor far from the middle is a foot, and from there up is its leg.
landmarks.json has the rest, in lengths of the whole body: "front", where it looks in degrees from +z; "belly", [height, length] of where the belly hangs from, with the tail on the + side; for half a person also "torso", its [height, length] at the waist, the chest, the neck and the top, and "arms", each from the shoulder to the hand.
art/bodies/<name>.npz: points, colors, bones, weights, and where every bone begins and ends. Runs with styles/.cut."""
import json, pathlib, sys
from multiprocessing import Pool
import numpy as np
import scipy.sparse.csgraph
from PIL import Image
from scipy import sparse
from scipy.spatial import cKDTree
from rig import HERE, WORK, finer
from rigbeast import picture
from surface import even, skin
from glb import Glb

FLOOR, AWAY, LEG = .035, .22, .33


def feet(v):
    """The points of each thing that touches the floor away from the middle, legs first. What is wider than a foot is a belly."""
    low = np.nonzero((v[:, 1] < FLOOR) & (np.hypot(v[:, 0], v[:, 2]) > AWAY))[0]; q = v[low]; label = sparse.csgraph.connected_components(cKDTree(q).sparse_distance_matrix(cKDTree(q), .02), directed=False)[1]
    found = [low[label == i] for i in range(label.max() + 1)]; return [p for p in found if len(p) >= 15 and np.ptp(v[p], axis=0).max() < .13]


def limb(v, A, ids, hips):
    """The middle of a leg from the foot inwards, and how far along the surface each point of the body is from that foot."""
    far = sparse.csgraph.dijkstra(A, directed=False, indices=ids, min_only=True); far[~np.isfinite(far)] = 9; at = v[ids].mean(0); line = [(0, at)]
    for s in np.arange(.02, 1.2, .015):
        ring = v[abs(far - s) < .012]; near = ring[np.linalg.norm(ring - at, axis=1) < .065]
        if len(near) < 4: break
        at = near.mean(0); line.append((s, at)); q = np.array([p for _, p in line]); wide = np.hypot(q[:, 0], q[:, 2] - hips); knee = q[:, 1].argmax() if s < .4 else knee
        # It goes up to the knee and down to the body. Further on it would climb out through another leg.
        if s > .25 and (wide[-1] < .115 or wide[-1] > wide.min() + .008 or q[-1, 1] > q[knee:, 1].min() + .01 and knee < len(q) - 3): line = line[:max(4, len(line) - 1)]; break
    at = line[-1][1]
    if at[1] > .17: way = line[knee][1] * [1, 0, 1] - [0, 0, hips]; line[-1] = (line[-1][0], way / np.linalg.norm(way) * .11 + [0, .12, hips])  # Under a skirt: where the others begin.
    return np.array([q[0] for q in line]), np.array([q[1] for q in line]), far


def fit(job):
    name, cells, show = job; marks = json.loads((HERE / 'landmarks.json').read_text()).get(name, {}); g = Glb(WORK / f'tripo/models/{name}.glb'); a = np.radians(marks.get('front', 0)); M = np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [-np.sin(a), 0, -np.cos(a)]])
    f, v, uv = finer(*finer(g.f, g.v @ M.T, g.uv)); t = np.asarray(g.paint().resize((2048, 2048), Image.LANCZOS)).astype(float) / 255; c = t[np.clip((uv[:, 1] % 1 * 2048).astype(int), 0, 2047), np.clip((uv[:, 0] % 1 * 2048).astype(int), 0, 2047)]
    v[:, 1] -= v[:, 1].min(); n = int(round(cells * np.ptp(v[:, 1]))); up = lambda q: q[:, [2, 0, 1]]; v, c, f = even(up(v), c, f, n * 2); f = skin(v, f); used, f = np.unique(f, return_inverse=True); v, c, f = even(v[used], c[used], f.reshape(-1, 3), n); v = v[:, [1, 2, 0]]
    A = cKDTree(v).sparse_distance_matrix(cKDTree(v), 2.3 / cells).tocsr(); hips = marks.get('hips', 0); limbs = []
    for joints in marks.get('arms', {}).values():  # A hand that rests on a knee would lead from that foot up to the shoulder.
        J = np.array(joints, float); ab = J[1:] - J[:-1]; u = np.clip(((v[:, None] - J[:-1]) * ab).sum(-1) / (ab ** 2).sum(-1), 0, 1); off = np.linalg.norm(v[:, None] - J[:-1] - u[..., None] * ab, axis=-1).min(1) < .05; A = sparse.diags((~off).astype(float)) @ A @ sparse.diags((~off).astype(float)); A.eliminate_zeros()
    for ids in feet(v): limbs.append((ids, *limb(v, A, ids, hips), np.hypot(*v[ids].mean(0)[[0, 2]]) > LEG))
    legs = sorted((q for q in limbs if q[4]), key=lambda q: (q[2][0][0] < 0, q[2][0][2])); palps = [q for q in limbs if not q[4]]
    seg, near, chains = {}, {}, []
    def bone(joint, p, q, over=None): seg[joint] = (np.array(p, float), np.array(q, float)); near[joint] = over
    belly = marks['belly']; bone('body', [0, .1, hips], [0, .1, hips - .15]); bone('belly', [0, *belly], [0, belly[0], v[:, 2].max() if marks.get('big') else belly[1] + .2], 'body')
    for i, (ids, s, line, far, _) in enumerate(legs):
        knee = int(line[:, 1].argmax()); mid = int(round(knee * .5)); tag = f"{'L' if line[0][0] > 0 else 'R'}{i}"; bone(f'femur.{tag}', line[-1], line[knee], 'body'); bone(f'shin.{tag}', line[knee], line[mid], f'femur.{tag}'); bone(f'foot.{tag}', line[mid], line[0] * [1, 0, 1], f'shin.{tag}'); chains.append(([f'foot.{tag}', f'shin.{tag}', f'femur.{tag}'], s[[mid, knee, -1]], far))
    for i, (ids, s, line, far, _) in enumerate(palps): bone(f'palp.{i}', line[-1], line[0], 'body'); chains.append(([f'palp.{i}'], s[[-1]], far))
    torso = marks.get('torso')
    if torso:
        for (n, over), p, q in zip((('waist', 'body'), ('chest', 'waist'), ('head', 'chest')), torso, torso[1:]): bone(n, [0, *p], [0, *q], over)
        for side, joints in marks.get('arms', {}).items():
            for n, over, p, q in zip(('upper', 'fore', 'hand'), ('chest', f'upper.{side}', f'fore.{side}'), joints, joints[1:]): bone(f'{n}.{side}', p, q, over)
    order = list(seg); W = np.zeros((len(v), len(order))); left = np.ones(len(v)); owner = np.argmin([far for *_, far in chains], 0); step = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    for i, (names, cuts, far) in enumerate(chains):
        much = np.where(owner == i, step((cuts[-1] - far) / .05 + .5), 0); left -= much
        for n, a0, b0 in zip(names, [None, *cuts[:-1]], [*cuts[:-1], None]): W[:, order.index(n)] += much * (1 if a0 is None else step((far - a0) / .05 + .5)) * (1 if b0 is None else step((b0 - far) / .05 + .5))
    if torso:
        h = v[:, 1]; tz = [q[1] for q in torso]; high = [q[0] for q in torso]; in_ = step((h - high[0]) / .05 + .5) * (abs(v[:, 2] - np.interp(h, high, tz)) < .2) * left
        arms = np.zeros(len(v))
        for side, joints in marks.get('arms', {}).items():
            J = np.array(joints, float); ab = J[1:] - J[:-1]; t = np.clip(((v[:, None] - J[:-1]) * ab).sum(-1) / (ab ** 2).sum(-1), 0, 1); d = np.linalg.norm(v[:, None] - J[:-1] - t[..., None] * ab, axis=-1); size = np.linalg.norm(ab, axis=1); start = np.r_[0, np.cumsum(size)[:-1]]; along = np.take_along_axis(start + t * size, d.argmin(1)[:, None], 1)[:, 0]
            reach = step((.085 - d.min(1)) / .03 + .5) * step((along - .01) / .05) * (v[:, 0] * np.sign(J[-1, 0]) > .06) * (left > .5); arms += reach; cuts = np.r_[start, 9]
            for k, n in enumerate(('upper', 'fore', 'hand')): W[:, order.index(f'{n}.{side}')] += reach * (1 if not k else step((along - cuts[k]) / .05 + .5)) * (1 if k == 2 else step((cuts[k + 1] - along) / .05 + .5))
        left -= np.minimum(arms, left); in_ = np.minimum(in_, left); left = left - in_
        for k, n in enumerate(('waist', 'chest', 'head')): W[:, order.index(n)] += in_ * (1 if not k else step((h - high[k]) / .06 + .5)) * (1 if k == 2 else step((high[k + 1] - h) / .06 + .5))
    back = step((v[:, 2] - belly[1]) / .06 + .5) * left; W[:, 1] += back; W[:, 0] += np.maximum(left - back, 0)
    # A hand that touched a knee in the drawing is joined to it, and would pull it along.
    kind = np.array([2 if n.startswith(('upper', 'fore', 'hand')) else 1 if n.startswith(('femur', 'shin', 'foot')) else 0 for n in order]); of = kind[W.argmax(1)]; f = f[~((of[f] == 2).any(1) & (of[f] == 1).any(1))]; bits = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v), len(v))))[1]; f = f[np.bincount(bits)[bits[f[:, 0]]] >= 150]
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); E = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v))).tocsr(); E = E + E.T; E = sparse.diags(1 / np.maximum(np.asarray(E.sum(1)).ravel(), 1)) @ E
    for _ in range(4): W = .5 * W + .5 * (E @ W)
    top = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, top, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-9)
    np.savez_compressed(WORK.parent / f'workspace/bl/art/bodies/{name}.npz', v=v.astype('float32'), f=f.astype('int32'), color=np.clip(c, 0, 1).astype('float32'), bones=top.astype('int16'), weights=w4.astype('float32'), names=np.array(order), start=np.array([q[0] for q in seg.values()]), tip=np.array([q[1] for q in seg.values()]), parent=np.array([order.index(near[n]) if near[n] else -1 for n in order]))
    if show: picture(pathlib.Path(show) / f'{name}.png', v, W, seg, order); above(pathlib.Path(show) / f'{name}-above.png', v, W, seg, order)
    return f'{name}: {len(v)} points, {len(f)} faces, {len(legs)} legs, {len(palps)} feelers'


def above(path, v, W, seg, order): turn = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1]]); picture(path, v @ turn.T, W, {n: (turn @ a, turn @ b) for n, (a, b) in seg.items()}, order)


if __name__ == '__main__':
    args = sys.argv[1:]; take = lambda flag, other: args.pop(args.index(flag) + 1) if flag in args else other; cells, show = int(take('--cells', 300)), take('--show', None); names = [a for a in args if not a.startswith('--')]
    with Pool(min(2, len(names))) as pool:
        for line in pool.imap(fit, [(n, cells, show) for n in names]): print(line, flush=True)
