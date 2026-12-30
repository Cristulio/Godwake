"""Puts a generated body on the game's own skeleton, so every move works as it is. fit.py <name> [cells per height]

landmarks.json says where the joints are in the drawing, in pixels of models/<name>-cut.png, and what else a body needs:
"drop" boxes of floor shadow, "head" boxes where light colors are a beard, "skin", "green" and "fur" to fix colors, "ears" to sweep them back, "nod" to lift the face, "bones" for a skeleton that isn't the usual one. The body is taken from the
pose of the drawing to the T pose of the skeleton, bone by bone, and each point gets the bones that move it.
art/bodies/<name>.npz: points, faces, colors, bones and weights, in the skeleton's own space."""
import json, os, pathlib, sys
import numpy as np
from PIL import Image
from scipy import sparse
import scipy.sparse.csgraph

HERE = pathlib.Path(__file__).resolve().parent; WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[5] / 'godwake-rework-2026-12/styles'))
name = sys.argv[1]; want = int(sys.argv[2]) if len(sys.argv) > 2 else 240
marks = json.load(open(HERE / "landmarks.json"))[name]; B = json.load(open(HERE / marks.get("bones", "bones.json"))); d = np.load(WORK / f"models/{name}.npz"); v, f, c = d["v"].astype(float), d["f"], d["color"].astype(float)
v = v @ np.array(marks.get("turn", np.eye(3).tolist())).T
def skin(v, f, looks=60, R=430):
    """Only what can be seen from outside, all of it facing out. The generator also makes inner layers, which waste points and spoil the light."""
    _, back = np.unique(np.round(v, 4), axis=0, return_inverse=True); g = back.ravel()[f]; f = f[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]
    t = v[f]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; mid3 = t.mean(1); dots = np.concatenate([mid3, t[:, 0], t[:, 1], t[:, 2], t[:, :2].mean(1), t[:, 1:].mean(1), t[:, [0, 2]].mean(1)])
    seen, out = np.zeros(len(f)), np.zeros(len(f)); px = np.ptp(v, axis=0).max() / R
    for i in range(looks):
        z = 1 - 2 * (i + .5) / looks; a = i * 2.399963; d = np.array([np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z]); x = np.cross(d, [0, 0, 1.0]); x /= np.linalg.norm(x); y = np.cross(d, x)
        cell = lambda p: (np.floor(p @ x / px).astype(int) + R) * (R * 2 + 1) + np.floor(p @ y / px).astype(int) + R
        near = np.full((R * 2 + 1) ** 2, 9.0); np.minimum.at(near, cell(dots), -(dots @ d)); ok = -(mid3 @ d) <= near[cell(mid3)] + px * 1.2; seen += ok; out += ok * (n @ d)
    f = f.copy(); turn = out < 0; f[turn] = f[turn][:, ::-1]; return f[seen >= 2]
