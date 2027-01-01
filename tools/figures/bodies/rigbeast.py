"""Puts an animal that comes with its own skeleton (a Tripo .glb) on the wolf's, so it moves like one. python tools/figures/bodies/rigbeast.py <name> ... [--cells 220] [--show folder]

Reads styles/tripo/models/<name>.glb and writes what `fitbeast.py` writes. Every animal names its bones in its own way, so joints are told apart by where they are and by what hangs from what.
What has no bones at all floats or lies in a heap in one piece (`Drift` in wings.py, `Heap` in heap.py): it is only cleaned and turned to look ahead.
What can't be told is in landmarks.json: "front" is where a thing without bones looks, in degrees from +z, and "bones" how bright its hard parts are; "skull" is where the head begins, its height (1 is the hips') and how far behind the nose (1 is the whole animal). "soft" under 1 is for bare bones, that bend only at the joints. Runs with styles/.cut."""
import json, os, pathlib, struct, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
import scipy.sparse.csgraph
from scipy import sparse
from scipy.spatial import cKDTree
from rig import HERE, WORK, finer
from surface import even, skin
from glb import Glb

CALLED = {'plaguebound-cur': 'cur'}
BONES = {'F': ('FrontUpperLeg', 'FrontLowerLeg', 'FF'), 'B': ('BackLeg', 'BackUpperLeg', 'BackLowerLeg', 'FFB')}; HANGS = {'F': 'Torso2', 'B': 'Back'}


def wolf():
    """Its joints at rest: x to its left, y towards its tail, z up."""
    raw = open(WORK.parent / 'free-3d-cc0/Wolf.glb', 'rb').read(); size = struct.unpack('<I', raw[12:16])[0]; j = json.loads(raw[20:20 + size]); data = raw[28 + size:]; s = j['skins'][0]; a = j['accessors'][s['inverseBindMatrices']]; view = j['bufferViews'][a['bufferView']]
    bind = np.frombuffer(data, '<f4', a['count'] * 16, view.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 4, 4).transpose(0, 2, 1); names = [j['nodes'][n]['name'] for n in s['joints']]
    return names, {n: np.linalg.inv(bind[i].astype(float))[:3, 3] for i, n in enumerate(names)}


def upright(name):
    """Points, joints and who hangs from whom, as width (its left is +), height and length (the tail is +)."""
    g = Glb(WORK / f'tripo/models/{name}.glb'); nodes = g.j['nodes']; order = {n: i for i, n in enumerate(g.skin['joints'])}; over = {k: i for i, n in enumerate(nodes) for k in n.get('children', [])}
    bind = g.get(g.skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float); J = np.array([np.linalg.inv(m)[:3, 3] for m in bind]); up = [order.get(over.get(n), -1) for n in g.skin['joints']]
    full = np.zeros((len(g.v), len(J))); np.add.at(full, (np.arange(len(g.v))[:, None], g.joints), g.weights)
    long = 0 if np.ptp(g.v[:, 0]) > np.ptp(g.v[:, 2]) else 2; head = [i for i, b in enumerate(g.bones) if 'Head' in b]; front = np.zeros(3); front[long] = np.sign(J[head].mean(0)[long] - J[1:].mean(0)[long]); left = np.cross([0, 1, 0], front)
    M = np.stack([left, [0, 1, 0], -front]); return g, g.v @ M.T, J @ M.T, np.array(up), full, head


def chain(up, i):
    out = []
    while i >= 0: out.append(i); i = up[i]
    return out[::-1]


def under(up, i): return [k for k in range(len(up)) if i in chain(up, k)]


