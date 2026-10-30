"""Step 4 - music bed + SFX from the page's cue list (cues.json written by render.mjs). Synthesised, no licence issues.
usage: python3 audio.py <episode_dir> [--root 110] [--bpm 96] [--mood light|dark]
writes <ep>/music.wav (music + SFX, stereo 48 kHz). Cue types: tick, hit, pop, swoosh(d), whoosh(d), stamp."""
import argparse, json, os, numpy as np, soundfile as sf
ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('--root', type=float, default=110); ap.add_argument('--bpm', type=float, default=96); ap.add_argument('--mood', default='light')
a = ap.parse_args(); C = json.load(open(os.path.join(a.ep, 'cues.json'))); D = C['dur']; sr = 48000
t = np.arange(int(D * sr)) / sr; mus = np.zeros_like(t); sfx = np.zeros_like(t); rng = np.random.default_rng(1)
def add(buf, s, sig):
    i = int(s * sr); n = min(len(sig), len(buf) - i)
    if n > 0 and i >= 0: buf[i:i + n] += sig[:n]
env = np.clip(t / 2, 0, 1) * np.clip((D - t) / 1.5, 0, 1); r = a.root
for f, v in [(r, .05), (r * 1.5, .03), (r * 2, .02)]: mus += v * np.sin(2 * np.pi * f * t) * env
beat = 60 / a.bpm; sc = [1, 1.189, 1.335, 1.498, 1.782, 2] if a.mood == 'light' else [1, 1.189, 1.335, 1.414, 1.587, 2]
for k, s in enumerate(np.arange(1.0, D - 1.2, beat / 2)):
    f = r * 4 * sc[[0, 2, 4, 3, 1, 4, 5, 2][k % 8]]; tt = np.arange(int(.4 * sr)) / sr; add(mus, s, .035 * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 9))
for s in np.arange(1.0, D - 1.2, beat): tt = np.arange(int(.15 * sr)) / sr; add(mus, s, .12 * np.sin(2 * np.pi * (60 * np.exp(-tt * 20) + 40) * tt) * np.exp(-tt * 25))
for c in C['cues']:
    s, k, d = c['t'], c['type'], c.get('d') or .6
    if k == 'tick': tt = np.arange(int(.03 * sr)) / sr; add(sfx, s, .18 * np.sin(2 * np.pi * 3200 * tt) * np.exp(-tt * 220))
    elif k == 'hit': tt = np.arange(int(.08 * sr)) / sr; add(sfx, s, .3 * np.sin(2 * np.pi * 1500 * tt) * np.exp(-tt * 80) + .1 * rng.standard_normal(len(tt)) * np.exp(-tt * 120))
    elif k in ('swoosh', 'whoosh'):
        n = int(d * sr); x = np.convolve(rng.standard_normal(n), np.ones(24) / 24, 'same'); add(sfx, s, .5 * x * np.sin(np.linspace(0, np.pi, n)) ** 2)
    elif k == 'pop': tt = np.arange(int(.25 * sr)) / sr; add(sfx, s, .35 * np.sin(2 * np.pi * (900 * np.exp(-tt * 18) + 220) * tt) * np.exp(-tt * 14))
    elif k == 'stamp': tt = np.arange(int(.5 * sr)) / sr; add(sfx, s, .6 * np.sin(2 * np.pi * (120 * np.exp(-tt * 8) + 50) * tt) * np.exp(-tt * 9) + .15 * rng.standard_normal(len(tt)) * np.exp(-tt * 40))
y = mus / (np.abs(mus).max() + 1e-9) * .7 + sfx / (np.abs(sfx).max() + 1e-9) * .5; y = y / np.abs(y).max() * .9
sf.write(os.path.join(a.ep, 'music.wav'), np.stack([y, y], 1).astype(np.float32), sr); print('music.wav', round(D, 2), 's,', len(C['cues']), 'cues')
