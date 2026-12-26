"""python tools/art/paint.py [ids|prefixes...]: paint scenes into the game. --sheet out.png lays them side by side."""
import sys, json, pathlib, concurrent.futures as cf
sys.path.insert(0, 'tools/art')
OUT = pathlib.Path('src/assets/scenes'); MAN = OUT / 'manifest.json'


def load():
    import importlib
    d = {}
    for m in ('scenes_a', 'scenes_b', 'scenes_c', 'scenes_d'):
        if pathlib.Path(f'tools/art/{m}.py').exists(): d.update(importlib.import_module(m).SC)
    return d


def one(i):
    try: s = load()[i](); s.render().convert('RGB').save(OUT / f'{i}.webp', lossless=True, quality=100, method=6); return i, s.anim
    except Exception as e:
        import traceback; t = traceback.extract_tb(e.__traceback__); print('FAILED', i, type(e).__name__, e, ' < '.join(f'{f.filename[-14:]}:{f.lineno}' for f in t[-3:])); return i, []


if __name__ == '__main__':
    a = sys.argv[1:]; sh = a[a.index('--sheet') + 1] if '--sheet' in a else None; want = [x for x in a if x != '--sheet' and x != sh]
    OUT.mkdir(parents=True, exist_ok=True); ids = [i for i in load() if not want or any(i.startswith(w) for w in want)]
    with cf.ProcessPoolExecutor(8) as ex: new = dict(ex.map(one, ids))
    man = json.loads(MAN.read_text()) if MAN.exists() else {}; man.update(new)
    MAN.write_text('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(man[k])}' for k in sorted(man)) + '\n}\n'); print(len(ids), 'scenes', sum(p.stat().st_size for p in OUT.glob('*.webp')) // 1024, 'KB')
    if sh:
        from PIL import Image
        C = 2; k = 2; o = Image.new('RGB', (C * 412 * k, -(-len(ids) // C) * 210 * k))
        for n, i in enumerate(ids):
            if not (OUT / f'{i}.webp').exists(): continue
            im = Image.open(OUT / f'{i}.webp').convert('RGB'); o.paste(im.resize((412 * k, 210 * k), 0), (n % C * 412 * k, n // C * 210 * k))
        o.save(sh)
