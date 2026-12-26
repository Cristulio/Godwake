"""python tools/art/export.py [ids...]: render every sprite sheet and the manifest the game reads."""
import sys, json, pathlib, concurrent.futures as cf
sys.path.insert(0, 'tools/art')
from sculpt import PAD, sheet, crop_box
from rig import POSES
OUT = pathlib.Path('src/assets/sprites/cast'); MAN = OUT / 'manifest.json'


def load():
    import cast_a, cast_b, cast_c
    return {**cast_a.C, **cast_b.C, **cast_c.C}


def one(i):
    fn, meta = load()[i]
    fr = [fn(p) for p in POSES]; x0, y0, x1, y1 = crop_box(fr); s = sheet(fr)
    f = -1 if not i.startswith(('hero-', 'beast-')) else 1
    ax = round(fr[0].info['cw'] * (.56 if f < 0 else .44)) + PAD - x0
    q = s.quantize(256, method=2, dither=0)
    q.save(OUT / f'{i}.png', optimize=True)
    b = fr[0].getbbox(); fc = fr[0].info['face']
    if fc: face = [round(fc[0] + PAD - x0), round(fc[1] + PAD - y0), round(fc[2] * 2.1)]
    else: side = min(b[2] - b[0], b[3] - b[1]); face = [(b[0] + b[2]) // 2 - x0, b[1] - y0 + side // 2, side // 2]
    return i, dict(w=x1 - x0, h=y1 - y0, ax=ax, face=face, body=min(ax - (b[0] - x0), b[2] - x0 - ax) * 2, **meta)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); ids = sys.argv[1:] or list(load())
    man = json.loads(MAN.read_text()) if MAN.exists() and sys.argv[1:] else {}
    with cf.ProcessPoolExecutor(8) as ex: man.update(dict(ex.map(one, ids, chunksize=4)))
    MAN.write_text('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(man[k])}' for k in sorted(man)) + '\n}\n')
    print(len(ids), 'sheets', sum(p.stat().st_size for p in OUT.glob('*.png')) // 1024, 'KB; tallest', sorted((v['h'], k) for k, v in man.items())[-6:], 'widest', sorted((v['w'], k) for k, v in man.items())[-4:])