def legs(P, J, up):
    """{'F' or 'B', 'L' or 'R': the joints from the shoulder or hip down}. A leg leaves the middle of the body and ends low, about where it began; a tail ends far away."""
    long, tall = np.ptp(P[:, 2]), np.ptp(P[:, 1]); mid = np.median(J[:, 0]); ends = []
    for i in range(1, len(up)):
        way = [k for k in chain(up, i) if abs(J[k, 0] - mid) > .025 * long]
        if J[i, 1] < .35 * tall and len(way) > 1 and abs(J[way[0], 2] - J[i, 2]) < .2 * long and J[way[0], 1] > .35 * tall: ends.append((J[way[0], 2], np.sign(J[i, 0] - mid), way))
    at = np.sort([e[0] for e in ends]); k = np.argmax(np.diff(at)); cut = (at[k] + at[k + 1]) / 2; out = {}
    for end in 'FB':
        for s, side in (('L', 1), ('R', -1)):
            mine = [w for y, q, w in ends if (y < cut) == (end == 'F') and q == side]; out[end, s] = max(mine, key=lambda w: (J[w[-1], 1] < .12 * tall, -J[w[-1], 2], len(w)))  # The longest toe.
    return out, mid


def tail(p, rump, long):
    """Its middle, cut in four pieces as long as each other. Measured along the tail itself, which may curl back."""
    p = p[np.unique(np.floor(p / (.008 * long)).astype(int), axis=0, return_index=True)[1]]; A = cKDTree(p).sparse_distance_matrix(cKDTree(p), .03 * long).tocsr(); root = np.nonzero(p[:, 2] < rump[2] + .01 * long)[0]
    far = sparse.csgraph.dijkstra(A, directed=False, indices=root, min_only=True); ok = np.isfinite(far); p, far = p[ok], far[ok]; top = far.max(); return [rump] + [p[abs(far - top * u) < .05 * top].mean(0) for u in (.25, .5, .75, .97)]


def whole(name, marks, cells):
    g = Glb(WORK / f'tripo/models/{name}.glb'); a = np.radians(marks.get('front', 0)); f, v, uv = finer(*finer(g.f, g.v @ np.array([[-np.sin(a), 0, -np.cos(a)], [-np.cos(a), 0, np.sin(a)], [0, 1, 0]]).T, g.uv)); t = np.asarray(g.paint().resize((2048, 2048), Image.LANCZOS)).astype(float) / 255; c = t[np.clip((uv[:, 1] % 1 * 2048).astype(int), 0, 2047), np.clip((uv[:, 0] % 1 * 2048).astype(int), 0, 2047)]
    n = int(round(cells * np.ptp(v[:, 2]) / np.ptp(v, axis=0).max())); v, c, f = even(v, c, f, n * 2); f = skin(v, f); used, f = np.unique(f, return_inverse=True); v, c, f = even(v[used], c[used], f.reshape(-1, 3), n)
    bits, hold = np.zeros(len(v), 'int16'), np.zeros(len(v), 'float32')
    if 'bones' in marks:  # Hard things in something soft: each keeps its shape, and so does the edge around it.
        size = np.ptp(v, axis=0).max(); pale = np.nonzero(c[:, 1] > marks['bones'])[0]; label = sparse.csgraph.connected_components(cKDTree(v[pale]).sparse_distance_matrix(cKDTree(v[pale]), .02 * size), directed=False)[1]; big = np.bincount(label)[label] > 120; far, who = cKDTree(v[pale[big]]).query(v); bits = (np.unique(label[big], return_inverse=True)[1].ravel()[who] + 1).astype('int16'); hold = np.clip(1.3 - far / (.03 * size), 0, 1).astype('float32')
    np.savez_compressed(WORK.parent / f'workspace/bl/art/bodies/{name}.npz', v=v.astype('float32'), f=f.astype('int32'), color=np.clip(c, 0, 1).astype('float32'), bits=bits, hold=hold); return f'{name}: {len(v)} points, {len(f)} faces, in one piece, {len(np.unique(bits[hold > 0]))} hard bits'


