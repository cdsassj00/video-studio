#!/usr/bin/env python3
"""Lab-loop views for a rendered frame folder (pieces/<name>/out/<fmt>_<tag>/frames).

  lab.py stills  <outdir>                 named stills from meta.json -> <outdir>/stills/
  lab.py sheet   <outdir> [--every 12]    contact sheets, 4x3 per page, frame numbers burned in
  lab.py onion   <outdir> A B [--step 3]  onion skin of frames A..B (pixel furthest from the median wins)
  lab.py speed   <piece> [--fmt sq]       speed graph of probe 'hero' (+ cue ticks) from out/probe_<fmt>.json
  lab.py pair    <outdir> A B             two frames side by side + abs difference (for "frame 84 vs 85" notes)
"""
import json, sys, pathlib, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def font(sz):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf']:
        try: return ImageFont.truetype(f, sz)
        except OSError: pass
    return ImageFont.load_default()

def frames_of(outdir):
    return sorted((pathlib.Path(outdir) / 'frames').glob('f_*.png'))

def fnum(p): return int(p.stem.split('_')[1])

def label(im, text, sz=None):
    d = ImageDraw.Draw(im); sz = sz or max(14, im.width // 22); f = font(sz)
    w = d.textlength(text, font=f); d.rectangle([0, 0, w + 12, sz + 10], fill=(13, 12, 11)); d.text((6, 4), text, fill=(255, 77, 46), font=f)
    return im

def stills(outdir):
    outdir = pathlib.Path(outdir); meta = json.loads((outdir / 'meta.json').read_text())
    sd = outdir / 'stills'; sd.mkdir(exist_ok=True)
    scale = meta['fps'] / meta.get('fps_design', meta['fps'])
    for name, f in meta.get('stills', {}).items():
        src = outdir / 'frames' / f'f_{int(f):05d}.png'
        if src.exists(): Image.open(src).save(sd / f'{name}.png'); print('still', name)

def sheet(outdir, every=12, cols=4, rows=3, thumb=360):
    outdir = pathlib.Path(outdir); fr = [p for p in frames_of(outdir) if fnum(p) % every == 0]
    sd = outdir / 'sheets'; sd.mkdir(exist_ok=True)
    per = cols * rows
    for page in range(math.ceil(len(fr) / per)):
        chunk = fr[page * per:(page + 1) * per]
        im0 = Image.open(chunk[0]); tw = thumb; th = round(thumb * im0.height / im0.width)
        S = Image.new('RGB', (cols * tw + (cols + 1) * 6, rows * th + (rows + 1) * 6), (40, 40, 40))
        for i, p in enumerate(chunk):
            im = Image.open(p).convert('RGB').resize((tw, th), Image.LANCZOS); label(im, f'f{fnum(p):03d}', 22)
            S.paste(im, (6 + (i % cols) * (tw + 6), 6 + (i // cols) * (th + 6)))
        out = sd / f'contact_{page + 1:02d}_f{fnum(chunk[0]):03d}-f{fnum(chunk[-1]):03d}.png'; S.save(out); print(out)

def onion(outdir, a, b, step=3):
    outdir = pathlib.Path(outdir)
    fr = [p for p in frames_of(outdir) if a <= fnum(p) <= b and (fnum(p) - a) % step == 0]
    st = np.stack([np.asarray(Image.open(p).convert('RGB'), dtype=np.float32) for p in fr])
    med = np.median(st, axis=0)
    dev = np.abs(st - med).sum(axis=3)
    idx = dev.argmax(axis=0)
    out = np.take_along_axis(st, idx[None, :, :, None].repeat(3, axis=3), axis=0)[0]
    im = label(Image.fromarray(out.astype(np.uint8)), f'onion f{a}-f{b} step {step}')
    p = outdir / 'sheets' / f'onion_f{a:03d}-f{b:03d}.png'; p.parent.mkdir(exist_ok=True); im.save(p); print(p)

def pair(outdir, a, b):
    outdir = pathlib.Path(outdir)
    A = Image.open(outdir / 'frames' / f'f_{a:05d}.png').convert('RGB'); B = Image.open(outdir / 'frames' / f'f_{b:05d}.png').convert('RGB')
    d = np.abs(np.asarray(A, dtype=np.int16) - np.asarray(B, dtype=np.int16)).astype(np.uint8) * 4
    S = Image.new('RGB', (A.width * 3, A.height)); S.paste(label(A, f'f{a}'), (0, 0)); S.paste(label(B, f'f{b}'), (A.width, 0)); S.paste(label(Image.fromarray(d), 'abs diff x4'), (A.width * 2, 0))
    p = outdir / 'sheets' / f'pair_f{a:03d}_f{b:03d}.png'; p.parent.mkdir(exist_ok=True); S.save(p); print(p)

def speed(piece, fmt='sq'):
    piece = pathlib.Path(piece); data = json.loads((piece / 'out' / f'probe_{fmt}.json').read_text())
    meta, frames = data['meta'], data['frames']; fps = meta['fps']; n = len(frames)
    series = {}
    for key in frames[0]:
        v0 = frames[0][key]
        if key == 'hero' or (isinstance(v0, list) and len(v0) == 2 and all(isinstance(x, (int, float)) for x in v0)):
            P = np.array([fr[key] for fr in frames], dtype=float)
            d = np.roll(P, -1, axis=0) - P; series[key] = np.hypot(d[:, 0], d[:, 1]) * fps
        elif isinstance(v0, (int, float)) and not isinstance(v0, bool):
            P = np.array([fr[key] for fr in frames], dtype=float)
            series[key] = P if 'speed' in key.lower() else np.abs(np.roll(P, -1) - P) * fps   # *speed* keys are already speeds
    W, H, pad = 1400, 260 * max(1, len(series)), 60
    im = Image.new('RGB', (W, H + 40), (239, 237, 232)); d = ImageDraw.Draw(im); f = font(16)
    cues = [c['f'] for c in meta.get('cues', [])]
    for k, (name, s) in enumerate(series.items()):
        y0 = 20 + k * 260; top = s.max() or 1
        d.text((pad, y0), f'{name} speed (units/s)  max {top:.3f}', fill=(13, 12, 11), font=f)
        for c in cues: x = pad + (W - 2 * pad) * c / n; d.line([x, y0 + 24, x, y0 + 240], fill=(212, 175, 105))
        pts = [(pad + (W - 2 * pad) * i / n, y0 + 240 - 210 * s[i] / top) for i in range(n)]
        d.line(pts, fill=(255, 77, 46), width=2)
        for fr in range(0, n, 60): x = pad + (W - 2 * pad) * fr / n; d.text((x, y0 + 242), f'f{fr}', fill=(90, 90, 90), font=font(12))
    p = piece / 'out' / f'speed_{fmt}.png'; im.save(p); print(p)

if __name__ == '__main__':
    a = sys.argv[1:]; cmd = a[0]
    kw = {}
    if '--every' in a: kw['every'] = int(a[a.index('--every') + 1])
    if cmd == 'stills': stills(a[1])
    elif cmd == 'sheet': sheet(a[1], **kw)
    elif cmd == 'onion': onion(a[1], int(a[2]), int(a[3]), int(a[a.index('--step') + 1]) if '--step' in a else 3)
    elif cmd == 'pair': pair(a[1], int(a[2]), int(a[3]))
    elif cmd == 'speed': speed(a[1], a[a.index('--fmt') + 1] if '--fmt' in a else 'sq')
