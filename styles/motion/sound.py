#!/usr/bin/env python3
"""Synthesized sound design for a motion short, driven by episodes/<slug>/sound.json. No sample files.

  python styles/motion/sound.py <episode_dir> <out.wav> [<timeline.json>]
  (normally run by `python -m studio build`; timeline.json defaults to <episode>/build/web/timeline.json)

Mixes narration + beds (ambience/music) + hits (SFX), ducks beds under the voice, writes a 48 kHz stereo WAV.
Loudness is normalized later (scripts/mux.sh, two-pass loudnorm to -14 LUFS, TP -1.5).

Times in sound.json may be numbers (seconds) or strings:
  "w:43"      start of word #43 in words.json        "w:43+0.2"  with offset
  "s:14"      start of scene id 14 (timeline.json)   "e:14-0.3"  end of scene 14
  "k:14"      key (impact) time of scene 14 = the scene's `key` in scenes.js (falls back to its start)
  "end"       video end (narration end + tail)
  "b:12"      beat 12 of episode.json "beat" {"bpm", "offset"} (same grid as scenes.js MS.beat / 'b12')
Beds  : {"type": hum|birds|hooves|murmur|footsteps|rumble|drone|pad|ostinato|warm|heartbeat|plucks|musicbox|tick
                 |typing (typewriter keys, "cps") |marker (intermittent marker squeaks), "from", "to", ...}
Hits  : {"type": clank|knock|boom|riser|bell|bells|whoosh|pop|sparkle|creak
                 |scribble (marker on paper, "dur") |type (one key) |ding (typewriter bell) |paper (rustle)
                 |thunk (cutout placed on paper) |tape (tape tear) |click (UI click: "freq" 1800, "decay" 0.012), "at", "gain", ...}
BGM: when music is on (core/music.py, env SHORTS_MUSIC=1) the musical beds pad|ostinato|drone|warm|plucks|musicbox
       are skipped (add "with_music": true to keep one); foley beds and all hits stay.
Samples: {"type": "sample", "file": "sfx/click.wav" (relative to the episode), "at", "gain", "align": "onset" (default)
         | "peak" | "start", "thresh_db": -20}: the file's leading quiet part is measured (core/onset.py) and the cue is
         moved earlier so the AUDIBLE onset (or the peak, e.g. a reveal's strongest hit) lands on "at". Synthesized hits
         take the same "align" (default none = sample 0, unchanged).
Cue list: every hit is written to build/cues.json (event time/frame, align, onset ms, audible time);
         `python -m studio cues <episode>` prints it beside the visual events.
Hit options: "keep": seconds the hit is NOT ducked under the voice (impacts). "silence": [[a,b],...] dips beds before impacts.
"""
import json, re, subprocess, sys, wave
sys.path.insert(0, __import__('os').path.abspath(__import__('os').path.join(__file__, '..', '..', '..')))   # repo root (core.onset)
import numpy as np
from scipy.signal import lfilter, butter

SR = 48000
import os
ep = sys.argv[1].rstrip('/\\'); out = sys.argv[2]
tl_path = sys.argv[3] if len(sys.argv) > 3 else os.path.join(ep, 'build', 'web', 'timeline.json')
rd = lambda p: json.load(open(p, encoding='utf-8'))
cfg = rd(os.path.join(ep, 'sound.json')) if os.path.exists(os.path.join(ep, 'sound.json')) else {"beds": [], "hits": []}
words = rd(os.path.join(ep, 'words.json'))
TL = rd(tl_path)
TOTAL = TL['duration']; N = int(TOTAL * SR); t = np.arange(N) / SR
SC = {s['id']: s for s in TL['scenes']}
rng = np.random.default_rng(cfg.get('seed', 1))
# shared rule (core/rules/sfx-sync.md): a hit lands N video frames AFTER the visual event it marks. 1 = recommended;
# default 0 keeps old episodes byte-identical. New templates set "hitOffsetFrames": 1.
_ej = os.path.join(ep, 'episode.json'); BEAT = (rd(_ej).get('beat') if os.path.exists(_ej) else None) or None
FPS = float(TL.get('fps', 30)); HOFF = float(cfg.get('hitOffsetFrames', 0)) / FPS

