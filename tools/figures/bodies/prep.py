"""python tools/figures/bodies/prep.py <name>:<seed>:<left|right>[:chin=..,crotch=..,dry,solid,drop=x0/y0/x1/y1] ...: mirrors the picked drawings, cuts them out, marks the joints and shows them in .screens/joints.png.

Runs with styles/.cut. Then: look, correct what is off by giving it, and `model.py - name,name` (styles/.trellis), `fit.py name`, `build.py`, `pack.py`."""
import json, pathlib, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent; WORK = HERE.parents[4] / 'godwake-rework-2026-12/styles'; PY = sys.executable; names = []
run = lambda *a: subprocess.run([str(q) for q in a], check=True)
for job in sys.argv[1:]:
    name, seed, side, *more = job.split(':'); names.append(name); picture = WORK / f'concept/{name}-half.png'; given = more[0].split(',') if more else []
    # `drop=x0/y0/x1/y1` leaves a box out, `dry` says the boots are dark, so whatever is pale around them is floor. `solid`: it wears white, so nothing inside its outline is background.
    marks = json.loads((HERE / 'landmarks.json').read_text()); own = marks.setdefault(name, {}); drops = [[int(v) for v in g[5:].split('/')] for g in given if g.startswith('drop=')]
    if drops: own['drop'] = drops
    own.update({w: True for w in ('dry', 'solid') if w in given})
    (HERE / 'landmarks.json').write_text(json.dumps(marks, indent=1) + '\n')
    run(PY, HERE / 'mirror.py', WORK / f'concept/{name}-real2-{seed}.png', picture, side); run(WORK / '.trellis/Scripts/python.exe', HERE / 'model.py', picture, name, 'cut'); run(PY, HERE / 'mark.py', name, *(g for g in given if '=' in g and not g.startswith('drop=')))
run(PY, HERE / 'joints.py', '.screens/joints.png', *names)
