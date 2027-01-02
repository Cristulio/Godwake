"""python tools/art/paint.py [ids|prefixes...]: paint the rooms of the old fights into the game, until every creature has its new body. --sheet out.png lays them side by side.

Every other place is painted by tools/scenes and tools/rooms."""
import re, sys, json, pathlib, concurrent.futures as cf
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/art')
OUT = pathlib.Path('src/assets/scenes/old'); MAN = OUT / 'lights.json'

# The road gets darker the further down it goes: how much light is left in the shadows and
# mid tones of each chapter. Flames, magic and moonlight keep all of theirs. 5 is the breather.
DEPTH = {2: 1.1, 4: 1.05, 5: 0.86, 6: 1.12, 8: 0.86, 9: 0.84, 10: 0.66, 11: 1.0, 12: 0.7, 13: 0.72, 14: 0.74}

def sink(im, i):
    m = re.match(r'ch(\d+)', i); k = DEPTH.get(int(m[1]), 1) if m else 1
    if k == 1: return im
    a = np.asarray(im).astype(float); y = a @ [.299, .587, .114]
    lit = np.clip((y - 90) / 110, 0, 1); lit = lit * lit * (3 - 2 * lit)
    return Image.fromarray(np.clip(a * (k + (1 - k) * lit)[..., None], 0, 255).round().astype('uint8'))


def load():
    import importlib
    d = {}
    for m in ('scenes_a', 'scenes_b', 'scenes_c'): d.update(importlib.import_module(m).SC)
    return d


def one(i):
    try: s = load()[i](); sink(s.render().convert('RGB'), i).save(OUT / f'{i}.webp', lossless=True, quality=100, method=6); return i, s.anim
    except Exception as e:
        import traceback; t = traceback.extract_tb(e.__traceback__); print('FAILED', i, type(e).__name__, e, ' < '.join(f'{f.filename[-14:]}:{f.lineno}' for f in t[-3:])); return i, []


if __name__ == '__main__':
    a = sys.argv[1:]; sh = a[a.index('--sheet') + 1] if '--sheet' in a else None; want = [x for x in a if x != '--sheet' and x != sh]
    OUT.mkdir(parents=True, exist_ok=True); ids = [i for i in load() if not want or any(i.startswith(w) for w in want)]
    with cf.ProcessPoolExecutor(8) as ex: new = dict(ex.map(one, ids))
    man = json.loads(MAN.read_text()) if MAN.exists() else {}; man.update(new)
    MAN.write_text(json.dumps({k: man[k] for k in sorted(man)}, separators=(',', ':')) + '\n'); print(len(ids), 'scenes', sum(p.stat().st_size for p in OUT.glob('*.webp')) // 1024, 'KB')
    if sh:
        C = 2; k = 2; o = Image.new('RGB', (C * 412 * k, -(-len(ids) // C) * 210 * k))
        for n, i in enumerate(ids):
            if not (OUT / f'{i}.webp').exists(): continue
            im = Image.open(OUT / f'{i}.webp').convert('RGB'); o.paste(im.resize((412 * k, 210 * k), 0), (n % C * 412 * k, n // C * 210 * k))
        o.save(sh)
