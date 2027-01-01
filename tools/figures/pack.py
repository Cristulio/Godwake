"""python tools/figures/pack.py [figure[:piece] ...]: turns the renders into the game's files.

src/assets/figures/<figure>/<piece>.webp is every frame of a piece in color; <piece>.way.webp is the same sheet with
where each pixel looks (red, green) and how far it is (blue, 0 is nearest). <figure>.json says where each frame sits.
"""
import json, pathlib, sys, time
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from pixels import DATA, SIDE, small

OUT = pathlib.Path('src/assets/figures')
SHEET, COLORS = 2048, 56
# The same as in places.ts and director.ts.
FINE, SOLE = 1.625, 159


def frames_of(moves): return [(m, k) for m in moves for k in range(len(moves[m]))]


def stride(frames):
    """How much floor goes by under the body in each frame of a run, read from the foot that carries it. The game picks the frame by it, so no foot slides."""
    feet = [f.pop('feet') for f in frames]; n = len(feet); went = []
    for k in range(n):
        foot = min(range(len(feet[k])), key=lambda i: feet[k][i][1]); went.append(feet[k][foot][0] - feet[(k + 1) % n][foot][0])
    way = np.sign(np.median(went)); good = [i for i in range(n) if went[i] * way > .5]
    if not good: return [7.] * n  # It flies.
    # Between two steps nobody touches the floor: the body goes on as it was going.
    return [round(float(np.interp(k, [g - n for g in good] + good + [g + n for g in good], [went[g] * way for g in good] * 3)), 2) for k in range(n)]


def tidy(mask):
    """A pixel with no neighbour is dirt."""
    near = sum(np.roll(mask, s, a).astype(int) for s, a in ((1, 0), (-1, 0), (1, 1), (-1, 1)))
    return mask & (near > 0)


def pack(job):
    figure, piece, moves = job; cells = []
    for m, k in frames_of(moves):
        c, w, d, mask = small(f'.figures/{figure}', piece, m, k); mask = tidy(mask)
        if not mask.any(): cells.append(None); continue
        ys, xs = np.nonzero(mask); box = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
        way = np.dstack([np.round((w[..., :2] + 1) * 15.5) * 8 + 3.5, np.clip(d * 255, 0, 255)])
        cells.append((int(xs.min()), int(ys.min()), c[box], way[box], mask[box]))
    lit = np.concatenate([c[mask] for q in cells if q for c, mask in [(q[2], q[4])]]); lit = lit[:: max(1, len(lit) // 60000)]; side = int(len(lit) ** .5)
    pal = Image.fromarray(lit[:side * side].reshape(side, side, 3).clip(0, 255).astype('uint8')).quantize(COLORS, method=Image.MEDIANCUT, dither=0)
    order = sorted((i for i, q in enumerate(cells) if q), key=lambda i: -cells[i][4].shape[0]); spots = [None] * len(cells); known = {}; x = y = row = 0
    for i in order:
        h, w = cells[i][4].shape; key = (cells[i][2].tobytes(), cells[i][3].tobytes())
        if key in known: spots[i] = known[key]; continue
        if x + w > SHEET: x, y, row = 0, y + row, 0
        spots[i] = known[key] = (x, y); x += w; row = max(row, h)
    tall = y + row; color = np.zeros((tall, SHEET, 4), 'uint8'); ways = np.zeros((tall, SHEET, 3), 'uint8'); where = []
    for q, spot in zip(cells, spots):
        if not q: where.append(0); continue
        ox, oy, c, w, mask = q; h, wd = mask.shape; sx, sy = spot
        flat = np.asarray(Image.fromarray(c.clip(0, 255).astype('uint8')).quantize(palette=pal, dither=0).convert('RGB'))
        # A few bright pixels, an eye or a crystal, are too rare to get a color of their own in the palette. They keep theirs.
        rare = np.abs(flat.astype(float) - c.clip(0, 255)).max(-1, keepdims=True) > 40; flat = np.where(rare, c.clip(0, 255) // 16 * 16, flat).astype('uint8')
        color[sy:sy + h, sx:sx + wd] = np.dstack([flat * mask[..., None], mask * 255]); ways[sy:sy + h, sx:sx + wd] = w * mask[..., None]; where.append([sx, sy, wd, h, ox, oy])
    folder = OUT / figure; folder.mkdir(parents=True, exist_ok=True)
    Image.fromarray(color, 'RGBA').save(folder / f'{piece}.webp', lossless=True, quality=90, method=5); Image.fromarray(ways, 'RGB').save(folder / f'{piece}.way.webp', lossless=True, quality=90, method=5)
    return figure, piece, where


def body_size(figure, piece, book):
    """Width and height of whoever stands still, in the game's steps. A spear or a wing sticking out doesn't count: only the columns with some body in them do."""
    x, y, w, h, ox, oy = book['pieces'][piece][book['moves']['idle']['at']]; a = np.asarray(Image.open(OUT / figure / f'{piece}.webp'))[y:y + h, x:x + w, 3] > 0
    many = a.sum(0) > .16 * h; thick = a.sum(1) > .05 * w; cols, rows = np.nonzero(many)[0], np.nonzero(thick)[0]; return [round((cols[-1] - cols[0] + 1) / FINE), round((SOLE * FINE - (oy + rows[0])) / FINE)]


def marks_only(names):
    """Where the hands, heads and blades are, without touching the pictures. Needs `MARKS=1` runs of render.py first."""
    for f in names or DATA['figures']:
        path = OUT / f / 'figure.json'; book = json.loads(path.read_text())
        for m, ks in json.load(open(f'.figures/{f}/marks.json')).items():
            if m == 'run': book['moves'][m]['steps'] = stride(ks)
            book['moves'][m]['frames'] = ks
        path.write_text(json.dumps(book, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    if '--marks' in sys.argv: marks_only([a for a in sys.argv[1:] if a != '--marks']); sys.exit()
    began = time.time(); jobs = []; books = {}
    for name in sys.argv[1:] or DATA['figures']:
        f, _, piece = name.partition(':')
        if piece:  # One piece again: everything else stays as it was.
            books[f] = json.loads((OUT / f / 'figure.json').read_text()); jobs.append((f, piece, {m: v['frames'] for m, v in books[f]['moves'].items()})); continue
        moves = json.load(open(f'.figures/{f}/moves.json')); at = 0; marks = {}
        for m, ks in moves.items(): marks[m] = {'at': at, **({'steps': stride(ks)} if m == 'run' else {}), 'frames': ks}; at += len(ks)
        books[f] = {'side': DATA['figures'][f].get('side', SIDE), 'moves': marks, 'pieces': {}}; jobs += [(f, p, moves) for p in DATA['figures'][f]['pieces']]
    with ProcessPoolExecutor(10) as pool:
        for f, p, where in pool.map(pack, jobs): books[f]['pieces'][p] = where
    sizes = json.loads((OUT / 'sizes.json').read_text()) if (OUT / 'sizes.json').exists() else {}
    for f, book in books.items():
        whole = [p for p in book['pieces'] if p.startswith(('figure', 'body'))][0]; sizes[f] = body_size(f, whole, book)
    (OUT / 'sizes.json').write_text(json.dumps(dict(sorted(sizes.items())), separators=(',', ':')) + '\n')
    for f, book in books.items():
        (OUT / f / 'figure.json').write_text(json.dumps(book, separators=(',', ':')) + '\n')
        print(f, len(book['pieces']), 'pieces', sum(p.stat().st_size for p in (OUT / f).iterdir()) // 1024, 'KB')
    print(f'{time.time() - began:.0f} s')
