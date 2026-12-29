"""Shows the marked joints on the cut figures. joints.py <out.png> <name> ..."""
import json, os, pathlib, sys
from PIL import Image, ImageDraw
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[5] / 'godwake-rework-2026-12/styles'))
M = json.load(open(pathlib.Path(__file__).with_name('landmarks.json'))); names = sys.argv[2:]; W = Image.new('RGB', (832 * len(names), 1248))
for k, n in enumerate(names):
    im = Image.open(WORK / f'models/{n}-cut.png'); bg = Image.new('RGB', im.size, (255, 0, 255)); bg.paste(im, (0, 0), im); d = ImageDraw.Draw(bg)
    for x in range(0, 832, 100): d.line((x, 0, x, 1248), fill=(120, 120, 0)); d.text((x + 2, 2), str(x), fill=(255, 255, 255))
    for y in range(0, 1248, 100): d.line((0, y, 832, y), fill=(120, 120, 0)); d.text((2, y + 2), str(y), fill=(255, 255, 255))
    for j, (x, y) in M.get(n, {}).get('joints', {}).items(): d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=(0, 255, 255), outline=(0, 0, 0)); d.text((x + 9, y - 6), j, fill=(255, 255, 255))
    W.paste(bg, (k * 832, 0))
W.save(sys.argv[1])
