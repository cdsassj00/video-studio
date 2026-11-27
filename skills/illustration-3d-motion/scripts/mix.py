#!/usr/bin/env python3
"""Voice + ducked BGM + frame-synced SFX -> loudness-normalised 48 kHz WAV, then mux with the silent render.

  python mix.py <piece-dir> --video <silent.mp4> --music <bgm.mp3> --sfx <sfx-dir> --out <final.mp4>

- Cues come from the render's meta.json (= window.META.cues: {t, kind, gain}); each SFX starts 1 frame after
  its visual event (sound slightly after the picture reads as "caused by" it). 'riser' is placed so it ENDS on
  its cue; 'whoosh' starts 0.12 s early.
- Music: -5 dB base, about -18 dB under the voice (40 ms attack, 300 ms release), 3 s fade-out to silence at the
  end, 0.1 s fade-in. Voice is never touched, so lines cannot overlap.
- Two-pass loudnorm to -14 LUFS, true peak -2 dBTP (gate is -1.5), 48 kHz; final video re-encoded H.264 Main.
"""
import os, sys, json, glob, argparse, subprocess, wave
import numpy as np
ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--video', required=True); ap.add_argument('--music', required=True)
ap.add_argument('--sfx', required=True); ap.add_argument('--out', required=True); ap.add_argument('--fps', type=float, default=30)
a = ap.parse_args(); D = os.path.abspath(a.dir); SR = 48000
def dec(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
meta = json.load(open(os.path.join(os.path.dirname(os.path.abspath(a.video)), 'meta.json')))
dur = meta['duration']; N = int(dur * SR)
voice = np.zeros((N, 2), np.float32); nar = dec(os.path.join(D, 'narration.wav'))[:N]; voice[:len(nar)] = nar
S = {}
for f in glob.glob(os.path.join(a.sfx, '*.mp3')) + glob.glob(os.path.join(a.sfx, '*.wav')):
    x = dec(f); S[os.path.splitext(os.path.basename(f))[0]] = x / max(1e-6, np.abs(x).max()) * .5
sfx = np.zeros((N, 2), np.float32); missing = set()
for c in meta.get('cues', []):
    x = S.get(c['kind'])
    if x is None: missing.add(c['kind']); continue
    t = c['t'] + 1 / a.fps
    if c['kind'] == 'riser': t = c['t'] - len(x) / SR + 1 / a.fps
    if c['kind'] == 'whoosh': t -= .12
    o = int(max(0, t) * SR); e = min(N, o + len(x)); sfx[o:e] += x[:e - o] * c.get('gain', 1)
if missing: print('no sound file for cue kinds:', missing)
mus = dec(a.music)[:N]; mus = np.pad(mus, ((0, N - len(mus)), (0, 0))) if len(mus) < N else mus
env = np.abs(voice).max(1); k = np.convolve(env, np.ones(int(.04 * SR)) / int(.04 * SR), 'same')
act = (k > .015).astype(np.float32); sm = np.clip(np.convolve(act, np.ones(int(.3 * SR)) / int(.3 * SR), 'same') * 1.6, 0, 1)
g = 10 ** ((-5 - 13 * sm) / 20); t = np.arange(N) / SR
g *= np.clip((dur - t) / 3.0, 0, 1) ** 1.4 * np.clip(t / .1, 0, 1)
mix = voice + mus * g[:, None] + sfx * .55; mix /= max(1, np.abs(mix).max() * 1.05)
raw = os.path.join(D, 'mix_raw.wav'); fin = os.path.join(D, 'mix.wav')
with wave.open(raw, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
s = r.stderr; j = json.loads(s[s.rindex('{'):s.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-2:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
      f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', af, '-ar', '48000', fin], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.video, '-i', fin, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-profile:v', 'main',
                '-pix_fmt', 'yuv420p', '-crf', '19', '-preset', 'slow', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
                '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest', '-movflags', '+faststart', a.out], check=True)
m720 = a.out[:-4] + '_m720.mp4'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.out, '-vf', 'scale=720:-2', '-c:v', 'libx264', '-crf', '23', '-preset', 'fast',
                '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', m720], check=True)
print('wrote', a.out, 'and', m720, f"({len(meta.get('cues', []))} cues)")
