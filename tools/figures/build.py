"""python tools/figures/build.py <figure> [workers]: renders every piece of a figure, a few pieces per worker.

The models stay out of the repo. GODWAKE_MODELS is the folder with `app/` (Blender 2.79) and `art/` (Flare's .blend files).
"""
import json, os, pathlib, subprocess, sys, time

HERE = pathlib.Path(__file__).parent
MODELS = pathlib.Path(os.environ.get('GODWAKE_MODELS', HERE.parents[3] / 'godwake-rework-2026-12/workspace/bl'))
figure, workers = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 4
spec = json.load(open(HERE / 'figures.json'))['figures'][figure]
pieces, started = list(spec['pieces']), time.time()
blender = next((MODELS / 'app').glob('*/blender.exe'))
jobs = [subprocess.Popen([blender, '-b', '-Y', MODELS / 'art' / (spec.get('skeleton', 'plate_armor') + '.blend'), '-P', HERE / 'render.py', '--', figure, '.figures', ','.join(pieces[i::workers])],
                         stdout=open(f'.figures/{figure}_{i}.log', 'w'), stderr=subprocess.STDOUT) for i in range(min(workers, len(pieces)))]
for j in jobs: j.wait()
done = sum('FIGURE DONE' in open(f'.figures/{figure}_{i}.log').read() for i in range(len(jobs)))
print(f'{figure}: {done} of {len(jobs)} workers finished, {len(pieces)} pieces, {time.time() - started:.0f} s')
sys.exit(done != len(jobs))
