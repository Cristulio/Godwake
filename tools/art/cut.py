"""python tools/art/cut.py [big] [icons]: takes the paintings out of their backgrounds and puts them in the game. Runs with styles/.cut (rembg, MIT; IS-Net, Apache 2.0).

`picks.json` next to this file says which drawing of each thing goes in."""
import json, os, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw
from rembg import new_session, remove
STYLES = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[4] / 'godwake-rework-2026-12/styles'))
PICKS = json.load(open(pathlib.Path(__file__).with_name('picks.json'))); ASSETS = pathlib.Path('src/assets'); session = None


def alone(path):
    """Only the thing itself, without the empty space around it."""
    global session; session = session or new_session('isnet-general-use')
    im = remove(path if isinstance(path, Image.Image) else Image.open(path).convert('RGB'), session=session, post_process_mask=False).convert('RGBA'); a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > 40)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def picked(folder, n, k):
    """A minus sign turns the drawing around."""
    im = Image.open(STYLES / folder / f'{n}-{abs(k)}.png').convert('RGB'); return im.transpose(Image.FLIP_LEFT_RIGHT) if k < 0 else im


def fit(im, side, fill=1.):
    k = side * fill / max(im.size); im = im.convert('RGBa').resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS).convert('RGBA')
    out = Image.new('RGBA', (side, side)); out.paste(im, ((side - im.width) // 2, (side - im.height) // 2)); return out


def cast(shapes, metal, red=()):
    """A plain sign cast in old gold, for what no thing in a dungeon can say. The metal comes from a painting."""
    from scipy import ndimage as nd
    n = 256; out = Image.new('RGBA', (n, n)); gold = np.asarray(metal.convert('RGB').resize((n, n), Image.LANCZOS)).astype(float)
    for paint, color in ((shapes, None), (red, (178, 34, 26))):
        m = Image.new('L', (n * 4, n * 4)); d = ImageDraw.Draw(m)
        for kind, at, *w in paint:
            at = [tuple(v * 4 for v in p) for p in at]
            if kind == 'poly': d.polygon(at, fill=255)
            elif kind == 'line': d.line(at, fill=255, width=w[0] * 4); [d.ellipse([x - w[0] * 2, y - w[0] * 2, x + w[0] * 2, y + w[0] * 2], fill=255) for x, y in at]
            else: d.arc([*at[0], *at[1]], *w[0], fill=255, width=w[1] * 4)
        a = np.asarray(m.resize((n, n), Image.LANCZOS)).astype(float) / 255; high = np.minimum(nd.distance_transform_edt(a > .5), 9); gy, gx = np.gradient(nd.gaussian_filter(high, 1.2))
        light = np.clip(1.05 - gx * .35 - gy * .45, .7, 1.6)[..., None]; c = np.clip((gold if color is None else gold.mean(-1, keepdims=True) / 130 * np.array(color)) * light, 0, 255)
        out.alpha_composite(Image.fromarray(np.dstack([c, a * 255]).astype('uint8')))
    return out


if 'big' in sys.argv:
    (ASSETS / 'loot').mkdir(exist_ok=True); big = STYLES / 'big'
    for n in ('headsman', 'tollgate', 'widows-plate'): fit(alone(picked('big', n, PICKS['big'][n])), 480).save(ASSETS / f'loot/{n}.webp', quality=90, method=6)
    for n in ('chest', 'chest-open'):
        im = alone(picked('big', n, PICKS['big'][n])); w = 460; im.convert('RGBa').resize((w, round(im.height * w / im.width)), Image.LANCZOS).convert('RGBA').save(ASSETS / f'loot/{n}.webp', quality=90, method=6)
    # The letters are painted on black: how bright a spot is says how much of it there is.
    im = np.asarray(Image.open(big / f'logo-{PICKS["big"]["logo"]}.png').convert('RGB')).astype(float) / 255; a = np.clip((im.max(-1) - .06) * 5, 0, 1); ys, xs = np.nonzero(a > .5)
    im = Image.fromarray((np.dstack([np.clip(im / np.maximum(a, .2)[..., None], 0, 1), a]) * 255).astype('uint8')).crop((xs.min() - 8, ys.min() - 8, xs.max() + 8, ys.max() + 8)); w = 1080
    im.convert('RGBa').resize((w, round(im.height * w / im.width)), Image.LANCZOS).convert('RGBA').save(ASSETS / 'ui/logo.webp', quality=92, method=6)
    im = Image.open(big / f'title-{PICKS["big"]["title"]}.png').convert('RGB'); im.resize((round(im.width * 540 / im.height), 540), Image.LANCZOS).save(ASSETS / 'ui/title.webp', quality=90, method=6)
    print({f.name: f.stat().st_size // 1024 for d in ('loot', 'ui') for f in (ASSETS / d).glob('*.webp')})
if 'icons' in sys.argv:
    POINT_DOWN = {'dagger', 'shortsword', 'longsword', 'greatsword', 'rapier', 'combat', 'offense', 'power-attack', 'javelin'}  # Painted with the point down.
    FLAT = {'drain', 'gold', 'belt', 'blind', 'abandon', 'amulet', 'level', 'cloudstep', 'potion', 'quiver'}  # Long, but they stay as they are.
    speaker = [('poly', [(28, 92), (76, 92), (132, 44), (132, 212), (76, 164), (28, 164)])]; metal = Image.open(STYLES / 'icons/level-2.png').crop((290, 180, 350, 240))
    waves = [('arc', [(104, 84), (192, 172)], (-52, 52), 17), ('arc', [(66, 46), (230, 210)], (-50, 50), 17)]; cross = [('line', [(164, 100), (220, 156)], 20), ('line', [(220, 100), (164, 156)], 20)]
    SIGNS = {'sound': (speaker + waves, metal), 'muted': (speaker, metal, cross)}
    SIDE, COLS = 96, 12; names = sorted(json.loads((ASSETS / 'icons/icons.json').read_text())['names']); rows = -(-len(names) // COLS); sheet = Image.new('RGBA', (COLS * SIDE, rows * SIDE)); lost = []
    for i, n in enumerate(names):
        if n in SIGNS:
            sheet.paste(cast(*SIGNS[n]).convert('RGBa').resize((SIDE, SIDE), Image.LANCZOS).convert('RGBA'), (i % COLS * SIDE, i // COLS * SIDE)); continue
        k = PICKS['icons'].get(n, 1); f = STYLES / 'icons' / (f'{n}.png' if k == 1 else f'{n}-{k}.png')
        if not f.exists(): lost.append(n); continue
        done = STYLES / 'icons/cut' / f.name; done.parent.mkdir(exist_ok=True)
        if not done.exists() or done.stat().st_mtime < f.stat().st_mtime:
            thing = alone(f)
            # Long things lie across the square, the point up and to the right.
            if n not in FLAT and (thing.height > thing.width * 2.3 or thing.width > thing.height * 2.3):
                thing = thing.convert('RGBa').rotate(-45 if thing.height > thing.width else 45, Image.BICUBIC, expand=True).convert('RGBA'); a = np.asarray(thing)[..., 3]; ys, xs = np.nonzero(a > 40); thing = thing.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
                if n in POINT_DOWN: thing = thing.rotate(180)
            fit(thing, 256, .9).save(done)
        im = np.asarray(Image.open(done).convert('RGBa').resize((SIDE, SIDE), Image.LANCZOS).convert('RGBA')).astype(float)
        # Small pictures on a dark button: a bit more light and more contrast than a big one needs.
        c = im[..., :3] / 255; grey = c.mean(-1, keepdims=True); body = im[..., 3] > 128; tone = float(np.median(grey[..., 0][body])); c = np.clip(grey + (c - grey) * 1.15, 0, 1) ** float(np.clip(np.log(.42) / np.log(max(tone, .02)), .58, 1))
        sheet.paste(Image.fromarray(np.dstack([c * 255, im[..., 3]]).astype('uint8')), (i % COLS * SIDE, i // COLS * SIDE))
    if lost: print('not painted yet:', lost)
    else:
        sheet.save(ASSETS / 'icons/icons.webp', quality=88, method=6); (ASSETS / 'icons/icons.json').write_text(json.dumps(dict(size=24, cols=COLS, rows=rows, names=names)) + '\n')
    bg = Image.new('RGBA', sheet.size, (24, 16, 12, 255)); bg.alpha_composite(sheet); bg.convert('RGB').save('.screens/_icons.png'); print(len(names) - len(lost), 'icons')
