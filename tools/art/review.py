"""python review.py out.png module ids... : contact sheet of poses, scaled 2x."""
import sys, importlib, time; sys.path.insert(0, 'tools/art')
from sculpt import *; from rig import POSES
from PIL import ImageDraw
out, mods, pick = sys.argv[1], sys.argv[2].split(','), sys.argv[3:]
C = {}
for m in mods: C.update(importlib.import_module(m).C)
poses = ('idle', 'strike') if '--all' not in pick else POSES
ids = [i for i in C if not [p for p in pick if not p.startswith('--')] or any(i.startswith(p) for p in pick)]
cells = []
for i in ids:
    try: cells.append((i, sheet([C[i][0](p) for p in poses])))
    except Exception as e: print('FAIL', i, repr(e)); 
WM = 920; rows, row, w = [], [], 0
for c in cells:
    if w + c[1].width > WM and row: rows.append(row); row, w = [], 0
    row.append(c); w += c[1].width + 6
rows.append(row); H = sum(max(c[1].height for c in r) + 9 for r in rows)
o = Image.new('RGBA', (WM, H), (38, 31, 35, 255)); y = 0; d = ImageDraw.Draw(o)
for r in rows:
    x = 0; h = max(c[1].height for c in r)
    for i, s in r: o.alpha_composite(s, (x, y + h - s.height)); d.text((x + 2, y + h - 1), i, fill=(190, 170, 150)); x += s.width + 6
    y += h + 9
o.resize((WM * 2, H * 2), 0).convert('RGB').save(out); print(len(cells), o.size)
