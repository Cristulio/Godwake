"""python tools/scenes/draw.py <scene,scene> <seed> ...: draws a place for the screens outside the fights. Several seeds, then a person picks.

Runs with styles/.venv. texts.json has what each place is: how it's seen, what the ground is, what stands there and where its light comes from.
Somebody stands in an `in` (with walls) or an `out` (under the sky). In a `kept` one, with walls too, its keeper is part of the painting. `story` and `vista` are only to look at, and a `face` is who speaks.
Unlike the rooms of the fights, they are drawn with their light: nothing moves in them but their fires."""
import json, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1])); from zimage import paint
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[4] / 'godwake-rework-2026-12/styles')) / 'scenes'
TEXTS = json.load(open(pathlib.Path(__file__).with_name('texts.json'), encoding='utf8'))
FRONT = "Wide side-scrolling video game background, straight-on frontal view with a level camera. The whole lower 40 percent of the picture is a deep empty {ground} seen from slightly above, running across the whole width toward the viewer, nothing stands on it. The left third of the picture is calm, dark and almost empty. {people}, no creatures, no animals, no text."
WALL = "Seen from close up: the back wall is flat and parallel to the picture, fills the picture up to its top edge and goes on above it, and meets the ground in one straight horizontal line a little below the middle of the picture."
SKY = "The ground meets what is behind it in one straight horizontal line a little below the middle of the picture. Everything in it is big and near."
STYLE = "Realistic grim dark fantasy, detailed matte painting for a modern isometric role playing game, worn believable materials, muted natural colors, large calm shapes, few small details."
SHOWN = "Wide cinematic picture, large calm shapes, deep shadows, no text, no letters."


def text(name):
    how, ground, what, *light = TEXTS[name]
    if how == 'face': return f"{what} Plain almost black background without anything in it, deep shadows, no text. {STYLE}"
    if how in ('story', 'vista'): return f"{what} {SHOWN} {STYLE}"
    return f"{what} {SKY if how == 'out' else WALL} {FRONT.format(ground=ground, people='Nobody else' if how == 'kept' else 'No people')} Moody cinematic light: {light[0]}, dark but still readable. {STYLE}"


who, seeds = sys.argv[1].split(','), [int(s) for s in sys.argv[2:]]
jobs = [(text(w), *((768, 896) if TEXTS[w][0] == 'face' else (1920, 832)), s, WORK / f'{w}-{s}.png') for w in who for s in seeds]
paint([j for j in jobs if not j[-1].exists()])