def fit(job):
    name, cells, show = job; marks = json.loads((HERE / 'landmarks.json').read_text()).get(name, {})
    if not Glb(WORK / f'tripo/models/{name}.glb').skin: return whole(name, marks, cells or 180)
    cells = cells or 220; names, W = wolf(); g, P, J, up, full, head = upright(name); long = np.ptp(P[:, 2]); ways, mid = legs(P, J, up)
    P[:, 0] -= mid; J[:, 0] -= mid; floor = P[:, 1].min(); P[:, 1] -= floor; J[:, 1] -= floor; L, belongs = {}, {}
    hips = np.mean([J[ways['B', s][0]] for s in 'LR'], 0)
    for (end, s), way in ways.items():
        q = J[way]; low = lambda i, much: abs(q[i, 1] - much * hips[1]); other = J[ways[end, 'LR'[s == 'L']]]
        if q[-1, 1] > other[-1, 1] + .1 * hips[1]: q = other * [-1, 1, 1]  # Some lack a wrist on one side.
        mine = P[(full[:, under(up, way[1])].sum(1) > .5) & (P[:, 1] < .06 * hips[1] + .02 * long)]; toe = np.array([np.median(mine[:, 0]), .012 * long, np.percentile(mine[:, 2], 3)])
        if end == 'F':
            wrist = min(range(2, len(q)), key=lambda i: low(i, .18)); elbow = min(range(1, wrist), key=lambda i: low(i, .58)); first = elbow - 1; L[end, s] = [q[first], q[elbow], q[wrist], toe]
        else:
            hock = max(range(2, len(q)), key=lambda i: q[i, 2] + .1 * q[i, 1]); knee = min(range(1, hock), key=lambda i: q[i, 2]); first = max(0, knee - 1); ball = q[hock + 1] if hock + 1 < len(q) and q[hock + 1, 2] > toe[2] + .02 * long else q[hock] * [1, .35, .45] + toe * [0, .65, .55]; L[end, s] = [q[first], q[knee], q[hock], ball, toe]
        belongs[end, s] = under(up, min(way[:-1], key=lambda i: np.linalg.norm(J[i] - q[first])))
    for end in 'FB':  # Both shoulders and both hips are at one height, whatever the file says.
        a, b = L[end, 'L'], L[end, 'R']; m = (a[0] + b[0] * [-1, 1, 1]) / 2; a[0], b[0] = m, m * [-1, 1, 1]
    # The trunk: joints in the middle, from the tail's tip to the head. The wolf bends its own at these shares of the way from hip to shoulder.
    leg = {k for b in belongs.values() for k in b}; centre = [i for i in range(len(up)) if i not in leg and abs(J[i, 0]) < .03 * long and J[i, 1] > .05 * hips[1] and (full[:, i].sum() > 50 or i in head)]
    hip, sho = np.mean([L['B', s][0] for s in 'LR'], 0), np.mean([L['F', s][0] for s in 'LR'], 0); way = [i for i in chain(up, min((i for i in head), key=lambda i: J[i, 2])) if i in centre]; line = J[way]; line = line[(line[:, 2] < hip[2]) & (line[:, 1] > .6 * hip[1])]; line = line[np.argsort(line[:, 2])]
    top = lambda y: np.array([0, np.interp(y, line[:, 2], line[:, 1]), y]); along = lambda u: top(hip[2] + (sho[2] - hip[2]) * u); rump, loin, chest = along(-.13), along(.31), along(.56); neck = along(1.06); nose = P[P[:, 2] < P[:, 2].min() + .02 * long].mean(0) * [0, 1, 1]
    skull = [J[i] for i in head if J[i, 2] > nose[2] + .1 * long]; skull = max(skull, key=lambda q: -q[2]) * [0, 1, 1] if skull else nose + (neck - nose) * .4
    if 'skull' in marks: skull = np.array([0, *marks['skull']]) * [1, hips[1], long] + [0, 0, nose[2]]
    nape = (neck + skull) / 2; seg, near = {}, {}
    def bone(joint, a, b, over=None): seg[joint] = (np.array(a, float), np.array(b, float)); near[joint] = over
    bone('Back', rump, loin); bone('Torso', loin, chest, 'Back'); bone('Torso2', chest, neck, 'Torso'); bone('Neck1', neck, nape, 'Torso2'); bone('Neck2', nape, skull, 'Neck1'); bone('Neck3', skull, nose, 'Neck2')
    spine = tail(P[(full[:, sorted(leg)].sum(1) < .3) & (P[:, 2] > rump[2] - .01 * long)], rump, long)
    stub = sum(np.linalg.norm(b - a) for a, b in zip(spine, spine[1:])) < .2 * long  # A bear's moves with its back.
    for i, (n, over) in enumerate(() if stub else (('Tail2', 'Back'), ('Tail4', 'Tail2'), ('Tail6', 'Tail4'), ('Tail8', 'Tail6'))): bone(n, spine[i], spine[i + 1], over)
    for end, s in L:
        for i, n in enumerate(BONES[end]): bone(f'{n}.{s}', *L[end, s][i:i + 2], f'{BONES[end][i - 1]}.{s}' if i else HANGS[end])
    order = list(seg); start, tip = (np.array([q[i] for q in seg.values()]) for i in (0, 1))

    # Which leg a point belongs to comes with the file. How far down that leg, and where along the trunk, is measured.
    share = np.stack([full[:, belongs[k]].sum(1) for k in L], 1); f, v, uv, share = finer(*finer(g.f, P, g.uv, share)); t = np.asarray(g.paint().resize((2048, 2048), Image.LANCZOS)).astype(float) / 255; c = t[np.clip((uv[:, 1] % 1 * 2048).astype(int), 0, 2047), np.clip((uv[:, 0] % 1 * 2048).astype(int), 0, 2047)]
    flip = lambda q: q[:, [2, 0, 1]]; back = lambda q: q[:, [1, 2, 0]]; fine = long / cells * np.ptp(v[:, 1]) / long  # `even` measures by the third column, the height.
    n = int(round(cells * np.ptp(v[:, 1]) / long)); v, c, f, share = even(flip(v), c, f, n * 2, share); f = skin(v, f); used, f = np.unique(f, return_inverse=True); v, c, f, share = even(v[used], c[used], f.reshape(-1, 3), n, share[used]); v = back(v)
    weights = np.zeros((len(v), len(order)))
    # Some files tie a paw to the middle of the body. This low, whatever is nearer to a leg than to the tail is that leg's.
    def off(bones): a, b = start[bones], tip[bones]; ab = b - a; t = np.clip(((v[:, None] - a) * ab).sum(-1) / (ab ** 2).sum(-1), 0, 1); return np.linalg.norm(v[:, None] - a - t[..., None] * ab, axis=-1).min(1)
    mine = [[order.index(f'{n}.{s}') for n in BONES[end]] for end, s in L]; gap = np.stack([off(q) for q in mine] + [off([i for i, n in enumerate(order) if n.startswith('Tail') or n == 'Back'])], 1); low = (v[:, 1] < .42 * hips[1]) & (gap.argmin(1) < len(L)); share[low] = np.eye(len(L))[gap[low].argmin(1)]
    def spread(points, much, chain_, soft):
        """Every point between two bones of a chain turns with both, over `soft` on each side of the joint."""
        a, b = start[chain_], tip[chain_]; ab = b - a; t = np.clip(((points[:, None] - a) * ab).sum(-1) / (ab ** 2).sum(-1), 0, 1); d = np.linalg.norm(points[:, None] - a - t[..., None] * ab, axis=-1); size = np.linalg.norm(ab, axis=1); before = np.r_[0, np.cumsum(size)[:-1]]
        at = np.take_along_axis(before + t * size, d.argmin(1)[:, None], 1)[:, 0]; w = np.ones((len(points), len(chain_)))
        for i, joint in enumerate(before[1:]): u = np.clip((at - joint) / (2 * soft) + .5, 0, 1); u = u * u * (3 - 2 * u); w[:, i + 1:] *= u[:, None]; w[:, :i + 1] *= 1 - u[:, None]
        weights[:, chain_] += w / np.maximum(w.sum(1, keepdims=True), 1e-9) * much[:, None]
    share /= np.maximum(share.sum(1, keepdims=True), 1); soft = marks.get('soft', 1)
    for i, q in enumerate(mine): spread(v, share[:, i], q, .022 * long * soft)
    trunk = [order.index(n) for n in ('Tail8', 'Tail6', 'Tail4', 'Tail2', 'Back', 'Torso', 'Torso2', 'Neck1', 'Neck2', 'Neck3') if n in order]; turned = [i for i in trunk if order[i].startswith('Tail')]; start[turned], tip[turned] = tip[turned].copy(), start[turned].copy(); spread(v, 1 - share.sum(1), trunk, .05 * long * soft); start[turned], tip[turned] = tip[turned].copy(), start[turned].copy()
    for i in [q for q in turned if order[q] in ('Tail2', 'Tail4')]:  # A tail is only what is as thin as a tail. The skin behind the thighs is near it too, and would fly after it.
        d = off([i]); near_it = weights[:, i] > .5; thin = 1.7 * np.percentile(d[near_it], 30) if near_it.any() else 1; lost = weights[:, i] * np.clip((d / thin - 1) / .35, 0, 1); weights[:, i] -= lost; weights[:, order.index('Back')] += lost
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); A = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v))).tocsr(); A = A + A.T; near_by = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(marks.get('soften', 6)): weights = .5 * weights + .5 * (near_by @ weights)
    top4 = np.argsort(-weights, 1)[:, :4]; w4 = np.take_along_axis(weights, top4, 1); w4 /= w4.sum(1, keepdims=True)
    # It keeps its own shape and bones, as tall as the wolf: only the turns are the wolf's (`Beast.turned` in beast.py). The file has its length in y and its height in z.
    k = W['Tail1'][2] / rump[1]; own = lambda q: np.asarray(q)[..., [0, 2, 1]] * k; out = CALLED.get(name, name)
    np.savez_compressed(WORK.parent / f'workspace/bl/art/bodies/{out}.npz', v=own(v).astype('float32'), f=f.astype('int32'), color=np.clip(c, 0, 1).astype('float32'), bones=top4.astype('int16'), weights=w4.astype('float32'),
                        start=own(start), tip=own(tip), joints=np.array([names.index(n) for n in order]), parent=np.array([order.index(near[n]) if near[n] else -1 for n in order]), hip=W['Tail1'])
    if show: picture(pathlib.Path(show) / f'{out}.png', v, weights, seg, order)
    return f'{name}: {len(v)} points, {len(f)} faces, {long * k:.4f} long, {np.ptp(v[:, 1]) * k:.4f} tall'


