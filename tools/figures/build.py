"""python tools/figures/build.py [figure ...]: renders every piece of the figures in every move. No names means all of them.

The models stay out of the repo. GODWAKE_MODELS is the folder with `app/` (Blender 2.79) and `art/` (Flare's .blend files).
Blender works from a copy of these scripts, so they can be edited while it runs.
"""
import json, os, pathlib, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).parent
MODELS = pathlib.Path(os.environ.get('GODWAKE_MODELS', HERE.parents[3] / 'godwake-rework-2026-12/workspace/bl')).resolve()
COPY = pathlib.Path('.figures/src').resolve()
AT_ONCE, GROUP = 4, 4

shutil.copytree(HERE, COPY, dirs_exist_ok=True, ignore=shutil.ignore_patterns('__pycache__'))
figures = json.load(open(COPY / 'figures.json'))['figures']
names = sys.argv[1:] or list(figures)
blender = next((MODELS / 'app').glob('*/blender.exe'))


def render(job):
    name, n, pieces = job; log = pathlib.Path(f'.figures/{name}_{n}.log'); began = time.time()
    with open(log, 'w') as out:
        subprocess.run([blender, '-b', '-Y', MODELS / 'art' / (figures[name].get('skeleton', 'plate_armor') + '.blend'), '-P', COPY / 'render.py', '--', name, '.figures', ','.join(pieces)], stdout=out, stderr=subprocess.STDOUT)
    ok = 'FIGURE DONE' in log.read_text(errors='replace')
    print(f'{"ok  " if ok else "FAIL"} {name}: {", ".join(pieces)} ({time.time() - began:.0f} s)', flush=True)
    return ok


jobs = []
for name in names:
    shutil.rmtree(f'.figures/{name}', ignore_errors=True)
    pieces = list(figures[name]['pieces'])
    # A whole body takes minutes, so each has a worker of its own. A cape is cheap to draw and dear to simulate, so it shares one with the weapons.
    whole = [p for p in pieces if any('body' in m for m in figures[name]['pieces'][p].get('models', []))]; rest = [p for p in pieces if p not in whole]
    jobs += [(name, i, g) for i, g in enumerate([[p] for p in whole] + [rest[i:i + GROUP] for i in range(0, len(rest), GROUP)])]
# This old Blender crashes now and then for no reason of ours, so whatever fails gets a second go.
with ThreadPoolExecutor(AT_ONCE) as pool: done = list(pool.map(lambda job: render(job) or render(job), jobs))
sys.exit(not all(done))
