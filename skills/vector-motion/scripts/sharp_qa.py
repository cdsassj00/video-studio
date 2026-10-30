"""Step 8 - line sharpness QA at full resolution (never judge from a downscaled preview).
 - every frame PNG must be exactly 1080x1920 (DPR 1, no resampling)
 - decodes the final mp4 at the same timestamps and compares edge energy (Laplacian variance) of mp4 vs PNG;
   ratio < --min (0.80) means the encode blurred hairlines -> lower crf
 - writes 1:1 crops (no scaling) of the busiest 540x540 tile per checked frame to <ep>/qa/ for a human/LLM look
usage: python3 sharp_qa.py <final.mp4> <episode_dir> [--times 2,6,10] [--fps 30]"""
import argparse, glob, os, subprocess, sys, numpy as np
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('ep'); ap.add_argument('--times', default=''); ap.add_argument('--fps', type=float, default=30); ap.add_argument('--min', type=float, default=.8)
o = ap.parse_args(); fr = sorted(glob.glob(os.path.join(o.ep, 'frames', 'f*.png'))); qa = os.path.join(o.ep, 'qa'); os.makedirs(qa, exist_ok=True)
bad = [f for f in fr[::15] if Image.open(f).size != (1080, 1920)]
if bad: print('BAD size', bad[:3]); sys.exit(1)
n = len(fr); ts = [float(x) for x in o.times.split(',')] if o.times else [n / o.fps * k for k in (.15, .35, .55, .75, .9)]
def lapvar(a): a = a.astype(np.float32); l = a[1:-1, 1:-1] * 4 - a[:-2, 1:-1] - a[2:, 1:-1] - a[1:-1, :-2] - a[1:-1, 2:]; return float(l.var())
worst = 9.
for t in ts:
    f = int(round(t * o.fps)); png = os.path.join(o.ep, 'frames', f'f{f:05d}.png')
    if not os.path.exists(png): continue
    ref = np.asarray(Image.open(png).convert('L'))
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', f'{(f + .5) / o.fps:.4f}', '-i', o.video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
    dec = np.frombuffer(raw, np.uint8).reshape(1920, 1080)
    # busiest tile
    best, bx, by = -1, 0, 0
    for y in range(0, 1920 - 540 + 1, 270):
        for x in range(0, 1080 - 540 + 1, 270):
            v = lapvar(ref[y:y + 540, x:x + 540])
            if v > best: best, bx, by = v, x, y
    r = lapvar(dec[by:by + 540, bx:bx + 540]) / (best + 1e-9); worst = min(worst, r)
    Image.open(png).crop((bx, by, bx + 540, by + 540)).save(os.path.join(qa, f'crop_{f:05d}.png'))
    print(f"{'OK ' if r >= o.min else 'BAD'} t={t:5.2f}s edge-energy mp4/png {r:.2f}  crop {bx},{by}")
sys.exit(0 if worst >= o.min else 1)
