"""Step 2b - narration loudness envelope -> <ep>/env.js  (const ENV=[...] at 60 fps, 0..1, peak-normalised).
Load in the page with <script src="env.js"></script> before your page script; drive waveforms with fx.wave()/ENV.
usage: python3 envelope.py <episode_dir> [--fps 60]"""
import argparse, os, subprocess, numpy as np
ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('--fps', type=int, default=60); a = ap.parse_args()
sr = 16000
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(a.ep, 'voice.wav'), '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
hop = sr // a.fps; n = len(x) // hop
rms = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1) + 1e-12)
db = 20 * np.log10(rms); env = np.clip((db + 50) / 40, 0, 1)            # -50 dBFS -> 0, -10 dBFS -> 1
env = np.convolve(env, np.ones(3) / 3, 'same'); env /= max(env.max(), 1e-6)
open(os.path.join(a.ep, 'env.js'), 'w').write('const ENV=[' + ','.join(f'{v:.3f}' for v in env) + '];const ENV_FPS=%d;' % a.fps)
print('env.js', n, 'frames')