def T(v):
    if isinstance(v, (int, float)): return float(v)
    if v == 'end': return TOTAL
    b = re.fullmatch(r'b:(\d+(?:\.\d+)?)([+-][\d.]+)?', v.replace(' ', ''))
    if b:   # beat n of episode.json "beat" (same grid as MS.beat in scenes.js)
        if not BEAT: raise ValueError(f'{v!r}: episode.json has no "beat": {{"bpm": ...}}')
        return BEAT.get('offset', 0) + float(b.group(1)) * 60 / BEAT['bpm'] + float(b.group(2) or 0)
    m = re.fullmatch(r'([wsek]):(\d+)([+-][\d.]+)?', v.replace(' ', ''))
    if not m: raise ValueError(f'bad time {v!r}')
    k, i, off = m.group(1), int(m.group(2)), float(m.group(3) or 0)
    if k == 'k': base = SC[i].get('key', SC[i]['start'])
    else: base = words[i]['start'] if k == 'w' else (SC[i]['start'] if k == 's' else SC[i]['end'])
    return base + off

# ---------- synth helpers (shared with story-shorts) ----------
def nf(m): return 440 * 2 ** ((m - 69) / 12)
def lp(x, a): return lfilter([a], [1, -(1 - a)], x)
def bp(x, lo, hi, o=2):
    b, a = butter(o, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)
def win(a, b, fi=0.5, fo=0.5): return np.clip((t - a) / fi, 0, 1) * np.clip((b - t) / fo, 0, 1)
def seg(d): n = int(d * SR); return n, np.arange(n) / SR
def noise(n): return rng.standard_normal(n)
ALIGN = [None]   # (mode, thresh_db) while a hit with "align" is being placed; None = place at sample 0 (old)
CUES = []
def add(dst, c, s, pan=0.0, g=1.0):
    if CUES and 'audible_s' not in CUES[-1]:   # first sound of the current hit: measure (report only) / align (opt-in)
        from core.onset import onset
        on = onset(s, SR, *(ALIGN[0] or ('onset', -20.0)))
        if ALIGN[0]: c -= on / SR
        CUES[-1].update(onset_ms=round(on / SR * 1000, 2), start_s=round(c, 4), audible_s=round(c + on / SR, 4))
    i = int(c * SR); m = max(0, min(len(s), N - i))
    if m <= 0 or i < 0: return
    dst[i:i + m, 0] += s[:m] * (1 - pan) * g; dst[i:i + m, 1] += s[:m] * (1 + pan) * g
def pluck(f, g=1.0):
    n, tt = seg(0.7); s = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (6 + 4 * k)) / k for k in range(1, 6))
    return s * np.minimum(1, tt / 0.002) * g
def piano(f, d, g):
    n, tt = seg(d); s = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (1.5 + 1.2 * k)) / k ** 1.3 for k in range(1, 6))
    return s * np.minimum(1, tt / 0.004) * g
def bell(f, g, d=2.5):
    n, tt = seg(d); s = sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / dd) for r, a, dd in [(1, 1, 1.1), (2.76, .3, .3), (5.4, .12, .08), (2.0, .2, .7)])
    return s * np.minimum(1, tt / 0.002) * g
def boom(g=1.0, bellm=74):
    n, tt = seg(3.0); s = np.sin(2 * np.pi * (42 + 60 * np.exp(-tt / 0.06)) * tt) * np.exp(-tt / 0.9)
    s += lp(noise(n), 0.05) * np.exp(-tt / 0.3) * 0.6
    if bellm: s += sum(a * np.sin(2 * np.pi * nf(bellm) * r * tt) * np.exp(-tt / d) for r, a, d in [(1, .25, 1.6), (2.76, .1, .4), (2.0, .08, .9)])
    return s * np.minimum(1, tt / 0.003) * g
def riser(d, g=0.35):
    n, tt = seg(d); x = tt / tt[-1]
    return bp(noise(n), 400, 5000) * x ** 2.5 * g + np.sin(2 * np.pi * np.cumsum(200 + 700 * x ** 2) / SR) * x ** 2 * 0.08
def clank(g=0.4, f=1500):
    n, tt = seg(0.4)
    return (bp(noise(n), f * 0.6, f * 3) * np.exp(-tt / 0.02) + sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / d) for r, a, d in [(1, .4, .12), (1.57, .25, .08), (2.3, .15, .05)])) * g
def knock(g=0.4):
    n, tt = seg(0.2); return (np.sin(2 * np.pi * 150 * tt) * np.exp(-tt / 0.03) + bp(noise(n), 300, 3000) * np.exp(-tt / 0.02)) * g
def whoosh(d=1.0, g=0.25):
    n, tt = seg(d); return bp(noise(n), 300, 3000) * np.sin(np.pi * tt / tt[-1]) * g
