"""python tools/art/ui.py: the carved frames panels are cut from (9-slice, 8 px corners)."""
import sys, pathlib
sys.path.insert(0, 'tools/art')
from sculpt import *
OUT = pathlib.Path('src/assets/ui'); N = 40


def frame(name, metal, stud, inner='#0c0705'):
    c = Canvas(N, N, 2); r = lambda a, b: [(a, a), (b, a), (b, b), (a, b)]
    for x0, y0, x1, y1 in ((1, 1, N - 1, 4), (1, N - 4, N - 1, N - 1), (1, 1, 4, N - 1), (N - 4, 1, N - 1, N - 1)): c.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], metal, 0, bevel=1.2)
    for x in (4, N - 4):
        for y in (4, N - 4): c.poly([(x, y - 4), (x + 4, y), (x, y + 4), (x - 4, y)], stud, 4, bevel=1.8)
    im = c.render(outline=True).crop((PAD, PAD, PAD + N, PAD + N))
    # The browser stretches the strips between corners, so every pixel along one must match its middle.
    px, mid = im.load(), N // 2
    for i in range(8, N - 8):
        for j in (*range(8), *range(N - 8, N)): px[i, j] = px[mid, j]; px[j, i] = px[j, mid]
    im.save(OUT / f'{name}.png', optimize=True)


OUT.mkdir(parents=True, exist_ok=True)
frame('frame', 'bronze', 'gold'); frame('frame-dim', Mat('#5a4030', spec=.2, dither=.3), Mat('#7a5a3a', spec=.4, dither=.3)); frame('frame-blood', Mat('#7a2a20', spec=.4, dither=.3), 'gold')
