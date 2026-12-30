"""A 3D body from one drawing, with the color painted on its points. python model.py <picture> <name> [512|1024_cascade|cut] [seed]
With - as the picture it uses the cuts there are, for one name or several with commas between.

Runs with styles/.trellis. "cut" only takes the background away, to mark the joints in landmarks.json (joints.py shows them).
TRELLIS.2 (Microsoft, MIT), through the Windows build in nodes/. Some of its helpers (nvdiffrast, meshlib) have a license
that doesn't allow commercial use, so they are never loaded: at the size of this game a color per point is plenty."""
import json, os, pathlib, sys, time, types
import numpy as np
os.environ["ATTN_BACKEND"] = os.environ["SPARSE_ATTN_BACKEND"] = "sdpa"; os.environ["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"
HERE = str(pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[5] / 'godwake-rework-2026-12/styles'))); MARKS = pathlib.Path(__file__).with_name("landmarks.json"); os.environ["FLEX_GEMM_AUTOTUNE_CACHE_PATH"] = os.path.join(HERE, "models", "_tuning.json"); sys.path.insert(0, os.path.join(HERE, "nodes"))
from PIL import Image
from scipy import ndimage as nd

pic, name = sys.argv[1], sys.argv[2]; kind = sys.argv[3] if len(sys.argv) > 3 else "1024_cascade"; seed = int(sys.argv[4]) if len(sys.argv) > 4 else 1

def cut(path):
    """The figure without the plain background."""
    im = Image.open(path).convert("RGB"); a = np.asarray(im).astype(float); h, w, _ = a.shape; L, R = a[:, :12].mean(1), a[:, -12:].mean(1); t = np.linspace(0, 1, w)[None, :, None]; back = L[:, None] * (1 - t) + R[:, None] * t
    diff = np.abs(a - back).max(-1); sat = a.max(-1) - a.min(-1); low = np.arange(h)[:, None] > h * .84; free = (diff < 16) | (low & (sat < 14) & (a.mean(-1) > 100))
    marks = json.load(open(MARKS)).get(name, {})
    # A shadow is the floor's own color, only darker. Pale boots are too, so this is only for who has dark ones.
    if marks.get("dry"): share = a / np.maximum(back, 1); k = share.mean(-1, keepdims=True); free |= (np.arange(h)[:, None] > h * .74) & (np.abs(share - k).max(-1) < .07) & (k[..., 0] > .5)
    lab, _ = nd.label(free); m = ~np.isin(lab, list(set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0})); m = nd.binary_opening(m, iterations=2); lab, n = nd.label(m); m = lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1)))
    # Gaps closed in by the body (between an arm and the waist, between the legs) are background too when they look like it.
    holes, n = nd.label(nd.binary_opening(free & m & (not marks.get("solid")), iterations=2)); sizes = nd.sum(free, holes, range(1, n + 1)) if n else []; m &= ~np.isin(holes, [i + 1 for i, s in enumerate(sizes) if s > 90])
    # Shiny boots look like the floor: what the rule for the floor bit out of them comes back.
    foot = int(h * .83)
    if not marks.get("dry"): m[foot:] |= nd.binary_closing(np.pad(m[foot:], 40), nd.generate_binary_structure(2, 1), iterations=16)[40:-40, 40:-40]
    # The floor's shadow, where the drawing has one: boxes with nothing of the figure in them.
    for x0, y0, x1, y1 in marks.get("drop", []): m[y0:y1, x0:x1] = False
    return Image.fromarray(np.dstack([a.astype("uint8"), nd.gaussian_filter(m * 255.0, .8).astype("uint8")]), "RGBA")

began = time.time()
if pic != "-": cut(pic).save(f"{HERE}/models/{name}-cut.png")
if kind == "cut": sys.exit()

fake = lambda name, **k: sys.modules.setdefault(name, types.ModuleType(name)).__dict__.update(k)
class Bar:
    def __init__(self, *a, **k): pass
    def update(self, *a): pass
fake("folder_paths", models_dir=os.path.join(HERE, "none")); fake("comfy"); fake("comfy.utils", ProgressBar=Bar); fake("nvdiffrast"); fake("nvdiffrast.torch"); sys.modules["nvdiffrast"].torch = sys.modules["nvdiffrast.torch"]
fake("meshlib"); fake("meshlib.mrmeshnumpy"); fake("meshlib.mrmeshpy"); sys.modules["meshlib"].mrmeshnumpy, sys.modules["meshlib"].mrmeshpy = sys.modules["meshlib.mrmeshnumpy"], sys.modules["meshlib.mrmeshpy"]
import torch
import trellis2.modules.sparse.config as engine; engine.set_attn_backend("sdpa")
from trellis2.pipelines.trellis2_image_to_3d import Trellis2ImageTo3DPipeline
pipe = Trellis2ImageTo3DPipeline.from_pretrained("microsoft/TRELLIS.2-4B", keep_models_loaded=False)
pipe._pretrained_args["models"]["sparse_structure_decoder"] = "microsoft/TRELLIS-image-large/ckpts/ss_dec_conv3d_16l8_fp16"
pipe._pretrained_args["image_cond_model"]["args"]["model_name"] = "visualbruno/dinov3-vitl16-pretrain-lvd1689m"
pipe.low_vram = True; pipe._device = "cuda"
# Loading takes longer than making one, so several names go in one run: python model.py - name,name 1024_cascade
for name in name.split(","):
    began = time.time(); im = Image.open(f"{HERE}/models/{name}-cut.png")
    mesh = pipe.run(im, seed=seed, preprocess_image=True, pipeline_type=kind, pbar=Bar())[0]
    print("made", mesh.vertices.shape, mesh.faces.shape, f"{time.time() - began:.0f} s, most memory {torch.cuda.max_memory_allocated() / 2**30:.1f} GB", flush=True)
    color = np.clip(mesh.query_vertex_attrs().float().cpu().numpy(), 0, 1); v, f = mesh.vertices.float().cpu().numpy(), mesh.faces.cpu().numpy()
    np.savez(f"{HERE}/models/{name}.npz", v=v, f=f.astype("int32"), color=color[:, :3].astype("float16"), metal=color[:, 3].astype("float16"), rough=color[:, 4].astype("float16"))
    print("saved", name, v.shape, f.shape, "size", np.ptp(v, axis=0).round(3), f"{time.time() - began:.0f} s", flush=True); del mesh; torch.cuda.empty_cache()