def even(v, c, f, cells):
    """One point per cell, with the average place and color of what was in it: even triangles, and colors as clean as a pixel of the game."""
    cell = np.unique(np.floor(v / (np.ptp(v[:, 2]) / cells)).astype(np.int64) @ np.array([1 << 40, 1 << 20, 1]), return_inverse=True)[1].ravel(); many = np.bincount(cell).astype(float)
    mean = lambda q: np.stack([np.bincount(cell, q[:, i]) / many for i in range(3)], 1); f = cell[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    return mean(v), mean(c), f[np.unique(np.sort(f, 1), axis=0, return_index=True)[1]]

v, c, f = even(v, c, f, want * 2); f = skin(v, f); used, f = np.unique(f, return_inverse=True); v, c, f = even(v[used], c[used], f.reshape(-1, 3), want)

# From the drawing to the model: same box, seen from the front (the model looks along -y, its right hand at -x).
a = np.asarray(Image.open(WORK / f"models/{name}-cut.png"))[..., 3] > 128; ys, xs = np.nonzero(a); lo, hi = v.min(0), v.max(0)
def spot(p, front=False):
    x = lo[0] + (p[0] - xs.min()) / (xs.max() - xs.min()) * (hi[0] - lo[0]); z = hi[2] - (p[1] - ys.min()) / (ys.max() - ys.min()) * (hi[2] - lo[2])
    r = .035 * (hi[2] - lo[2])
    while True:
        close = np.hypot(v[:, 0] - x, v[:, 2] - z) < r
        if close.sum() > 20: break
        r *= 1.4
    depth = v[close, 1]; return np.array([x, np.percentile(depth, 4) if front else (np.percentile(depth, 5) + np.percentile(depth, 95)) / 2, z])
if marks.get("skin"):  # The generator paints skin pink. Two rows of the drawing say where the skin is.
    height = ys.min() + (hi[2] - v[:, 2]) / (hi[2] - lo[2]) * (ys.max() - ys.min()); up, down = marks["skin"]
    flesh = (c[:, 0] > .5) & (c[:, 1] > .2) & (c[:, 1] < .75) & (c[:, 0] - c[:, 2] > .18) & (height > up) & (height < down); lum = c[flesh].mean(1, keepdims=True); c[flesh] = lum * np.array([1.32, .98, .76])
pale = (c.max(1) - c.min(1) < .13) & (c.mean(1) > .3) if marks.get("fur") else np.zeros(len(c), bool)  # Pale and colorless fur turns this color, and stays out of what is painted green.
c[pale] = c[pale].mean(1, keepdims=True) * np.array(marks.get("fur", [1, 1, 1]))
if marks.get("green"):
    flesh = ~pale & ((c[:, 1] > c[:, 0] * .86) & (c.max(1) - c.min(1) > .1) | (c[:, 0] > .45) & (c[:, 1] > .3)); lum = c[flesh].mean(1, keepdims=True); c[flesh] = lum * np.array(marks["green"])
if marks.get("ears"):  # [where they start, how far back they sweep, how much longer]: straight out to the sides they vanish in a side view.
    start, sweep, longer = marks["ears"]; one = (hi[0] - lo[0]) / (xs.max() - xs.min()); mid0 = lo[0] + (marks["joints"]["neck"][0] - xs.min()) * one; dx = v[:, 0] - mid0; past = np.where(v[:, 2] > spot(marks["joints"]["chin"])[2], np.maximum(np.abs(dx) - start * one, 0), 0)
    v[:, 0] += np.sign(dx) * past * (longer - 1); v[:, 1] += past * sweep; v[:, 2] += past * .35
if marks.get("nod"):  # Degrees the face looks up: a fighter's stance leans forward, and a head drawn straight ends up looking at the floor.
    pin = spot(marks["joints"]["chin"]); up = np.radians(marks["nod"]) * np.clip((v[:, 2] - pin[2]) / (.03 * (hi[2] - lo[2])) + .5, 0, 1); dy, dz = v[:, 1] - pin[1], v[:, 2] - pin[2]
    v[:, 1], v[:, 2] = pin[1] + dy * np.cos(up) + dz * np.sin(up), pin[2] + dz * np.cos(up) - dy * np.sin(up)
J = {k: spot(p, k.startswith("toe")) for k, p in marks["joints"].items()}
mid = lambda p, q, t=.5: p + (q - p) * t
# The spine and the legs of the skeleton stand straight: depths read off pads and plumes would bend them.
spine = np.median([J[k][1] for k in ("neck", "waist", "crotch")]) + marks.get("back", 0)
for k in ("top", "chin", "neck", "waist", "crotch", "hipR", "hipL"): J[k][1] = spine
for s in "RL": J["knee" + s][1] = (spine + J["ankle" + s][1]) / 2
seg = {"Head": (J["chin"], J["top"]), "Back": (J["neck"], J["waist"]), "Hip": (J["waist"], J["crotch"])}
for s, side in (("R", "Right"), ("L", "Left")):
    w, k, t = J["wrist" + s], J["knuckles" + s], J["tips" + s]; ank, toe = J["ankle" + s], J["toe" + s]
    seg.update({f"Upperarm.{side}": (J["shoulder" + s], J["elbow" + s]), f"Forearm.{side}": (J["elbow" + s], w), f"Hand.{side}": (w, k), f"Fingers1.{side}": (k, mid(k, t)), f"Fingers2.{side}": (mid(k, t), t),
                f"Thigh.{side}": (J["hip" + s], J["knee" + s]), f"Shin.{side}": (J["knee" + s], ank), f"Foot.{side}": (ank, mid(ank, toe, .7)), f"Toes.{side}": (mid(ank, toe, .7), toe)})
seg = {n: s for n, s in seg.items() if n in B}; names = list(seg); size = (B["Back"]["head"][2] - B["Shin.Left"]["tail"][2]) / (J["neck"][2] - (J["ankleR"][2] + J["ankleL"][2]) / 2)

# Which bones move each point: the nearest ones, then smoothed over the surface.
def far(p, a, b): ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[:, None] * ab, axis=1)
D = np.stack([far(v, *seg[n]) for n in names], 1) / marks.get("height", hi[2] - lo[2]); thick = np.array([{"Back": .10, "Hip": .085, "Head": .075, **marks.get("thick", {})}.get(n, .035 if n.startswith(("Thigh", "Shin")) else .02) for n in names]); D = np.maximum(D - thick * .75, .002)
arm = np.array([n.startswith(("Upperarm", "Forearm", "Hand", "Fingers")) for n in names]); head = np.array([n == "Head" for n in names]); x = v[:, 0] - J["neck"][0]; wide = abs(J["shoulderL"][0] - J["shoulderR"][0]) / 2
for i, n in enumerate(names):
    if n.endswith("Right"): D[x > .15 * wide, i] = 9
    if n.endswith("Left"): D[x < -.15 * wide, i] = 9
    if arm[i]: D[np.abs(x) < wide * .8, i] = np.maximum(D[np.abs(x) < wide * .8, i] * 6, .1)
    if head[i]: D[v[:, 2] < J["chin"][2] - .02 * (hi[2] - lo[2]), i] = 9
