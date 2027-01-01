"""python tools/rooms/pack.py [room ...]: turns the drawings into the game's rooms. Runs with styles/.venv.

src/assets/rooms/<room>.paint.webp is the drawing, 540 rows tall. <room>.way.webp is where each spot looks (red, green)
and how far it comes out of the back wall (blue), worked out with Depth Anything V2 Small (Apache 2.0).
rooms.json has what the game puts in: fires, light and eyes in the dark, in pixels of the picture. `from` names the drawing, `wipe` the fires to take out of it.
`crop` is the part of the drawing to use, for one seen from too far: left, top and width in its own pixels.
`lift` is for a floor drawn too low: the row where it begins, how many rows it goes up, and how many of those are cut off the top.
The wall shrinks for the rest, and the floor stretches to fill what it leaves.
`rough` is how much the small things stick out: less where a drawing is full of them, or the light breaks up and the file grows.
`tone` is how bright the drawing ends up, for one much paler or darker than the rest."""
import json, os, pathlib, sys
import numpy as np, torch
from PIL import Image
from transformers import AutoImageProcessor, AutoModelForDepthEstimation
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[4] / 'godwake-rework-2026-12/styles')) / 'rooms'
OUT = pathlib.Path('src/assets/rooms'); PLANS = json.load(open(pathlib.Path(__file__).with_name('rooms.json')))
ROWS, DEEP, WALL = 540, 220, 46
MODEL = 'depth-anything/Depth-Anything-V2-Small-hf'
look, model = AutoImageProcessor.from_pretrained(MODEL), AutoModelForDepthEstimation.from_pretrained(MODEL).eval()


def soft(a, r):
    far = int(r * 3 + 1); k = np.exp(-np.arange(-far, far + 1) ** 2 / (2 * r * r)); k = torch.tensor(k / k.sum(), dtype=torch.float32)
    t = torch.nn.functional.pad(torch.tensor(np.ascontiguousarray(a), dtype=torch.float32)[None, None], (far,) * 4, mode='replicate')
    return torch.nn.functional.conv2d(torch.nn.functional.conv2d(t, k[None, None, None]), k[None, None, :, None])[0, 0].numpy()


book = json.loads((OUT / 'rooms.json').read_text()) if (OUT / 'rooms.json').exists() else {}
for name in sys.argv[1:] or PLANS:
    plan = PLANS[name]; big = Image.open(WORK / plan['from']).convert('RGB'); raw = np.asarray(big).astype('float32').copy()
    for x0, y0, x1, y1 in plan.get('wipe', []):  # A fire in the drawing doesn't move. The wall around it closes over.
        t = np.linspace(0, 1, x1 - x0)[None, :, None]; new = raw[y0:y1, x0 - 6:x0].mean(1, keepdims=True) * (1 - t) + raw[y0:y1, x1:x1 + 6].mean(1, keepdims=True) * t
        rough = raw[y0:y1, x1 + 8:x1 + 8 + x1 - x0]; edge = np.minimum(np.linspace(0, 6, y1 - y0), 1)[:, None, None]
        raw[y0:y1, x0:x1] = raw[y0:y1, x0:x1] * (1 - edge) + (new + (rough - rough.mean((0, 1))) * .6).clip(0, 255) * edge
    if 'crop' in plan:
        left, top, wide = plan['crop']; raw = raw[top:top + round(wide * big.height / big.width), left:left + wide]
    if 'lift' in plan:
        line, up, cut = (v * len(raw) / ROWS for v in plan['lift']); out = np.arange(len(raw)); end = len(raw) - 1
        row = np.where(out < line - up, cut + out * (line - cut) / (line - up), end - (end - out) * (end - line) / (end - line + up))
        low = row.astype(int).clip(0, len(raw) - 2); part = (row - low)[:, None, None]; raw = raw[low] * (1 - part) + raw[low + 1] * part
    big = Image.fromarray(raw.astype('uint8')); w = round(big.width * ROWS / big.height)
    with torch.no_grad(): d = model(**look(images=big, return_tensors='pt')).predicted_depth[None]
    near = torch.nn.functional.interpolate(d, (ROWS, w), mode='bicubic')[0, 0].numpy(); floor = plan['floor']; y = np.arange(ROWS)[:, None] * np.ones((1, w))
    wall = near[: floor - 10]; low, high = np.percentile(wall, 3), np.percentile(wall, 99.5)
    z = np.clip((near - low) / (high - low), 0, 1.15) * WALL
    small = big.resize((w, ROWS), Image.LANCZOS); paint = np.asarray(small).astype('float32') / 255; tone = paint.mean(-1)
    # The model knows the big shapes; the small ones, cracks and edges of stone, are where the drawing gets dark.
    grain = tone - soft(tone, 5); shape = soft(z, 1.2) + soft(grain, .8) * plan.get('rough', 3.5)
    gy, gx = np.gradient(shape); n = np.dstack([-gx * .9, -gy * .9, np.ones_like(z)])
    flat = np.clip((y - floor) / 6, 0, 1)[..., None]; ground = np.dstack([-np.gradient(soft(grain, .8) * plan.get('rough', 3.5) * 1.43, axis=1), np.full_like(z, -1.15), np.full_like(z, .75)])
    n = n * (1 - flat) + ground * flat; n /= np.linalg.norm(n, axis=-1, keepdims=True)
    z = np.where(y > floor, np.maximum(z * (1 - flat[..., 0]), (y - floor) / (ROWS - floor) * DEEP * .8), z)
    # Even light means even brightness: what the drawing shades by itself comes off, and so does some of its contrast.
    wide = soft(tone, 90); paint *= (plan.get('tone', .34) / np.maximum(wide, .08))[..., None] ** plan.get('even', .6)
    mean = np.dstack([soft(paint[..., i], 3) for i in range(3)]); paint = np.clip(mean + (paint - mean) * plan.get('crisp', .75), 0, 1)
    Image.fromarray((paint * 255).astype('uint8')).save(OUT / f'{name}.paint.webp', quality=90, method=6)
    way = np.dstack([(n[..., 0] + 1) / 2, (n[..., 1] + 1) / 2, np.clip(z / DEEP, 0, 1)])
    Image.fromarray(((way * 63).round() * 4).astype('uint8')).save(OUT / f'{name}.way.webp', lossless=True, quality=90, method=6)  # Directions, not colors: any loss shows as blocks on the floor.
    book[name] = {'width': w, 'height': ROWS, **{k: v for k, v in plan.items() if k in ('floor', 'lights', 'flames', 'eyes')}}
    print(name, w, ROWS, 'z', round(float(z[:floor].max())), sum(f.stat().st_size for f in OUT.glob(f'{name}.*.webp')) // 1024, 'KB')
(OUT / 'rooms.json').write_text(json.dumps(book, separators=(',', ':')) + '\n')