def picture(path, v, weights, seg, order):
    """The bones over the points, each point in the color of the bones that move it: from its left, from its right and from the front."""
    ink = np.random.default_rng(5).uniform(60, 255, (len(order), 3)); c = weights @ ink; s = 860 / np.ptp(v[:, 2]); ims = []; z0, y1 = v[:, 2].min(), v[:, 1].max()
    for near in (1, -1):
        o = np.argsort(near * v[:, 0]); im = np.full((int(s * np.ptp(v[:, 1])) + 40, 900, 3), 30, 'uint8'); im[((y1 - v[o, 1]) * s + 20).astype(int), ((v[o, 2] - z0) * s + 20).astype(int)] = c[o]; im = Image.fromarray(im); d = ImageDraw.Draw(im)
        for n, (a, b) in seg.items():
            if n.endswith('.R' if near > 0 else '.L'): continue
            p, q = [((w[2] - z0) * s + 20, (y1 - w[1]) * s + 20) for w in (a, b)]; d.line((*p, *q), fill='white', width=2); d.ellipse((p[0] - 4, p[1] - 4, p[0] + 4, p[1] + 4), fill='red'); d.text((p[0] + 6, p[1] - 10), n.split('.')[0], fill='white')
        ims.append(im)
    out = Image.new('RGB', (1800, ims[0].height)); [out.paste(im, (900 * i, 0)) for i, im in enumerate(ims)]; out.save(path)


if __name__ == '__main__':
    args = sys.argv[1:]; take = lambda flag, other: args.pop(args.index(flag) + 1) if flag in args else other; cells, show = int(take('--cells', 0)), take('--show', None); names = [a for a in args if not a.startswith('--')]
    with Pool(min(3, len(names))) as pool:
        for line in pool.imap(fit, [(n, cells, show) for n in names]): print(line, flush=True)
