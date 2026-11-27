#!/usr/bin/env python3
"""Pixel checks on the delivered video for the pitfalls that eyes miss at thumbnail size.

  python frame_check.py <video.mp4> --white 10.2:0.5 [--white T:SECONDS ...] [--max-white 0.15]

--white T:S  every frame from T to T+S must have < max-white of pixels with luma > 0.92
             (a burst that starts as a white blob reads as a glitch, not a hit).
             Put the deliberate white flash LATER than T+S.
(Softness from upscaled art is prevented earlier: gen_image.py refuses < 1080 px and prep_assets.py never
upscales. A pixel sharpness score depends too much on content to be a reliable gate.)
"""
import sys, argparse, subprocess, numpy as np
ap = argparse.ArgumentParser(); ap.add_argument('v'); ap.add_argument('--white', action='append', default=[]); ap.add_argument('--max-white', type=float, default=.15)
ap.add_argument('--fps', type=float, default=30)
a = ap.parse_args()
def frames(t, n, w=1080, h=1920):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', a.v, '-frames:v', str(n), '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.uint8).reshape(-1, h, w).astype(np.float32) / 255
ok = True
for spec in a.white:
    t, s = map(float, spec.split(':')); bad = 0
    for i, f in enumerate(frames(t, max(1, int(s * a.fps)))):
        wr = float((f > .92).mean())
        if wr >= a.max_white: print(f'  [!!] t={t + i / a.fps:.2f}s white {wr:.0%} >= {a.max_white:.0%}'); bad += 1
    ok &= bad == 0; print(f'[{"OK" if bad == 0 else "!!"}] white check {t}..{t + s}s')
sys.exit(0 if ok else 1)
