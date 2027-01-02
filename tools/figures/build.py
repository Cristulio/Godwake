"""python tools/figures/build.py [--move name] [figure[:piece] ...]: renders every piece of the figures in every move. No names means all of them.
`--move` renders only that one. AT_ONCE is how many Blenders may run together.

The models stay out of the repo. GODWAKE_MODELS is the folder with `app/` (Blender 2.79) and `art/` (Flare's .blend files).
Blender works from a copy of these scripts, so they can be edited while it runs.
"""
import json, os, pathlib, shutil, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from book import load

HERE = pathlib.Path(__file__).parent
MODELS = pathlib.Path(os.environ.get('GODWAKE_MODELS', HERE.parents[3] / 'godwake-rework-2026-12/workspace/bl')).resolve()
COPY = pathlib.Path('.figures/src').resolve()
AT_ONCE, GROUP, SHARES = int(os.environ.get('AT_ONCE', 4)), 4, 4

shutil.copytree(HERE, COPY, dirs_exist_ok=True, ignore=shutil.ignore_patterns('__pycache__'))
figures = load(COPY / 'figures.json')['figures']
args = sys.argv[1:]; only = args[1] if args[:1] == ['--move'] else None
asked = {}
for a in args[2 if only else 0:] or [n for n in figures if only in (None, *figures[n]['moves'])]: asked.setdefault(a.partition(':')[0], []).append(a.partition(':')[2])
names = list(asked)
blender = next((MODELS / 'app').glob('*/blender.exe'))


def render(job):
    name, n, pieces, moves = job; log = pathlib.Path(f'.figures/{name}_{n}.log'); began = time.time()
    with open(log, 'w') as out:
        subprocess.run([blender, '-b', '-Y', MODELS / 'art' / (figures[name].get('skeleton', 'plate_armor') + '.blend'), '-P', COPY / 'render.py', '--', name, '.figures', ','.join(pieces), ','.join(moves)], stdout=out, stderr=subprocess.STDOUT, env={**os.environ, 'PART': f'_{n}'})
    ok = 'FIGURE DONE' in log.read_text(errors='replace')
    print(f'{"ok  " if ok else "FAIL"} {name}: {", ".join(pieces)}: {", ".join(moves)} ({time.time() - began:.0f} s)', flush=True)
    return ok


def wanted(name): return {m: v for m, v in figures[name]['moves'].items() if only in (None, m)}


def shares(moves):
    """The moves in SHARES groups that take about as long."""
    out = [[] for _ in range(SHARES)]
    for m in sorted(moves, key=lambda m: -moves[m]['frames']): min(out, key=lambda g: sum(moves[q]['frames'] for q in g)).append(m)
    return [g for g in out if g]


def join(name):
    """Each worker knows where the hands and heads are in its own moves, and where the blades of its own pieces go. The game needs all of it in one file."""
    book = {m: None for m in wanted(name)}
    for path in sorted(pathlib.Path('.figures', name).glob('moves_*.json')):
        for m, frames in json.loads(path.read_text()).items():
            if book[m] is None: book[m] = frames; continue
            for mine, theirs in zip(book[m], frames):
                if 'blade' in theirs: mine.setdefault('blade', {}).update(theirs['blade'])
    pathlib.Path('.figures', name, 'moves.json').write_text(json.dumps(book))


jobs = []
for name in names:
    shutil.rmtree(f'.figures/{name}', ignore_errors=True)
    pieces = [p for p in figures[name]['pieces'] if p in asked[name] or '' in asked[name]]
    # A whole body takes minutes, so each has a worker of its own. A cape is cheap to draw and dear to simulate, so it shares one with the weapons.
    whole = [p for p in pieces if any('body' in m for m in figures[name]['pieces'][p].get('models', []))]; rest = [p for p in pieces if p not in whole]
    jobs += [(name, i, *job) for i, job in enumerate((g, moves) for g in [[p] for p in whole] + [rest[i:i + GROUP] for i in range(0, len(rest), GROUP)] for moves in shares(wanted(name)))]
left = {name: sum(job[0] == name for job in jobs) for name in names}; lock = threading.Lock()


def finish(job):
    """This old Blender crashes now and then for no reason of ours, so whatever fails gets a second go. A figure is ready to pack as soon as its last part is."""
    ok = render(job) or render(job)
    with lock: left[job[0]] -= 1; last = not left[job[0]]
    if last: join(job[0]); print(f'done {job[0]}', flush=True)
    return ok


with ThreadPoolExecutor(AT_ONCE) as pool: done = list(pool.map(finish, jobs))
sys.exit(not all(done))
