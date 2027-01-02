"""python tools/scenes/pack.py [scene ...]: turns the drawings into the game's scenes. Runs with any Python that has Pillow and numpy.

scenes.json has the plans, in pixels of the picture. `from` names the drawing. `crop` is the part of it to use: left, top and width, in its own pixels.
`tone` is how bright the picture ends up, from 0 to 1, for one much paler or darker than the rest. `whole` ones are drawn larger, because the game shows them whole.
The `voice-` ones are the faces of who speaks, and go to src/assets/busts. The rest goes to the game as it is: lights, flames, where the hero stands and what is in the air.
With no names it packs them all, and the small pictures of the rooms of the fights too, lit as the stage lights them."""
import json, os, pathlib, sys
import numpy as np
from PIL import Image
HERE = pathlib.Path(__file__).parent; OUT = pathlib.Path('src/assets/scenes'); ROOMS = pathlib.Path('src/assets/rooms')
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[4] / 'godwake-rework-2026-12/styles')) / 'scenes'
PLANS = json.loads((HERE / 'scenes.json').read_text(encoding='utf8'))
STAGE, WHOLE, FACE, SMALL, AIR, DEEP, FINE = (1246, 540), (1664, 720), (432, 504), (624, 270), np.array([.27, .33, .42]), 220, 1.625
TOLD = ('size', 'whole', 'lights', 'flames', 'stand', 'flip', 'air')


def scene(name, plan):
    voice = name.startswith('voice-'); size = FACE if voice else WHOLE if plan.get('whole') else STAGE; file = pathlib.Path('src/assets/busts', f'{name[6:]}.webp') if voice else OUT / f'{name}.webp'
    big = Image.open(WORK / plan['from']).convert('RGB')
    if 'crop' in plan:
        left, top, wide = plan['crop']; big = big.crop((left, top, left + wide, top + round(wide * size[1] / size[0])))
    a = np.asarray(big.resize(size, Image.LANCZOS)).astype('float32') / 255
    if 'tone' in plan:
        light = a ** 2.2; a = np.clip(light * (plan['tone'] / a.mean()) ** 2.2, 0, 1) ** (1 / 2.2)
    Image.fromarray((a * 255).round().astype('uint8')).save(file, quality=58 if plan.get('whole') else 74, method=6)
    print(name, *size, f'{a.mean():.3f}', file.stat().st_size // 1024, 'KB')


def room(name, plan):
    """The stage's own light (src/components/fight/shaders.ts) on a picture."""
    k = max(.6, 1 - .03 * (int(name[2:].split('-')[0]) - 1)); load = lambda part: np.asarray(Image.open(ROOMS / f'{name}.{part}.webp').convert('RGB')).astype('float32') / 255
    paint, side = load('paint') ** 2.2, load('way'); h, w = paint.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype('float32') + .5
    nx, ny, z = side[..., 0] * 2 - 1, side[..., 1] * 2 - 1, side[..., 2] * DEEP; nz = np.sqrt(np.maximum(0, 1 - nx * nx - ny * ny))
    light = AIR * k * (.75 + .25 * np.clip(-ny, 0, 1))[..., None]; halo = np.zeros_like(paint)
    for l in plan['lights']:
        tx, ty, tz = l['x'] - x, l['y'] - y, l['z'] - z; d = np.sqrt(tx * tx + ty * ty + tz * tz) + 1e-4; r = l['reach']
        near = np.clip(1 - (d / (r * 1.9)) ** 2, 0, 1); hue = np.array(l['color'])
        light = light + hue * (l['power'] * k * np.clip((nx * tx + ny * ty + nz * tz) / d * .8 + .2, 0, 1) * near * near / (1 + (d / r) ** 2 * .9))[..., None]
        if l['flame']: halo += hue * (np.clip(1 - np.hypot(tx, ty) / (44 * FINE), 0, 1) ** 2.2 * .3 * min(1.2, l['power'] * k))[..., None]
    gray = (paint @ np.array([.299, .587, .114]))[..., None]; c = (gray + (paint - gray) * .85) * light * .95 + halo
    c *= (1 - np.clip(np.hypot((x - w / 2) / (w * .62), (y - h / 2) / (h * .8)), 0, 1.2) ** 2.6 * .6)[..., None]
    (OUT / 'rooms').mkdir(exist_ok=True); im = Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype('uint8'))
    im.resize(SMALL, Image.LANCZOS).save(OUT / 'rooms' / f'{name}.webp', quality=62, method=6)


names = sys.argv[1:]
for name in names or PLANS:
    if name in PLANS: scene(name, PLANS[name])
for name, plan in json.loads((ROOMS / 'rooms.json').read_text()).items():
    if not names or name in names: room(name, plan)
book = {n: {**({'size': list(WHOLE)} if p.get('whole') else {}), **{k: v for k, v in p.items() if k in TOLD}} for n, p in PLANS.items() if not n.startswith('voice-')}
(OUT / 'scenes.json').write_text(json.dumps(book, separators=(',', ':')) + '\n')
