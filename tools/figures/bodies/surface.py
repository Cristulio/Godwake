"""What every body goes through on its way to a skeleton, whoever made it: `rig.py`, `fit.py` and `fitbeast.py` use it."""
import numpy as np
from scipy import sparse
import scipy.sparse.csgraph
from scipy.spatial import cKDTree


def skin(v, f, looks=60, R=430):
    """Only what can be seen from outside, all of it facing out. The generator also makes inner layers, which waste points and spoil the light."""
    _, back = np.unique(np.round(v, 4), axis=0, return_inverse=True); g = back.ravel()[f]; f = f[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]
    t = v[f]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; mid3 = t.mean(1); dots = np.concatenate([mid3, t[:, 0], t[:, 1], t[:, 2], t[:, :2].mean(1), t[:, 1:].mean(1), t[:, [0, 2]].mean(1)])
    seen, out = np.zeros(len(f)), np.zeros(len(f)); px = np.ptp(v, axis=0).max() / R
    for i in range(looks):
        z = 1 - 2 * (i + .5) / looks; a = i * 2.399963; d = np.array([np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z]); x = np.cross(d, [0, 0, 1.0]); x /= np.linalg.norm(x); y = np.cross(d, x)
        cell = lambda p: (np.floor(p @ x / px).astype(int) + R) * (R * 2 + 1) + np.floor(p @ y / px).astype(int) + R
        near = np.full((R * 2 + 1) ** 2, 9.0); np.minimum.at(near, cell(dots), -(dots @ d)); ok = -(mid3 @ d) <= near[cell(mid3)] + px * 1.2; seen += ok; out += ok * (n @ d)
    f = f.copy(); turn = out < 0; f[turn] = f[turn][:, ::-1]; keep = seen >= 2
    for _ in range(3): on = np.zeros(len(v), bool); on[f[keep]] = True; keep = on[f].all(1)  # A face between faces that are seen isn't an inner layer, it's a pore.
    return f[keep]


def even(v, c, f, cells, *more):
    """One point per cell, with the average place and color of what was in it: even triangles, and colors as clean as a pixel of the game."""
    cell = np.unique(np.floor(v / (np.ptp(v[:, 2]) / cells)).astype(np.int64) @ np.array([1 << 40, 1 << 20, 1]), return_inverse=True)[1].ravel(); many = np.bincount(cell).astype(float)
    mean = lambda q: np.stack([np.bincount(cell, q[:, i]) / many for i in range(q.shape[1])], 1); f = cell[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    return (mean(v), mean(c), f[np.unique(np.sort(f, 1), axis=0, return_index=True)[1]], *map(mean, more))



def align(R, y):
    a = R[:, 1] / np.linalg.norm(R[:, 1]); k = np.cross(a, y); s, co = np.linalg.norm(k), a @ y
    if s < 1e-8: return R.copy()
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return (np.eye(3) + K + K @ K * ((1 - co) / s ** 2)) @ R


def whole(v, out, f, size):
    """A glove that touched a hip plate in the drawing is joined to it by a few triangles. With the arms out they stretch many times over: those go, and the crumbs with them."""
    ends = lambda q: np.stack([np.linalg.norm(q[f[:, i]] - q[f[:, i - 1]], axis=1) for i in range(3)], 1); was, now = ends(v) * size, ends(out); torn = ((now > was * 3.5) & (now > .012)).any(1); f = f[~torn]; print("torn", torn.sum())
    label = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v), len(v))))[1]; return f[np.bincount(label)[label[f[:, 0]]] >= 150]


def own_arms(v, f, W, names, M, tall):
    """The arms hang next to the coat, and whoever made the skeleton gave them some of it. What isn't joined to the forearm by its own surface goes back to the body."""
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); A = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v))).tocsr(); A = A + A.T; lost = np.zeros(len(v), bool); W = W.copy()
    def far(a, b): ab = b - a; t = np.clip((v - a) @ ab / (ab @ ab), 0, 1); return np.linalg.norm(v - a - t[:, None] * ab, axis=1)
    for s in ('Left', 'Right'):
        chain = [f'{s}ForeArm', f'{s}Hand', f'{s}HandMiddle1', f'{s}HandMiddle4']; near = np.min([far(M[a], M[b]) for a, b in zip(chain, chain[1:])], 0); low = near < far(M[f'{s}Arm'], M[f'{s}ForeArm']); mine = [names.index(n) for n in names if n.split('.')[0] in ('Forearm', 'Hand', 'Fingers1', 'Fingers2') and n.endswith(s)]
        reach = low & (near < .14 * tall) & (W[:, mine].sum(1) > .02); ids = np.nonzero(reach)[0]; label = sparse.csgraph.connected_components(A[ids][:, ids], directed=False)[1]; core = np.bincount(label, near[ids] < .03 * tall)
        ours = np.zeros(len(v), bool); ours[ids[label == core.argmax()]] = True; off = low & ~ours & (W[:, mine].sum(1) > 0); W[np.ix_(off, mine)] = 0; lost |= off
    left = W.sum(1); known = left > .35; W[known] /= left[known, None]; W[~known] = 0; lost = ~known
    # What lost everything takes after its neighbours. A loose thing on the belt has none that know: it goes with the nearest point that does.
    for _ in range(400):
        if not lost.any(): break
        edge = np.nonzero(lost)[0]; near = A[edge] @ (known[:, None] * W); much = near.sum(1); got = much > 0
        if not got.any(): break
        W[edge[got]] = near[got] / much[got, None]; known[edge[got]] = True; lost[edge[got]] = False
    if lost.any(): W[lost] = W[known][cKDTree(v[known]).query(v[lost])[1]]
    soft = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(3): W = .5 * W + .5 * (soft @ W)
    return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