def pop(g=0.3, f=900):
    n, tt = seg(0.12); return np.sin(2 * np.pi * f * (1 + 2 * np.exp(-tt / 0.01)) * tt) * np.exp(-tt / 0.03) * g

def scribble(d=0.8, g=0.25):
    """felt marker on paper: band noise with stroke-rate amplitude wobble (a few strokes per second)."""
    n, tt = seg(d); rate = rng.uniform(4.5, 7.0)
    am = np.abs(np.sin(np.pi * rate * tt + rng.uniform(0, 3))) ** 1.5
    x = bp(noise(n), 1800, 7000) * 0.6 + bp(noise(n), 500, 1500) * 0.4
    return x * am * np.minimum(1, tt / 0.02) * np.minimum(1, (tt[-1] - tt) / 0.05) * g
def typekey(g=0.3):
    n, tt = seg(0.09); f = rng.uniform(1800, 2600)
    return (bp(noise(n), 1500, 6000) * np.exp(-tt / 0.008) * 0.8 + np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.012) * 0.3
            + np.sin(2 * np.pi * 180 * tt) * np.exp(-tt / 0.02) * 0.5) * g
def rustle(d=0.5, g=0.25):
    n, tt = seg(d); return bp(noise(n), 1200, 6000) * (0.4 + 0.6 * np.abs(np.sin(np.pi * 9 * tt))) * np.sin(np.pi * tt / tt[-1]) * g

def bed(b):
    typ = b['type']; a = T(b.get('from', 0)); z = T(b.get('to', 'end')); g = b.get('gain', 1.0)
    fi, fo = b.get('fade', [0.3, 0.3]) if isinstance(b.get('fade'), list) else (b.get('fade', 0.3),) * 2
    w = win(a, z, fi, fo); st = np.zeros((N, 2))
    if typ == 'hum':
        st += ((0.5 * np.sin(2 * np.pi * 60 * t) + lp(noise(N), 0.02) * 1.5) * w)[:, None] * 0.12
    elif typ == 'birds':
        for c in np.sort(rng.uniform(a, z, b.get('n', 8))):
            n, tt = seg(0.12); f0 = rng.uniform(2800, 4200)
            add(st, c, np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.25 * np.sin(2 * np.pi * 18 * tt))) / SR) * np.sin(np.pi * tt / tt[-1]) * 0.04, rng.uniform(-.6, .6))
    elif typ == 'hooves':
        for c in np.arange(a, z, 0.32): add(st, c, knock(0.12), -0.4); add(st, c + 0.1, knock(0.08), -0.4)
    elif typ == 'murmur':
        m = bp(noise(N), 250, 1800) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.7 * t)) * w; st += np.stack([m, m * 0.9], 1) * 0.10
    elif typ == 'footsteps':
        for c in np.sort(rng.uniform(a, z, b.get('n', 90))): add(st, c, knock(rng.uniform(0.05, 0.12)), rng.uniform(-.7, .7))
    elif typ == 'rumble':
        r = lp(lp(noise(N), 0.01), 0.02) * 10 * w; st += np.stack([r, r], 1) * 0.2
    elif typ == 'drone':
        st += (sum(gg * np.sin(2 * np.pi * nf(m) * t) for m, gg in b.get('notes', [[38, 1], [45, .5], [50, .3]])) * 0.08 * w)[:, None]
    elif typ == 'pad':
        x = np.zeros(N)
        for m in b.get('notes', [45, 52, 57, 60]):
            for det in (-0.08, 0.08): x += np.sin(2 * np.pi * nf(m) * 2 ** (det / 12) * t + 0.2 * np.sin(2 * np.pi * 0.2 * t))
        st += (lp(x, 0.1) * 0.032 * w)[:, None]
    elif typ == 'ostinato':
        seq = b.get('notes', [57, 64, 60, 64]); c = a; k = 0
        while c < z: add(st, c, piano(nf(seq[k % len(seq)]), 1.2, 0.10), 0.2 * np.sin(k)); c += b.get('step', 0.36); k += 1
    elif typ == 'plucks':
        for k, (m, d) in enumerate(b['notes']): add(st, a + d, pluck(nf(m), 0.18), 0.3 * np.sin(k))
    elif typ == 'warm':
        syn = np.zeros(N)
        for m, gg in [(41, 1), (48, .6), (53, .45), (57, .3), (60, .2)]:
            for det in (-0.1, 0.1): ph = (t * nf(m) * 2 ** (det / 12)) % 1.0; syn += gg * (2 * ph - 1) * 0.5
        syn = lp(lp(syn, 0.03), 0.03) * 0.30 * win(a, z, 0.8, 0.5); st += np.stack([syn * 0.95, syn * 1.05], 1)
    elif typ == 'heartbeat':
        for c in np.arange(a, z, b.get('every', 0.6)):
            for d, gg in [(0, 1), (0.16, 0.6)]:
                n, tt = seg(0.25); add(st, c + d, np.sin(2 * np.pi * (55 + 25 * np.exp(-tt / 0.03)) * tt) * np.exp(-tt / 0.08) * 0.35 * gg, 0)
    elif typ == 'typing':
        cps = b.get('cps', 12); c = a
        while c < z: add(st, c, typekey(0.18), rng.uniform(-.3, .3)); c += rng.uniform(0.6, 1.4) / cps
    elif typ == 'marker':
        c = a
        while c < z: d = min(z - c, rng.uniform(0.35, 0.9)); add(st, c, scribble(d, 0.16), rng.uniform(-.2, .2)); c += d + rng.uniform(0.1, 0.35)
    elif typ == 'tick':
        for c in np.arange(a, z, b.get('every', 0.5)): add(st, c, pop(0.08, 2400), 0)
    elif typ == 'musicbox':
        c = a; L = np.zeros(N); R = np.zeros(N)
        for k2, (mm, bt) in enumerate(b['melody']):
            if c > min(z, TOTAL - 1.0): break
            n, tt = seg(2.2); f = nf(mm)
            s = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt / 0.12) + 0.15 * np.sin(2 * np.pi * f * 5.4 * tt) * np.exp(-tt / 0.05))
            s *= np.exp(-tt / 0.8) * np.minimum(1, tt / 0.002) * 0.04
            i = int(c * SR); m2 = max(0, min(n, N - i)); pan = 0.35 * np.sin(1.3 * k2)
            L[i:i + m2] += s[:m2] * (1 - pan); R[i:i + m2] += s[:m2] * (1 + pan); c += bt * 0.5
        for d, gg in [(0.29, 0.3), (0.58, 0.15)]:
            k = int(d * SR); L2 = L.copy(); R2 = R.copy(); L[k:] += gg * R2[:-k]; R[k:] += gg * L2[:-k]
        st += np.stack([L, R], 1) * 2.0
    else: raise ValueError('unknown bed ' + typ)
    return st * g

