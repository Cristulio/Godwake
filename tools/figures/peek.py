"""python tools/figures/peek.py <out.png> <move:frame,move:frame ...> <figure[/piece+piece]> ...: a few frames of each figure on one sheet, in seconds. For looking, never for the game."""
import glob, json, os, pathlib, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from pixels import DATA, join, small
HERE = pathlib.Path(__file__).parent; MODELS = pathlib.Path(os.environ.get('GODWAKE_MODELS', HERE.parents[3] / 'godwake-rework-2026-12/workspace/bl')).resolve(); COPY = pathlib.Path('.figures/peek-src').resolve(); OUT = '.figures/peek'; BOX = (40, 24, 290)
out, frames, names = sys.argv[1], sys.argv[2], sys.argv[3:]; blender = next((MODELS / 'app').glob('*/blender.exe')); shutil.copytree(HERE, COPY, dirs_exist_ok=True, ignore=shutil.ignore_patterns('__pycache__'))


def one(name):
    name, _, some = name.partition('/'); fig = DATA['figures'][name]; pieces = some.split('+') if some else list(fig['pieces']); picks = [q.split(':') for q in frames.split(',')]; picks = [(m, k) for m, k in picks if m in fig['moves']]; shutil.rmtree(f'{OUT}/{name}', ignore_errors=True)
    for _ in range(2):  # This old Blender crashes now and then.
        log = subprocess.run([blender, '-b', '-Y', MODELS / 'art' / (fig.get('skeleton', 'plate_armor') + '.blend'), '-P', COPY / 'render.py', '--', name, OUT, ','.join(pieces), ','.join(dict.fromkeys(m for m, _ in picks))], capture_output=True, text=True, errors='replace', env={**os.environ, 'FRAMES': ','.join(f'{m}:{k}' for m, k in picks)}).stdout
        if 'FIGURE DONE' in log: break
    else: print(name, 'FAILED', log[-600:]); return []
    row = []
    for m, k in picks:
        c, w, _, mask = join([small(f'{OUT}/{name}', p, m, int(k)) for p in pieces if glob.glob(f'{OUT}/{name}/{p}_{m}_{int(k):02d}_color_*.png')]); lit = .55 + .75 * np.clip(w @ np.array([-.4, .5, .75]), 0, 1); y, x, s = BOX
        im = Image.fromarray(np.where(mask[..., None], np.clip(c * lit[..., None] * 1.3, 0, 255), 88).astype('uint8')[y:y + s, x:x + s]); ImageDraw.Draw(im).text((4, 4), f'{name} {m} {k}', fill='white'); row.append(im)
    return row


if __name__ == '__main__':
    with ThreadPoolExecutor(int(os.environ.get('AT_ONCE', 3))) as pool: rows = list(pool.map(one, names))
    s = BOX[2]; wide = max(map(len, rows)); many = max(1, 7 // wide); sheet = Image.new('RGB', (s * wide * many, s * -(-len(rows) // many)), (60, 60, 60))
    for i, row in enumerate(rows):
        for j, im in enumerate(row): sheet.paste(im, ((i % many * wide + j) * s, i // many * s))
    sheet.save(out); print(sheet.size)
