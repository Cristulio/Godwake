"""python tools/rooms/draw.py <room,room> <seed> ...: draws a room, empty and evenly lit. Several seeds, then a person picks.

Runs with styles/.venv (Z-Image-Turbo, Apache 2.0). The game lights it and puts the fire in, so the drawing may have neither."""
import os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1])); from zimage import paint
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[4] / 'godwake-rework-2026-12/styles')) / 'rooms'
VIEW = "Wide side-scrolling video game background, straight-on frontal view with a level camera, the back wall is flat and parallel to the picture and meets the floor in one straight horizontal line a little below the middle of the picture. The whole lower 40 percent of the picture is a deep empty stone floor seen from slightly above, running across the whole width toward the viewer, nothing stands on it. No people, no creatures, no animals, no text."
LIGHT = "Soft even gray overcast light everywhere, no fire, no flames, no glow, no sun rays, no strong shadows, everything equally visible."
STYLE = "Realistic grim dark fantasy, detailed matte painting for a modern isometric role playing game, worn believable materials, muted natural colors, large calm shapes, few small details."
ROOMS = {
 "ch1-combat": "An old dungeon cell block: a wall of large rough gray-brown stone blocks with two wide arched cell doors of thick rusty iron bars, darkness behind the bars, a stone pillar between them, unlit iron torch holders on the pillars, rusty chains hanging, some old straw and a few bones along the foot of the wall.",
 "ch1-elite": "The execution chamber of an old dungeon: a wall of large dark gray-brown stone blocks, a heavy wooden gallows beam with one frayed rope and iron hooks fixed to the wall, two empty rusty iron cages hanging from chains near the ceiling, a rack of long axes on the wall, a stained wooden chopping block pushed against the foot of the wall, two unlit iron torch holders far apart on the wall, a small barred window high up.",
 "ch1-boss": "The hall of a duergar dwarf slave master under a mountain: a massive carved stone and black iron throne in the middle against the back wall, on three low wide steps, a tall round arch in the wall behind it, two long torn dark red cloth banners, thick square stone pillars, two unlit iron fire bowls on tall stands far to the left and far to the right against the wall, racks with axes and chains on the wall.",
}
who, seeds = sys.argv[1].split(","), [int(s) for s in sys.argv[2:]]
paint([(f"{ROOMS[w]} {VIEW} {LIGHT} {STYLE}", 1920, 832, s, WORK / f"{w}-{s}.png") for w in who for s in seeds])