def hit(h, dst):
    typ = h['type']; c = T(h['at']) + HOFF; g = h.get('gain', 1.0); pan = h.get('pan', 0)
    al = h.get('align', 'onset' if typ == 'sample' else None)
    ALIGN[0] = (al, h.get('thresh_db', -20.0)) if al and al != 'start' else None
    CUES.append({'type': typ, 'at': h['at'], 'event_s': round(T(h['at']), 4), 'event_frame': round(T(h['at']) * FPS, 2),
                 'offset_frames': cfg.get('hitOffsetFrames', 0), 'align': al or 'start'})
    try: _hit(typ, h, dst, c, g, pan)
    finally: ALIGN[0] = None
    if 'audible_s' in CUES[-1]: CUES[-1]['audible_frame'] = round(CUES[-1]['audible_s'] * FPS, 2)

def _hit(typ, h, dst, c, g, pan):
    if typ == 'sample':
        from core.onset import load
        x = load(os.path.join(ep, h['file']), SR); add(dst, c, x / (np.max(np.abs(x)) + 1e-12) * 0.45 * g, pan)
    elif typ == 'clank': add(dst, c, clank(0.5 * g, h.get('freq', 1200)), pan)
    elif typ == 'knock': add(dst, c, knock(0.4 * g), pan)
    elif typ == 'boom': add(dst, c, boom(0.75 * g, h.get('bell', 74)), pan)
    elif typ == 'riser': d = h.get('dur', 1.0); add(dst, c - d, riser(d, 0.35 * g), pan)   # ends AT the time
    elif typ == 'bell': add(dst, c, bell(nf(h.get('note', 57)), 0.12 * g, h.get('dur', 3.5)), pan)
    elif typ == 'bells':
        for k, m in enumerate(h.get('notes', [84, 88, 91])): add(dst, c + k * h.get('step', 0.08), bell(nf(m), 0.08 * g), 0.2 * (k - 1))
    elif typ == 'whoosh': add(dst, c, whoosh(h.get('dur', 1.0), 0.25 * g), pan)
    elif typ == 'pop': add(dst, c, pop(0.3 * g, h.get('freq', 900)), pan)
    elif typ == 'sparkle':
        for k, m in enumerate(h.get('notes', [88, 91, 96])): add(dst, c + k * 0.09, bell(nf(m), 0.05 * g, 1.2), 0.3)
    elif typ == 'creak':
        n, tt = seg(0.8); add(dst, c, bp(noise(n), 600, 1400) * (0.5 + 0.5 * np.sin(2 * np.pi * 25 * tt)) * np.sin(np.pi * tt / tt[-1]) * 0.3 * g, pan)
    elif typ == 'scribble': add(dst, c, scribble(h.get('dur', 0.8), 0.25 * g), pan)
    elif typ == 'type': add(dst, c, typekey(0.3 * g), pan)
    elif typ == 'ding': add(dst, c, bell(nf(h.get('note', 93)), 0.10 * g, 1.2), pan)
    elif typ == 'paper': add(dst, c, rustle(h.get('dur', 0.5), 0.3 * g), pan)
    elif typ == 'thunk':
        n, tt = seg(0.25); add(dst, c, (np.sin(2 * np.pi * (110 + 60 * np.exp(-tt / 0.02)) * tt) * np.exp(-tt / 0.05) + lp(noise(n), 0.2) * np.exp(-tt / 0.03) * 0.4) * 0.35 * g, pan)
    elif typ == 'tape':
        n, tt = seg(0.35); add(dst, c, bp(noise(n), 2000, 9000) * (0.3 + 0.7 * (rng.random(n) > 0.7)) * np.exp(-tt / 0.15) * 0.25 * g, pan)
    elif typ == 'click':   # UI click: decaying sine, cosine phase (peak-first), default 1800 Hz, 60 ms
        n, tt = seg(h.get('dur', 0.06)); add(dst, c, np.cos(2 * np.pi * h.get('freq', 1800) * tt) * np.exp(-tt / h.get('decay', 0.012)) * 0.45 * g, pan)
    else: raise ValueError('unknown hit ' + typ)