above = v[:, 2] > J["chin"][2] + .03 * (hi[2] - lo[2]); D[above] = np.where(head | (arm & False), .002, 9)
for box in marks.get("head", []):  # A beard or a mask hangs below the chin and still belongs to the head.
    p, q = spot(box[0]), spot(box[1]); inside = (v[:, 0] > p[0]) & (v[:, 0] < q[0]) & (v[:, 2] < p[2]) & (v[:, 2] > q[2]) & (v[:, 1] < J["neck"][1]); light = c.mean(1) > box[2]; D[inside & light] = np.where(head, .002, 9)
# Where the drawing shows air between an arm and the body, what is on each side of it can't belong to the other: a hand near a hip plate would drag it along.
col = xs.min() + (v[:, 0] - lo[0]) / (hi[0] - lo[0]) * (xs.max() - xs.min()); row = np.clip(np.round(ys.min() + (hi[2] - v[:, 2]) / (hi[2] - lo[2]) * (ys.max() - ys.min())).astype(int), 0, len(a) - 1); mx = marks["joints"]["neck"][0]
for way in (-1, 1):
    air = np.full(len(a), np.nan); down_arm = [marks["joints"][j + ("R" if way < 0 else "L")] for j in ("shoulder", "elbow", "wrist", "knuckles", "tips")]
    for y in range(int(min(marks["joints"]["shoulderR"][1], marks["joints"]["shoulderL"][1])), int(max(marks["joints"]["tipsR"][1], marks["joints"]["tipsL"][1])) + 12):
        line = a[y, int(mx)::way]; solid = np.nonzero(line)[0]
        if not line[:8].any() or len(solid) < 2: continue
        # The widest gap: there is air between ribs and between the bones of a forearm too.
        wide_gap = np.argmax(np.diff(solid)); gap = solid[wide_gap + 1] - solid[wide_gap]
        here = abs(np.interp(y, [q[1] for q in down_arm], [q[0] for q in down_arm]) - mx)  # Past the fingertips the widest gap is another one.
        if gap > 3 and solid[wide_gap] < here < solid[-1] + 30 and np.abs(solid[wide_gap + 1:] - here).min() < 30: air[y] = solid[wide_gap] + gap / 2
    far_out = (col - mx) * way; known = ~np.isnan(air[row]); D[np.ix_(known & (far_out > air[row]), ~arm)] = 9; D[np.ix_(known & (far_out > 0) & (far_out < air[row]), arm)] = 9
W = 1 / D ** 5; W /= W.sum(1, keepdims=True)
key, back = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True)[1:]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = back.ravel()[e]; n = len(key)
A = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); A = ((A + A.T) > 0).astype(float); A = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; Z = W[key]
for _ in range(marks.get("smooth", 14)): Z = .45 * Z + .55 * (A @ Z)
W = Z[back.ravel()]; top = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, top, 1); w4 /= w4.sum(1, keepdims=True)

# Each bone carries its points from the drawing's pose to the skeleton's.
def align(R, y):
    a = R[:, 1] / np.linalg.norm(R[:, 1]); k = np.cross(a, y); s, co = np.linalg.norm(k), a @ y
    if s < 1e-8: return R.copy()
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return (np.eye(3) + K + K @ K * ((1 - co) / s ** 2)) @ R
out = np.zeros_like(v); full = np.zeros((len(v), len(names)));  np.put_along_axis(full, top, w4, 1)
for i, bone in enumerate(names):
    a, b = seg[bone]; long = np.linalg.norm(b - a); R = np.array(B[bone]["axes"]); R /= np.linalg.norm(R, axis=0); N = align(R, (b - a) / long); fl = np.linalg.norm(np.subtract(B[bone]["tail"], B[bone]["head"]))
    along = fl / long if bone != "Head" else size * marks.get("bighead", 1); girth = size * marks.get("girth", 1) if bone != "Head" else size * marks.get("bighead", 1)
    p = (v - a) @ N * np.array([girth, along, girth]); out += full[:, i:i + 1] * (p @ R.T + np.array(B[bone]["head"]))
# A glove that touched a hip plate in the drawing is joined to it by a few triangles. With the arms out they stretch many times over: those go.
ends = lambda q: np.stack([np.linalg.norm(q[f[:, i]] - q[f[:, i - 1]], axis=1) for i in range(3)], 1); was, now = ends(v) * size, ends(out); torn = ((now > was * 3.5) & (now > .012)).any(1); f = f[~torn]; print("torn", torn.sum())
label = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v), len(v))))[1]; f = f[np.bincount(label)[label[f[:, 0]]] >= 150]
np.savez_compressed(WORK.parent / f"workspace/bl/art/bodies/{name}.npz", v=out.astype("float32"), f=f.astype("int32"), color=np.clip(c, 0, 1).astype("float32"), names=np.array(names), bones=top.astype("int16"), weights=w4.astype("float32"))
print(name, len(v), "points", len(f), "faces, size", round(size, 3), "now", out.min(0).round(2), out.max(0).round(2))
