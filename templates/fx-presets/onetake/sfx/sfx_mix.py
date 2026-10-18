#!/usr/bin/env python3
"""Beat/keyword-synced SFX mix for fx-presets/onetake.
usage: sfx_mix.py --events out/events.json --narration narration.mp3 --music music.mp3 --video out/video.mp4 --out final.mp4
events.json comes from render.cjs (camera moves -> whoosh, morph start -> whoosh, morph end -> hit, count-up -> tick, pulse/split/roll reactions -> hit/whoosh).
Mix: SFX synthesised on first use (numpy, no assets; events with "dur" get a per-event swish of exactly that length) -> narration + music (sidechain-ducked by narration) + SFX -> loudnorm -14 LUFS / TP -1.5."""
import argparse, json, os, subprocess, wave
import numpy as np
SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))

def wav(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())

def synth():
    rng = np.random.default_rng(3)
    t = np.arange(int(SR * .7)) / SR
    n = rng.standard_normal(len(t)); k = np.ones(64) / 64
    lo = np.convolve(n, k, 'same'); hi = n - np.convolve(n, np.ones(8) / 8, 'same')
    env = np.sin(np.pi * np.clip(t / .7, 0, 1)) ** 2
    sweep = lo * (1 - t / .7) + hi * .35 * (t / .7)
    wav(f'{HERE}/whoosh.wav', sweep * env * 2.2)
    t = np.arange(int(SR * .5)) / SR
    wav(f'{HERE}/hit.wav', (np.sin(2 * np.pi * (55 + 90 * np.exp(-t * 18)) * t) * np.exp(-t * 7) + .25 * rng.standard_normal(len(t)) * np.exp(-t * 40)) * .9)
    t = np.arange(int(SR * .06)) / SR
    wav(f'{HERE}/tick.wav', (np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 90)) * .8)

ap = argparse.ArgumentParser()
for k in ('events', 'narration', 'music', 'video', 'out'): ap.add_argument('--' + k, required=True)
ap.add_argument('--music-gain', type=float, default=.6)
a = ap.parse_args()
if not all(os.path.exists(f'{HERE}/{k}.wav') for k in ('whoosh', 'hit', 'tick')): synth()
ev = json.load(open(a.events))
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a.video]))
inp = ['-i', a.narration, '-i', a.music]; fc = []; lab = []
def scribble(path, d):
    # pen-on-paper swish of EXACTLY d seconds (events with "dur"): filtered noise, ~11 Hz stroke pulses, 25 ms fades -> starts/ends with the line-draw
    rng = np.random.default_rng(5); n = int(SR * d); t = np.arange(n) / SR
    x = rng.standard_normal(n); x = x - np.convolve(x, np.ones(24) / 24, 'same')
    pulse = .55 + .45 * np.abs(np.sin(np.pi * 11 * t))
    fade = np.clip(np.minimum(t, d - t) / .025, 0, 1)
    wav(path, x * pulse * fade * .9)
tmp = []
for i, e in enumerate(ev):
    if e.get('dur'):
        f = f"{a.out}.sc{i}.wav"; scribble(f, float(e['dur'])); tmp.append(f)
    else: f = f"{HERE}/{e['kind']}.wav"
    inp += ['-i', f]; ms = int(round(e['t'] * 1000))
    fc.append(f"[{i+2}]adelay={ms}|{ms},volume={e.get('gain', .5)}[e{i}]"); lab.append(f'[e{i}]')
fc.append(f"{''.join(lab)}amix=inputs={len(lab)}:normalize=0,apad=whole_dur={dur}[fx]")
fc.append(f"[0]aresample=48000,apad=whole_dur={dur},asplit=2[nar][sc]")
fc.append(f"[1]aresample=48000,volume={a.music_gain},apad=whole_dur={dur},afade=t=out:st={dur-1.2}:d=1.2[mus]")
fc.append("[mus][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[duck]")
fc.append(f"[nar][duck][fx]amix=inputs=3:normalize=0,atrim=0:{dur},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
mix = a.out + '.mix.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[a]', '-ac', '2', '-ar', '48000', mix], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.video, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', a.out], check=True)
os.remove(mix); [os.remove(f) for f in tmp]; print('ok', a.out, round(dur, 2), len(ev), 'sfx events')
