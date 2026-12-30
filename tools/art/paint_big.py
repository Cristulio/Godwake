"""python tools/art/paint_big.py <name,name> <seed> ...: the big paintings that aren't rooms: the title, its letters, the chest and the named items.

Runs with styles/.venv (Z-Image-Turbo, Apache 2.0). Several seeds, then a person picks. They land in styles/big."""
import os, pathlib, sys
import torch
from diffusers import ZImagePipeline
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[4] / 'godwake-rework-2026-12/styles')) / 'big'; WORK.mkdir(parents=True, exist_ok=True)
REAL = "Realistic grim dark fantasy, detailed matte painting for a modern isometric role playing game, worn believable materials, muted natural colors with one warm accent."
ALONE = "One single object, centered, seen whole, isolated on a plain flat medium gray background, soft light from the upper left. No text, no frame, no people, no hands."
WHAT = {
 "title": ("Wide landscape at sunset: a gigantic ancient broken wheel of stone and rusty iron, tall as a mountain, half sunk in the ground on the right side of the picture, the low sun burning exactly behind its hub so light bursts between its thick spokes. In front of it a dark abandoned graveyard with crooked tombstones and grass. The left third of the picture is calm, dark and empty: dusk sky and a black bare tree. Heavy orange and violet clouds. No people, no text. " + REAL, 1920, 832),
 "logo": ('The single word "GODWAKE" in huge heavy medieval roman capital letters, all on one straight line, carved from worn dark gold and bronze metal with scratches and beveled edges, the letter O is an ancient bronze cogwheel with a burning orange eye in its center. Front view, flat plain pure black background, nothing else in the picture. ' + REAL, 1600, 480),
 "chest": ("A heavy old closed treasure chest of dark oak with iron bands and a big bronze lock, seen from the front and slightly above, the lid closed. " + ALONE + " " + REAL, 960, 832),
 "chest-open": ("A heavy old open treasure chest of dark oak with iron bands and a big bronze lock, seen from the front and slightly above, the lid wide open leaning back, bright golden light shining out of it. " + ALONE + " " + REAL, 960, 832),
 "headsman": ("An executioner's sword: a huge two handed sword with a wide heavy blade, a flat square tip, old notches and dried blood, long black leather grip and an iron skull pommel, shown diagonally. " + ALONE + " " + REAL, 832, 832),
 "tollgate": ("A tall gray steel kite shield with a thick pale steel rim and rivets, a pale emblem of a gate with crossed bars in the middle, and five long sharp steel spikes sticking out of its left edge, standing upright, seen from the front. " + ALONE + " " + REAL, 832, 832),
 "widows-plate": ("A sinister black iron breastplate armor alone, without a body, with thin silver spider web engraving, a small red hourglass gem in the middle of the chest and sharp black pauldrons. " + ALONE + " " + REAL, 832, 832),
 # What opens the chest.
 "opener-sword": ("A knight's longsword with a straight steel blade, a brass crossguard and a brown leather grip, standing exactly vertical with the point straight up, seen flat from the front. " + ALONE + " " + REAL, 640, 1152),
 "opener-arrow": ("One wooden arrow with a big steel broadhead point on the right end and gray feathers on the left end, lying exactly horizontal, seen from the side. " + ALONE + " " + REAL, 1152, 576),
 "opener-pick": ("One long thin steel lockpick, a slim metal rod with a small hooked tip on the left end and a leather wrapped handle on the right end, lying exactly horizontal, seen from the side. " + ALONE + " " + REAL, 1152, 576),
 "gold": ("A small heap of old worn gold coins with a few silver ones, seen from the front and slightly above. " + ALONE + " " + REAL, 832, 832),
}
who, seeds = sys.argv[1].split(","), [int(s) for s in sys.argv[2:]]
pipe = ZImagePipeline.from_pretrained("Tongyi-MAI/Z-Image-Turbo", torch_dtype=torch.bfloat16); pipe.enable_model_cpu_offload()
for w in who:
    text, width, height = WHAT[w]
    for s in seeds:
        pipe(prompt=text, width=width, height=height, num_inference_steps=9, guidance_scale=0.0, generator=torch.Generator("cpu").manual_seed(s)).images[0].save(WORK / f"{w}-{s}.png"); print("ok", w, s, flush=True)