st = np.zeros((N, 2)); hits = np.zeros((N, 2))
MUSIC_ON = os.environ.get('SHORTS_MUSIC') == '1'      # BGM (core/music.py) replaces the musical beds
MUSICAL = ('pad', 'ostinato', 'drone', 'warm', 'plucks', 'musicbox')
for b in cfg.get('beds', []):
    if MUSIC_ON and b.get('type') in MUSICAL and not b.get('with_music'):
        continue
    st += bed(b)
for h in cfg.get('hits', []): hit(h, hits)
gate = np.ones(N)
for a, z in cfg.get('silence', []): gate *= 1 - 0.9 * win(T(a), T(z), 0.05, 0.05)
st *= gate[:, None]
# mix with narration: duck beds under the voice, keep impacts loud
fade = np.clip((TOTAL - t) / 0.5, 0, 1)[:, None]; st *= fade; hits *= fade
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ep, 'narration.mp3'), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.int16).astype(float) / 32768; voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
def movavg(x, n):   # centered moving average via cumsum (np.convolve with a 7k-tap kernel takes minutes)
    c = np.cumsum(np.concatenate([np.zeros(n // 2 + 1), x, np.zeros(n - n // 2)]))
    return (c[n:n + len(x)] - c[:len(x)]) / n
env = movavg(np.abs(voice), int(0.15 * SR))
duck = movavg((env > 0.01).astype(float), int(0.3 * SR))
g = 1 - 0.5 * duck; gh = 1 - 0.15 * duck
mask = np.zeros(N)
for h in cfg.get('hits', []):
    if h.get('keep'): a = int(T(h['at']) * SR); mask[a:a + int(h['keep'] * SR)] = np.maximum(mask[a:a + int(h['keep'] * SR)], h.get('keepLevel', 1.0))
gh = np.maximum(gh, mask)
mix = voice[:, None] + st * cfg.get('bedLevel', 0.30) * g[:, None] + hits * cfg.get('hitLevel', 0.45) * gh[:, None]
mix *= 0.9 / np.max(np.abs(mix))
json.dump({'fps': FPS, 'hitOffsetFrames': cfg.get('hitOffsetFrames', 0), 'cues': CUES},
          open(os.path.join(os.path.dirname(os.path.abspath(out)), 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
wv = wave.open(out, 'wb'); wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((mix * 32767).astype(np.int16).tobytes()); wv.close()
print(f'✓ {out} ({TOTAL}s, {len(cfg.get("beds", []))} beds, {len(cfg.get("hits", []))} hits)')
