"""python draw.py <who,who or a chapter> <seed> ...: draws a body from the front, ready to become 3D. Several seeds, then a person picks.

Runs with styles/.venv (Z-Image-Turbo, Apache 2.0). Nothing may hang loose: the 3D model would melt it into the body."""
import json, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2])); from zimage import paint
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[5] / 'godwake-rework-2026-12/styles'))
POSE = "Full body character reference for 3D modeling, one single character, front view, standing upright in a symmetrical A-pose, both arms straight and held away from the body, empty open hands, legs apart with a clear gap between them, both feet visible, entire figure inside the frame, plain light gray background, even soft studio lighting, no cast shadow, no text. Unarmed: no sword, no scabbard, no pole, no bow, no staff, nothing hanging from the belt."
REAL = "Realistic grim dark fantasy, like a modern isometric role playing game, believable worn materials, muted natural colors, clear readable shapes."
# Who doesn't stand on two legs is drawn from the side.
SIDE = "Full body creature reference for 3D modeling, one single animal, exact side view, facing left, standing still on four straight legs with all four legs apart and visible, mouth closed, tail straight back, entire animal inside the frame, plain light gray background, even soft studio lighting, no cast shadow, no text."
FLIER = "Creature reference for 3D modeling, one single creature, exact side view, facing left, floating in the air, a compact body with a smooth bare back, entire creature inside the frame, plain light gray background, even soft studio lighting, no cast shadow, no text."
HEAP = "Creature reference for 3D modeling, one single creature, exact side view, its front facing left, resting flat on the ground, entire creature inside the frame, plain light gray background, even soft studio lighting, no cast shadow, no text."
CRAWL = "Full body creature reference for 3D modeling, one single creature, seen from the front and slightly to the left and above, all eight legs apart and visible, entire creature inside the frame, plain light gray background, even soft studio lighting, no cast shadow, no text."
ARMS = "Game prop reference for 3D modeling, one single object, upright, long things standing straight up, entire object inside the frame, plain light gray background, even soft studio lighting, no cast shadow, no text, no hands, nobody."
PROPS = "Game scenery reference for 3D modeling, one single object, three-quarter view from slightly above, entire object inside the frame, plain light gray background, even soft studio lighting, no cast shadow, no text, nobody."
# What everybody looks like, by chapter. `side`, `afloat` and `heap` have the rest.
CAST = json.load(open(pathlib.Path(__file__).with_name("cast.json"), encoding="utf8")); HOW = {"side": SIDE, "afloat": FLIER, "heap": HEAP, "crawl": CRAWL, "arms": ARMS, "props": PROPS}
WHO = {w: (text, HOW.get(group, POSE)) for group, all_ in CAST.items() for w, text in all_.items()}
who, seeds = sys.argv[1].split(","), [int(s) for s in sys.argv[2:]]
who = [n for w in who for n in (CAST[w] if w in CAST else [w])]
paint([(" ".join((*WHO[w], REAL)), *((832, 1248) if WHO[w][1] in (POSE, ARMS) else (1248, 832)), s, WORK / f"concept/{w}-real2-{s}.png") for w in who for s in seeds])
