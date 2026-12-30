"""Paints pictures with Z-Image-Turbo (Apache 2.0). Runs with styles/.venv. paint([(text, width, height, seed, path), ...])

All the texts are read first, and then only what paints stays on the card: moving both back and forth took longer than painting."""
import gc
import torch
from diffusers import ZImagePipeline


def paint(jobs):
    pipe = ZImagePipeline.from_pretrained("Tongyi-MAI/Z-Image-Turbo", torch_dtype=torch.bfloat16); pipe.set_progress_bar_config(disable=True)
    with torch.no_grad():
        pipe.text_encoder.to("cuda"); said = {t: [e.cpu() for e in pipe.encode_prompt(t, device="cuda", do_classifier_free_guidance=False)[0]] for t in dict.fromkeys(j[0] for j in jobs)}
    pipe.text_encoder.to("cpu"); pipe.text_encoder = None; gc.collect(); torch.cuda.empty_cache(); pipe.transformer.to("cuda"); pipe.vae.to("cuda")
    for text, width, height, seed, path in jobs:
        pipe(prompt_embeds=[e.to("cuda") for e in said[text]], width=width, height=height, num_inference_steps=9, guidance_scale=0.0, generator=torch.Generator("cpu").manual_seed(seed)).images[0].save(path); print("ok", path.name, flush=True)
