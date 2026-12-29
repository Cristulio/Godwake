"""python draw.py <who,who> <seed> ...: draws a body from the front, ready to become 3D. Several seeds, then a person picks.

Runs with styles/.venv (Z-Image-Turbo, Apache 2.0). Nothing may hang loose: the 3D model would melt it into the body."""
import os, pathlib, sys
import torch
from diffusers import ZImagePipeline
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[5] / 'godwake-rework-2026-12/styles'))
POSE = "Full body character reference for 3D modeling, one single character, front view, standing upright in a symmetrical A-pose, both arms straight and held away from the body, empty open hands, legs apart with a clear gap between them, both feet visible, entire figure inside the frame, plain light gray background, even soft studio lighting, no cast shadow, no text. Unarmed: no sword, no scabbard, no pole, no bow, no staff, nothing hanging from the belt."
REAL = "Realistic grim dark fantasy, like a modern isometric role playing game, believable worn materials, muted natural colors, clear readable shapes."
WHO = {
 "fighter": "A human knight: closed steel great helmet with a tall red plume, brown leather brigandine over chain mail, large steel pauldrons, leather gloves with steel plates, chain mail skirt ending above the knees, full steel greaves and boots, no cloak.",
 "plate": "A human knight in full plate armor: closed steel great helmet with a tall red plume, polished but scratched steel breastplate with a riveted ridge, large steel pauldrons, steel gauntlets, steel tassets over the hips, thin leather belt, full steel leg armor and steel boots, no cloak.",
 "chain": "A human knight in chain mail: closed steel great helmet with a tall red plume, long-sleeved gray chain mail shirt that ends above the knees, simple small steel shoulder plates, wide brown leather belt with pouches, brown leather gloves, steel greaves over brown boots, no cloak.",
 "widow": "A sinister human knight in full black plate armor: closed black iron great helmet with a tall dark red plume, blackened steel breastplate with thin silver spider web engraving, sharp layered black pauldrons, black gauntlets, black tassets, full black leg armor and boots with dull silver edges, no cloak.",
 "goblin": "A goblin raider, short and wiry: broad flat face with a wide mouth full of small sharp teeth, short snub nose, heavy brow, bright yellow eyes, long pointed ears, black greasy hair tied in a topknot, dull olive green skin, thick neck, patched brown leather armor with a fur collar covering the chest and shoulders, dark leather skirt, cloth wraps on forearms, sturdy leather boots.",
 "karzok": "A duergar dwarf warlord: stocky and very broad, short thick legs, huge shoulders, ash gray skin, long braided iron gray beard down to the belt, stern scarred face, dark iron helmet with two short curved horns and bronze trim, heavy blackened iron plate armor with worn bronze edges, thick gauntlets, chain mail skirt ending above the knees, heavy iron boots, no cloak.",
 "skeleton": "An undead skeleton soldier: thick sturdy old bones stained brown and gray, large bare skull with deep black eye sockets and a full jaw of teeth, no helmet, a torn rusty chain mail shirt covering the ribs down to the hips, ragged dark red cloth tabard to the knees, wide leather belt, one dented iron shoulder plate, rusty iron greaves on the shins, old leather boots.",
 "ranger": "A human ranger: deep forest green hood pulled over the head with the face in shadow, green leather tunic ending above the knees, brown chest straps and bracers, dark trousers, tall brown leather boots, no cloak.",
 "wizard": "An old human wizard: tall pointed dark purple hat with a gold band, stern lined face with bushy white eyebrows, long white beard, dark purple robe with thin gold trim, the robe open at the front from the waist down so both legs with dark trousers and boots are visible, sleeves of normal width, plain leather belt.",
}
who, seeds = sys.argv[1].split(","), [int(s) for s in sys.argv[2:]]
pipe = ZImagePipeline.from_pretrained("Tongyi-MAI/Z-Image-Turbo", torch_dtype=torch.bfloat16); pipe.enable_model_cpu_offload()
for w in who:
    for s in seeds:
        pipe(prompt=f"{WHO[w]} {POSE} {REAL}", width=832, height=1248, num_inference_steps=9, guidance_scale=0.0, generator=torch.Generator("cpu").manual_seed(s)).images[0].save(WORK / f"concept/{w}-real2-{s}.png"); print("ok", w, s, flush=True)
