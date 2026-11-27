#!/usr/bin/env python3
"""Turn raw illustration files into render-ready layers and inline everything into <piece>/assets.js.

  python prep_assets.py <piece-dir>            (reads <piece-dir>/assets.json)

assets.json example:
{
  "images": {
    "paper":  {"src": "raw/paper.png",  "fit": [1080, 1920]},                 // plain background, resized only if larger
    "cosmos": {"src": "raw/cosmos.png", "fit": [1440, 2560]},                 // extra room for parallax
    "tower":  {"src": "raw/tower.png",  "cut": "rembg", "fit": [1200, 2133]}, // cut out with rembg -> PNG alpha
    "ink":    {"src": "raw/ink.png",    "cut": "white", "fit": [900, 900]}    // black/colour ink on white -> alpha
  },
  "fonts": {"Title": "fonts/Title.ttf", "Body": "fonts/Body.woff2"},           // subset to the characters used
  "text_files": ["script.txt"],                                                 // characters to keep in the subsets
  "extra_chars": "0123456789",
  "words": "words.json"                                                         // narration word timings (optional)
}
If <piece-dir>/channel.json exists it is injected as window.CHANNEL (brand colours, fonts, end line).
Why inline: Chromium treats file:// images as cross-origin, so WebGL textures and CSS masks from files fail.
Data URIs always work. Never upscale here: if a source is smaller than "fit", it is kept as is and a warning
is printed (regenerate it at 2K instead).
"""
import sys, os, json, base64, subprocess
from PIL import Image
import numpy as np
P = os.path.abspath(sys.argv[1]); cfg = json.load(open(os.path.join(P, 'assets.json'), encoding='utf-8'))
os.makedirs(os.path.join(P, 'layers'), exist_ok=True)
def fit(im, wh):
    if not wh: return im
    W, H = wh; s = min(W / im.width, H / im.height)
    if s > 1.001: print(f'  ! {im.size} is smaller than {wh}: NOT upscaling (regenerate at 2K for a sharp frame)'); return im
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
def white_to_alpha(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    al = np.clip((1 - a.min(2) - .04) / .96, 0, 1)
    c = np.clip((a - (1 - al[..., None])) / np.maximum(al[..., None], 1e-3), 0, 1)   # un-premultiply so colours stay
    return Image.fromarray((np.dstack([c, al]) * 255).astype(np.uint8), 'RGBA')
out = {}
for name, o in cfg.get('images', {}).items():
    im = Image.open(os.path.join(P, o['src']))
    cut = o.get('cut')
    if cut == 'rembg':
        from rembg import remove
        im = remove(im.convert('RGB'))
    elif cut == 'white':
        im = white_to_alpha(im)
    im = fit(im, o.get('fit'))
    if im.mode == 'RGBA':
        dst = os.path.join(P, 'layers', name + '.png'); im.save(dst, optimize=True); mime = 'image/png'
    else:
        dst = os.path.join(P, 'layers', name + '.jpg'); im.convert('RGB').save(dst, quality=90); mime = 'image/jpeg'
    out[name] = f'data:{mime};base64,' + base64.b64encode(open(dst, 'rb').read()).decode()
    print(f'{name}: {im.size} {im.mode} -> {os.path.relpath(dst, P)}')
chars = cfg.get('extra_chars', '') + ' .,!?\'"-'
for f in cfg.get('text_files', []):
    chars += open(os.path.join(P, f), encoding='utf-8').read()
chars += json.dumps(cfg.get('labels', []), ensure_ascii=False)
open('/tmp/_chars.txt', 'w', encoding='utf-8').write(''.join(sorted(set(chars))))
fonts = {}
for fam, src in cfg.get('fonts', {}).items():
    dst = os.path.join(P, 'layers', fam + '.woff2')
    subprocess.run(['pyftsubset', os.path.join(P, src), '--text-file=/tmp/_chars.txt', '--flavor=woff2', '--output-file=' + dst], check=True)
    fonts[fam] = 'data:font/woff2;base64,' + base64.b64encode(open(dst, 'rb').read()).decode(); print(f'font {fam}: {os.path.getsize(dst)//1024} KB')
words = json.load(open(os.path.join(P, cfg['words']), encoding='utf-8')) if cfg.get('words') else []
ch = os.path.join(P, 'channel.json'); chan = json.load(open(ch, encoding='utf-8')) if os.path.exists(ch) else {}
open(os.path.join(P, 'assets.js'), 'w', encoding='utf-8').write('window.ASSETS=' + json.dumps({'img': out, 'fonts': fonts, 'words': words}, ensure_ascii=False) + ';\nwindow.CHANNEL=' + json.dumps(chan, ensure_ascii=False) + ';')
print('wrote assets.js')
