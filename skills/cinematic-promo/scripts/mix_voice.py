"""Duck music under narration and set narration ~+16 dB over music, then master to -14 LUFS.
usage: CP_WORK=<dir> python3 mix_voice.py --music music.wav [--voice voice.wav] [--target-db 16] [--duck-db 14]
writes <work>/mix.wav and prints the measured voice-over-music dB while speech is on. Fails (exit 2) if below target-2."""
import os, sys, argparse, subprocess, numpy as np, soundfile as sf
from common import work
p = argparse.ArgumentParser(); p.add_argument('--music', required=True); p.add_argument('--voice', default=''); p.add_argument('--target-db', type=float, default=16); p.add_argument('--duck-db', type=float, default=14)
o = p.parse_args(); W = work(); vp = o.voice or os.path.join(W, 'voice.wav')
m, sr = sf.read(o.music); v, vsr = sf.read(vp)
if m.ndim == 1: m = np.stack([m, m], 1)
if v.ndim > 1: v = v.mean(1)
if vsr != sr: v = np.interp(np.arange(int(len(v) * sr / vsr)) * vsr / sr, np.arange(len(v)), v)
n = max(len(m), len(v)); m = np.pad(m, ((0, n - len(m)), (0, 0))); v = np.pad(v, (0, n - len(v)))
k = int(.12 * sr); env = np.convolve(np.abs(v), np.ones(k) / k, 'same'); env = np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)
r = np.exp(-1 / (.3 * sr)); g = np.zeros_like(env); y = 0.
for i in range(len(env)): y = env[i] if env[i] > y else r * y + (1 - r) * env[i]; g[i] = y
la = int(.04 * sr); g = np.maximum(np.concatenate([g[la:], np.zeros(la)]), g)  # 40 ms look-ahead
duck = 10 ** (-o.duck_db * np.clip(g * 1.5, 0, 1) / 20)
vr = v / np.sqrt(np.mean(v[np.abs(v) > 1e-4] ** 2)); mr = m / np.sqrt(np.mean(m ** 2)); on = g > .5
md = mr * duck[:, None]; cur = 20 * np.log10(np.sqrt(np.mean(vr[on] ** 2)) / np.sqrt(np.mean(md.mean(1)[on] ** 2)))
mg = 10 ** ((cur - o.target_db) / 20); mix = md * mg + np.stack([vr, vr], 1)
raw = os.path.join(W, 'mix_raw.wav'); out = os.path.join(W, 'mix.wav')
sf.write(raw, (mix / np.abs(mix).max() * .9).astype(np.float32), sr)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(sr), out], check=True)
got = 20 * np.log10(np.sqrt(np.mean(vr[on] ** 2)) / np.sqrt(np.mean((md * mg).mean(1)[on] ** 2)))
print(f'voice over music {got:.1f} dB (target {o.target_db}) -> {out}')
sys.exit(0 if got >= o.target_db - 2 else 2)
