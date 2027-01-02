"""python tools/figures/stills.py: one still picture of each figure, as the stage lights it, for the lists and the cards. Any Python with Pillow and numpy.

src/assets/stills/<figure>.webp, and stills.json with its size, the middle of its head and the spot of the floor it stands on. Run it again whenever a figure changes or a new one comes in."""
import json, pathlib
import numpy as np
from PIL import Image
FIGURES, OUT = pathlib.Path('src/assets/figures'), pathlib.Path('src/assets/stills')
SOLE = 159 * 1.625  # The row where everybody stands: SOLE in src/components/fight/director.ts, in pixels.
# What the heroes wear when nobody says: what they begin with. Everybody else wears all they have.
WORN = {'fighter': ['body-leather', 'off-shield', 'main-longsword', 'cape-red'], 'barbarian': ['figure', 'main-greataxe'], 'paladin': ['figure', 'main-longsword', 'off-shield'], 'rogue': ['figure', 'main-rapier', 'off-dagger'],
        'bard': ['figure', 'main-lute'], 'druid': ['figure', 'main-sickle'], 'monk': ['figure']}
# GAIN in src/components/fight/wardrobe.ts
GAIN = dict(fighter=.82, ranger=1.35, wizard=1.6, goblin=1.1, skeleton=.75, karzok=.95, cur=2, rogue=2.5, bard=1.3, druid=1.35, monk=1.5, barbarian=1.05, bear=1.2, imp=1.5, stirge=1.6, bugbear=2.6, drillmaster=1.5) | {
    'imp-needler': 1.6, 'dust-mephit': 1.35, 'dust-mephit-elder': 1.3, 'bugbear-headsman': 1.5, 'gallows-wight': 1}


def waiting(book): return book['moves'].get('stand', book['moves']['idle'])


def dressed(name, book):
    side, at = book['side'], waiting(book)['at']; color, way = np.zeros((side, side, 4), 'uint8'), np.full((side, side, 3), 255, 'uint8')
    for piece in WORN.get(name, [p for p in book['pieces'] if p != 'off-dagger']):
        spot = book['pieces'][piece][at]
        if not spot: continue
        sx, sy, w, h, x, y = spot; box = (sx, sy, sx + w, sy + h)
        c, n = (np.asarray(Image.open(FIGURES / name / f'{piece}{end}.webp').convert(mode).crop(box)) for end, mode in (('', 'RGBA'), ('.way', 'RGB')))
        near = n[..., 2].astype(int) - (26 if piece.startswith('off-') else 0); here = (slice(y, y + h), slice(x, x + w)); win = (c[..., 3] > 0) & (near < way[here][..., 2])
        color[here][win], way[here][win] = c[win], n[win]
    return color, way


def lit(color, way, gain):
    """bodyAt in src/components/fight/shaders.ts, with no fire near."""
    nx, ny = way[..., 0] / 255 * 2 - 1, 1 - way[..., 1] / 255 * 2; nz = np.sqrt(np.maximum(0, 1 - nx * nx - ny * ny))
    key = 1.05 * np.clip((nx * -.12 + ny * -.6 + nz * .79) * .75 + .25, 0, 1) ** 1.5
    light = key[..., None] * np.array([1, .92, .8]) + np.array([.8, .9, 1]) * .34
    skin = (color[..., :3] / 255) ** 2.2; gray = (skin @ np.array([.299, .587, .114]))[..., None]; skin = gray + (skin - gray) * .86
    edge = (1 - nz) ** 2.5 * (.55 - .45 * ny)
    c = skin * light * gain + (skin * 1.4 + .04) * np.array([.85, .95, 1.1]) * edge[..., None] * .5
    c /= 1 + (c @ np.array([.3, .6, .1]))[..., None] * .55
    return np.dstack([np.clip(c, 0, 1) ** (1 / 2.2) * 255, color[..., 3]]).astype('uint8')


OUT.mkdir(parents=True, exist_ok=True); sizes = {}
for folder in sorted(p for p in FIGURES.iterdir() if (p / 'figure.json').exists()):
    name = folder.name; book = json.loads((folder / 'figure.json').read_text()); color, way = dressed(name, book)
    ys, xs = np.nonzero(color[..., 3]); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1; head = waiting(book)['frames'][0]['head']
    Image.fromarray(lit(color, way, GAIN.get(name, .9))[y0:y1, x0:x1]).save(OUT / f'{name}.webp', quality=82, method=6)
    sizes[name] = [int(x1 - x0), int(y1 - y0), round(head[0] - x0), round(head[1] - y0), round(book['side'] / 2 - x0), round(SOLE - y0)]
(OUT / 'stills.json').write_text(json.dumps(sizes, separators=(',', ':')) + '\n'); print(len(sizes), sum(f.stat().st_size for f in OUT.glob('*.webp')) // 1024, 'KB')
