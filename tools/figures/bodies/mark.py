"""python tools/figures/bodies/mark.py <name> ... [--test]: finds the joints of a mirrored A-pose from its outline and writes them in landmarks.json.

Runs with styles/.cut. What it can't see (a chin under a beard, a crotch under a skirt) comes from the proportions of the bodies marked by hand;
give it as chin=, neck= or crotch= (in pixels of the drawing) after the name when that is wrong. Look at the result with joints.py."""
import json, os, pathlib, sys
import numpy as np
from PIL import Image
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[5] / 'godwake-rework-2026-12/styles')); FILE = pathlib.Path(__file__).with_name('landmarks.json')


def runs(line):
    e = np.flatnonzero(np.diff(np.r_[0, line.astype(int), 0])); return [(a, b) for a, b in zip(e[::2], e[1::2]) if b - a > 5]


def find(name, **given):
    a = np.asarray(Image.open(WORK / f'models/{name}-cut.png'))[..., 3] > 128; ys, xs = np.nonzero(a); mx = (xs.min() + xs.max()) / 2; y0, y1 = ys.min(), ys.max(); H = y1 - y0
    half = a[:, int(round(mx)):]; rows = {y: runs(half[y]) for y in range(y0, y1 + 1)}
    # The arm is the last thing on a row that has air between it and the body.
    out = {y: r[-1] for y, r in rows.items() if len(r) > 1 and r[-1][0] - r[-2][1] > 5 and y0 + .15 * H < y < y0 + .8 * H}
    line = []
    for y in sorted(out):
        if line and (y - line[-1] > 12 or abs(sum(out[y]) - sum(out[line[-1]])) > 90):
            if len(line) > .12 * H: break
            line = []
        line.append(y)
    pit, tip = line[0], line[-1]; mid = lambda y: sum(out[min(line, key=lambda q: abs(q - y))]) / 2
    # The shoulder is where the outline has opened to most of its width on the way down from the neck.
    edge = np.array([rows[q][-1][1] if rows[q] else 0 for q in range(y0, pit + 1)], float); full_w = out[pit][1]; top = pit
    while top > y0 + .06 * H and edge[top - y0] >= .74 * full_w: top -= 1
    shoulder = (given.get('shoulderx', .66 * full_w), given.get('shoulder', top + .035 * H))
    path = [shoulder] + [(mid(q), q) for q in line[8::8]] + [(mid(tip - 4), tip)]; p = np.array(path); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; on = lambda s: (float(np.interp(s * d[-1], d, p[:, 0])), float(np.interp(s * d[-1], d, p[:, 1])))
    neck = given.get('neck', shoulder[1] - .032 * H); chin = given.get('chin', neck - .03 * H)
    ankle = y1 - .066 * H; open_ = [q for q in range(int(y0 + .4 * H), int(ankle)) if rows[q] and rows[q][0][0] > 6]; seen = min(open_) if open_ else ankle
    crotch = given.get('crotch', min(seen + .01 * H, neck + .44 * (ankle - neck))); hip = crotch - .018 * H; leg = lambda q: float(np.mean(rows[int(q)][0])) if rows[int(q)] else .1 * H
    foot = rows[int(y1 - .02 * H)][0]; low = leg(max(seen + .03 * H, (hip + ankle) / 2)); hx = max(min(low, leg(min(seen + 12, ankle))) * .92, .055 * H)
    J = {'top': (0, y0), 'chin': (0, chin), 'neck': (0, neck), 'waist': (0, neck + .6 * (crotch - neck)), 'crotch': (0, crotch), 'shoulder': shoulder, 'elbow': on(.41), 'wrist': on(.76), 'knuckles': on(.885), 'tips': on(1),
         'hip': (hx, hip), 'knee': ((hx + leg(ankle)) / 2, (hip + ankle) / 2 + .005 * H), 'ankle': (leg(ankle), ankle), 'toe': (float(np.mean(foot)) + .25 * (foot[1] - foot[0]), y1 - .004 * H)}
    full = {}
    for k, (x, y) in J.items():
        if x == 0 and k in ('top', 'chin', 'neck', 'waist', 'crotch'): full[k] = [round(mx, 1), round(float(y))]
        else: full[k + 'R'], full[k + 'L'] = [round(mx - x), round(float(y))], [round(mx + x), round(float(y))]
    return full, H


if __name__ == '__main__':
    marks = json.loads(FILE.read_text()); names = [w for w in sys.argv[1:] if '=' not in w and w != '--test']; given = {k: float(v) for k, v in (w.split('=') for w in sys.argv[1:] if '=' in w)}
    if '--test' in sys.argv:
        for n in names or marks:
            try: J, H = find(n)
            except Exception as e: print(n, 'FAILED', repr(e)); continue
            off = {k: [round((J[k][i] - v[i]) / H * 100, 1) for i in (0, 1)] for k, v in marks[n]['joints'].items() if k in J and not k.endswith('L')}; print(n.ljust(9), 'worst %.1f ' % max(max(map(abs, v)) for v in off.values()), ' '.join('%s %.0f,%.0f' % (k, *v) for k, v in off.items()))
    else:
        for n in names: marks.setdefault(n, {})['joints'] = find(n, **given)[0]; print(n, 'marked')
        FILE.write_text(json.dumps(marks, indent=1) + '\n')
