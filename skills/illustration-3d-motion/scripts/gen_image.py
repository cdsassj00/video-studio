#!/usr/bin/env python3
"""Generate one painted illustration layer at NATIVE high resolution (no upscaling).

  python gen_image.py <out.png> "<prompt>" [--ar 9:16|1:1|16:9|3:4|4:3] [--size 2K|4K] [--model ID]

Default: OpenRouter google/gemini-3.1-flash-image at 2K (9:16 -> 1536x2752, enough for 1080x1920 with room
for camera moves). Needs env OPENROUTER_API_KEY. Prints the real pixel size; refuses anything smaller than the
target so a 720x1280 image is never silently upscaled into a soft frame.
Prompt tips: one subject per layer, "isolated on a pure white background" for anything you will cut out,
"no text" always, name the medium (ink and watercolor, gold leaf, gouache...) and the palette.
"""
import os, sys, json, base64, argparse, requests
from io import BytesIO
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('prompt')
ap.add_argument('--ar', default='9:16'); ap.add_argument('--size', default='2K')
ap.add_argument('--model', default='google/gemini-3.1-flash-image'); ap.add_argument('--min', type=int, default=1080,
                help='minimum short side in px (default 1080)')
a = ap.parse_args()
key = os.environ.get('OPENROUTER_API_KEY') or sys.exit('set OPENROUTER_API_KEY')
body = {"model": a.model, "modalities": ["image", "text"], "messages": [{"role": "user", "content": a.prompt}],
        "image_config": {"aspect_ratio": a.ar, "image_size": a.size}}
for attempt in range(3):
    r = requests.post("https://openrouter.ai/api/v1/chat/completions", headers={"Authorization": "Bearer " + key}, json=body, timeout=300)
    try:
        url = r.json()["choices"][0]["message"]["images"][0]["image_url"]["url"]; break
    except Exception:
        print(f"attempt {attempt + 1}: {r.status_code} {r.text[:300]}", file=sys.stderr)
else:
    sys.exit(1)
from PIL import Image
im = Image.open(BytesIO(base64.b64decode(url.split(",", 1)[1]))).convert("RGB")
if min(im.size) < a.min:
    sys.exit(f"got {im.size}, short side < {a.min}px: use --size 4K or another model, do not upscale")
im.save(a.out); print(a.out, im.size)
