#!/usr/bin/env python3
"""motion-lab sound: every sound is synthesized here in numpy. No samples.

  sound.py <piece> [--fmt sq]      reads out/probe_<fmt>.json (META.cues, META.sound), writes out/audio/

Rules it enforces (from the lab notebook):
  * each transient hit starts exactly 1 frame after its visual event, cosine phase, so the first waveform
    peak is sample 0 of the hit = frame f+1;
  * sample cues {f, kind: 'sample', file: 'sfx/x.wav', align: 'onset'|'peak'|'start', thresh_db: -20, transient: true}
    are moved earlier by their measured leading quiet part (core/onset.py) so the AUDIBLE onset (or the peak) lands
    on frame f+1; synthesized cues accept the same "align" (default: none = sample 0, old behaviour);
  * hits sit 3-6 dB over the bed, K-weighted (BS.1770 K filter), solved per hit (target 4.5 dB);
  * phone band (200 Hz - 6 kHz) energy share is reported per hit;
  * loop-seamless: bed partials snapped to whole cycles per loop, beat hits placed per beat from n*60/BPM,
    hit tails wrapped circularly, every filter/limiter run on the tiled signal (steady state);
  * -14 LUFS integrated, 4x-oversampled true-peak limiter at -1.5 dBTP so the decoded AAC stays under -1 dBTP.
"""
import json, sys, pathlib, math
import numpy as np
from scipy.signal import lfilter, resample_poly, butter, sosfilt
from scipy.ndimage import minimum_filter1d
import wave
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))   # repo root, for core.onset

SR = 48000

# ---------- measurement ----------
def kfilter(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x))

def circ(fn, x):
    """apply a causal filter to a loop in steady state: run on 3 copies, keep the middle"""
    n = len(x); y = fn(np.concatenate([x, x, x])); return y[n:2 * n]

def lufs(x, loop=True):
    """BS.1770-4 integrated loudness (mono treated as one channel; stereo summed per channel)"""
    if x.ndim == 1: x = x[:, None]
    z = np.stack([circ(kfilter, x[:, c]) if loop else kfilter(x[:, c]) for c in range(x.shape[1])], 1)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    ms = np.array([np.sum(np.mean(z[i:i + blk] ** 2, 0)) for i in range(0, len(z) - blk + 1, hop)])
    L = -0.691 + 10 * np.log10(ms + 1e-20)
    g = ms[L > -70]; Lr = -0.691 + 10 * np.log10(np.mean(g) + 1e-20) - 10
    g2 = ms[(L > -70) & (L > Lr)]
    return -0.691 + 10 * np.log10(np.mean(g2) + 1e-20)

def true_peak_db(x):
    if x.ndim == 1: x = x[:, None]
    m = max(np.max(np.abs(resample_poly(np.concatenate([x[:, c]] * 3), 4, 1)[len(x) * 4:2 * len(x) * 4])) for c in range(x.shape[1]))
    return 20 * np.log10(m + 1e-12)

def band_share(h, lo=200, hi=6000):
    X = np.abs(np.fft.rfft(h, n=max(len(h), 4096))) ** 2; f = np.fft.rfftfreq(max(len(h), 4096), 1 / SR)
    return float(X[(f >= lo) & (f <= hi)].sum() / (X.sum() + 1e-20))

def klevel(sig, s0, s1):
    return 10 * np.log10(np.mean(sig[s0:s1] ** 2) + 1e-20)

# ---------- synth atoms (all start at their peak: cosine phase, instant attack) ----------
def t_(dur): return np.arange(int(dur * SR)) / SR
def expd(t, tau): return np.exp(-t / tau)
def sweep_cos(f0, f1, dur, k=6.0):
    t = t_(dur); f = f1 + (f0 - f1) * np.exp(-k * t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR; ph -= ph[0]
    return np.cos(ph), t
def noise(n, seed): return np.random.default_rng(seed).standard_normal(n)
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)
def peak_first(h):
    """force the first sample to be the waveform's largest absolute value (cosine-phase start)"""
    h = h / (np.max(np.abs(h)) + 1e-12)
    if abs(h[0]) < 0.999: h[0] = 1.0 if h[0] >= 0 else -1.0
    return h

PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]
def semis(n): return 2 ** (n / 12)

def hit(kind, seed=0, pitch=0, length_frames=0, fps=60):
    k = kind
    if k == 'thud':      # low body + 2nd harmonic + click so it survives a phone speaker
        c, t = sweep_cos(95, 48, 0.45); h = c * expd(t, 0.13)
        c2, _ = sweep_cos(190, 96, 0.45); h += 0.45 * c2 * expd(t, 0.07)
        h += 0.55 * np.cos(2 * np.pi * 1100 * t) * expd(t, 0.008)
        h += 1.6 * bp(noise(len(t), seed + 31), 280, 1400) * expd(t, 0.035)   # knock: what a phone speaker can play
        h += 0.9 * np.cos(2 * np.pi * 380 * t) * expd(t, 0.06)
        return peak_first(h), True
    if k == 'plip':      # droplet: fast upward chirp
        f = 820 * semis(PENTA[pitch % len(PENTA)]); t = t_(0.12)
        ph = 2 * np.pi * np.cumsum(f * (1 + 0.9 * (1 - np.exp(-t / 0.02)))) / SR; ph -= ph[0]
        h = np.cos(ph) * expd(t, 0.028) + 0.25 * np.cos(2 * ph) * expd(t, 0.012)
        return peak_first(h), True
    if k == 'tick':
        t = t_(0.05); f = 2600 * semis(PENTA[pitch % len(PENTA)] * 0.5)
        h = np.cos(2 * np.pi * f * t) * expd(t, 0.008) + 0.3 * hp(noise(len(t), seed), 3000) * expd(t, 0.003)
        return peak_first(h), True
    if k == 'shimmer':   # glint: bright filtered noise swell + soft cos onset; not a transient
        n = int(length_frames / fps * SR); t = np.arange(n) / SR
        env = np.sin(np.pi * np.clip(t / (n / SR), 0, 1)) ** 2
        h = bp(noise(n, seed + 7), 4000, 9000) * env * 0.6
        h += 0.5 * np.cos(2 * np.pi * 5274 * t) * expd(t, 0.05)
        return peak_first(h), False
    if k == 'swell':
        n = int(length_frames / fps * SR); t = np.arange(n) / SR
        env = (t / (n / SR)) ** 2 * np.exp(-((t / (n / SR) - 1) ** 2) * 0)
        h = lp(noise(n, seed + 3), 1800) * env
        h[0] = 0.0; return h / (np.max(np.abs(h)) + 1e-9), False
    if k == 'bloop':     # liquid merge: sub drop + harmonic + blub
        c, t = sweep_cos(240, 85, 0.6, 5); h = c * expd(t, 0.18)
        c2, _ = sweep_cos(480, 170, 0.6, 5); h += 0.4 * c2 * expd(t, 0.09)
        h += 0.3 * np.cos(2 * np.pi * 1400 * t) * expd(t, 0.01)
        return peak_first(h), True
    if k in ('key', 'keybig'):  # mechanical key: bottom-out thock + plate click
        base = (205 if k == 'key' else 150) * semis(pitch * 0.35); t = t_(0.18)
        h = np.cos(2 * np.pi * base * t) * expd(t, 0.035) + 0.6 * np.cos(2 * np.pi * base * 2.76 * t) * expd(t, 0.012)
        h += 0.55 * bp(noise(len(t), seed + pitch), 2500, 7000) * expd(t, 0.004)
        h += 0.35 * np.cos(2 * np.pi * 3400 * t) * expd(t, 0.003)
        if k == 'keybig': h += 0.25 * bp(noise(len(t), seed + 99), 900, 2500) * expd(t - 0.012, 0.01) * (t > 0.012)
        if k == 'keybig': h += 0.9 * bp(noise(len(t), seed + 77), 350, 1400) * expd(t, 0.025) + 0.6 * np.cos(2 * np.pi * 2 * base * 1.5 * t) * expd(t, 0.03)   # mid body for phone speakers
        return peak_first(h), True
    if k == 'release':   # key top-out: lighter, higher
        t = t_(0.06); h = np.cos(2 * np.pi * 520 * semis(pitch * 0.3) * t) * expd(t, 0.01) + 0.4 * bp(noise(len(t), seed + 5), 3000, 8000) * expd(t, 0.003)
        return peak_first(h), True
    if k == 'boing':     # takeoff: rising sine
        c, t = sweep_cos(260, 620, 0.22, -3); h = c * expd(t, 0.09) * (1 + 0.15 * np.cos(2 * np.pi * 28 * t))
        return peak_first(h), True
    if k == 'land':
        c, t = sweep_cos(150, 70, 0.3); h = c * expd(t, 0.08) + 0.4 * np.cos(2 * np.pi * 300 * t) * expd(t, 0.03)
        h += 0.35 * bp(noise(len(t), seed + 11), 1500, 5000) * expd(t, 0.005)
        h += 1.3 * bp(noise(len(t), seed + 41), 300, 1500) * expd(t, 0.035)    # knock for phone speakers
        h += 0.8 * np.cos(2 * np.pi * 420 * t) * expd(t, 0.05)
        return peak_first(h), True
    if k == 'chime':     # gold diamond lights: bell partials
        t = t_(1.0); f = 1318.5 * semis(pitch)
        h = np.cos(2 * np.pi * f * t) * expd(t, 0.35) + 0.5 * np.cos(2 * np.pi * f * 2.0 * t) * expd(t, 0.18) + 0.25 * np.cos(2 * np.pi * f * 3.01 * t) * expd(t, 0.08)
        return peak_first(h), True
    if k == 'whoosh':
        n = int((length_frames or 12) / fps * SR); t = np.arange(n) / SR; env = np.sin(np.pi * np.clip(t / (n / SR), 0, 1))
        h = bp(noise(n, seed + 21), 600, 3500) * env; h[0] = 0; return h / (np.max(np.abs(h)) + 1e-9), False
    raise ValueError(kind)

# ---------- bed (loop-exact) ----------
def bed(cfg, L, n):
    t = np.arange(n) / SR; bpm = cfg.get('bpm', 120); root = cfg.get('root', 110.0)
    snap = lambda f: max(1, round(f * L)) / L                    # whole cycles per loop
    out = np.zeros(n)
    chord = cfg.get('chord', [0, 7, 10, 14, 15])
    lfo = 0.5 + 0.5 * np.cos(2 * np.pi * snap(1 / L * 2) * t)
    for i, s in enumerate(chord):
        f = snap(root * semis(s))
        out += (0.22 / (1 + 0.4 * i)) * np.sin(2 * np.pi * f * t + i) * (0.7 + 0.3 * lfo)
    out = circ(lambda x: lp(x, cfg.get('pad_lp', 1400)), out)
    beats = int(round(L * bpm / 60))
    sub = np.zeros(n); tick = np.zeros(n)
    for b in range(beats):
        s0 = round(b * 60 / bpm * SR)                            # per beat, never accumulated
        c, tt = sweep_cos(snap(root / 2 * 1.6), snap(root / 2), 0.32, 8); seg = c * expd(tt, 0.11) * 0.5
        idx = (s0 + np.arange(len(seg))) % n; np.add.at(sub, idx, seg)
        if cfg.get('hats', True):
            s1 = round((b + 0.5) * 60 / bpm * SR); hh = hp(noise(int(0.04 * SR), 1000 + b), 7000) * expd(np.arange(int(0.04 * SR)) / SR, 0.008) * 0.08
            idx = (s1 + np.arange(len(hh))) % n; np.add.at(tick, idx, hh)
    return out + sub * cfg.get('sub', 1.0) + tick

# ---------- limiter ----------
def tp_limit(x, ceil_db=-1.5, look_ms=1.5, rel_ms=60):
    n = len(x); x3 = np.concatenate([x, x, x])
    up = np.abs(resample_poly(x3, 4, 1)).reshape(-1, 4).max(1)
    need = np.minimum(1.0, 10 ** (ceil_db / 20) / (up + 1e-12))
    la = int(look_ms / 1000 * SR)
    g = minimum_filter1d(need, size=2 * la + 1, mode='wrap')
    # release smoothing (one-pole up, instant down)
    a = math.exp(-1 / (rel_ms / 1000 * SR)); s = np.empty_like(g); prev = 1.0
    for i in range(len(g)):
        prev = g[i] if g[i] < prev else a * prev + (1 - a) * g[i]; s[i] = prev
    s = minimum_filter1d(s, size=la + 1, mode='wrap')
    return (x3 * s)[n:2 * n]

def write_wav(p, x):
    y = np.clip(x, -1, 1); y = (y * 32767).astype('<i2')
    if y.ndim == 1: y = np.stack([y, y], 1)
    with wave.open(str(p), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())

def build(piece, fmt='sq'):
    piece = pathlib.Path(piece); data = json.loads((piece / 'out' / f'probe_{fmt}.json').read_text())
    meta = data['meta']; fps = meta['fps']; L = meta['duration']; n = int(round(L * SR))
    cfg = dict(meta.get('sound', {})); cfg.setdefault('bpm', meta.get('bpm', 120))
    B = bed(cfg, L, n) * cfg.get('bed_gain', 1.0)
    Bk = circ(kfilter, B)
    mix = B.copy(); report = []; stems = []
    target = cfg.get('hit_db', 4.5)
    cues = sorted(meta['cues'], key=lambda c: c['f'])
    onsets = []
    for ci, c in enumerate(cues):
        if c['kind'] == 'sample':                                # recorded/designed file (core/onset.py)
            from core.onset import load
            h = load(piece / c['file'], SR); h = h / (np.max(np.abs(h)) + 1e-12); transient = c.get('transient', True)
        else:
            h, transient = hit(c['kind'], seed=ci, pitch=c.get('pitch', 0), length_frames=c.get('len', 0), fps=fps)
        on = 0
        if c['kind'] == 'sample' or c.get('align'):
            from core.onset import onset
            on = onset(h, SR, c.get('align', 'onset'), c.get('thresh_db', -20.0))
        onsets.append(on)
        s0 = round((c['f'] + 1) / fps * SR) - on                 # audible onset exactly 1 frame after the visual event
        idx = (s0 + np.arange(len(h))) % n
        stem = np.zeros(n); np.add.at(stem, idx, h)
        if transient:
            s0 += on                                             # windows / QA start at the audible onset (on = 0: unchanged)
            nxt = [round((d['f'] + 1) / fps * SR) for d in cues[ci + 1:] if d['f'] > c['f']]
            w = min(int(0.06 * SR), (nxt[0] - s0) if nxt else int(0.06 * SR)); w = max(w, int(0.012 * SR))
            sk = circ(kfilter, stem); mk = circ(kfilter, mix)
            def delta(gain):
                win = (s0 + np.arange(w)) % n
                return 10 * np.log10(np.mean((mk[win] + gain * sk[win]) ** 2) + 1e-20) - 10 * np.log10(np.mean(Bk[win] ** 2) + 1e-20)
            lo, hi = 0.0, 8.0
            for _ in range(50):
                mid = (lo + hi) / 2
                if delta(mid) < target: lo = mid
                else: hi = mid
            g = (lo + hi) / 2
        else:
            g = 10 ** (c.get('gain', -8) / 20) * np.sqrt(np.mean(B ** 2)) / (np.sqrt(np.mean(h ** 2)) + 1e-9)
        mix += g * stem
        stems.append((c, s0, g * (h[on:] if transient else h), transient))
    # final per-hit delta (with everything in place), phone band share
    mk = circ(kfilter, mix)
    for c, s0, h, tr in stems:
        if not tr: report.append({'f': c['f'], 'kind': c['kind'], 'transient': False}); continue
        oi = onsets[[x[0] for x in stems].index(c)]
        nxt = [s for (_, s, _, _) in stems if s > s0]; w = min(int(0.06 * SR), (min(nxt) - s0) if nxt else int(0.06 * SR)); w = max(w, int(0.012 * SR))
        win = (s0 + np.arange(w)) % n
        d = 10 * np.log10(np.mean(mk[win] ** 2) + 1e-20) - 10 * np.log10(np.mean(Bk[win] ** 2) + 1e-20)
        report.append({'f': c['f'], 'kind': c['kind'], 'transient': True, 'start_s': s0 / SR, 'delta_kdb': round(float(d), 2),
                       'phone_band_share': round(band_share(h), 3), 'align': c.get('align', 'onset' if c['kind'] == 'sample' else 'start'),
                       'onset_ms': round(oi / SR * 1000, 2), 'audible_frame': round(s0 / SR * fps, 3)})
    # loudness: normalise, limit, re-normalise (2 passes)
    y = mix.copy(); ceil = cfg.get('tp_ceiling', -1.5)
    for _ in range(3):
        y *= 10 ** ((-14 - lufs(np.stack([y, y], 1))) / 20); y = tp_limit(y, ceil)   # measured as the dual-mono stereo file we ship (+3.01 dB vs mono)
    final_gain = float(np.sqrt(np.mean(y ** 2)) / (np.sqrt(np.mean(mix ** 2)) + 1e-12))
    out = piece / 'out' / 'audio'; out.mkdir(parents=True, exist_ok=True)
    write_wav(out / f'{piece.name}.wav', y)
    np.savez_compressed(out / 'hits.npz', starts=np.array([s for (_, s, _, tr) in stems if tr]),
                        frames=np.array([c['f'] for (c, _, _, tr) in stems if tr]),
                        **{f'h{i}': h * final_gain for i, (c, s, h, tr) in enumerate([x for x in stems if x[3]])})
    summ = {'lufs': round(lufs(np.stack([y, y], 1)), 2), 'true_peak_dbtp': round(true_peak_db(y), 2), 'samples': n, 'loop_s': L,
            'seam_jump': round(float(abs(y[-1] - y[0])), 5), 'max_interior_step': round(float(np.max(np.abs(np.diff(y)))), 5),
            'seam_ok': bool(abs(y[-1] - y[0]) <= np.max(np.abs(np.diff(y))) + 1e-9),
            'hits': report}
    (out / 'sound_report.json').write_text(json.dumps(summ, indent=1))
    tr = [r for r in report if r.get('transient')]
    print(f"[{piece.name}] LUFS {summ['lufs']}  TP {summ['true_peak_dbtp']} dBTP  hits {len(tr)}  "
          f"delta K-dB {min(r['delta_kdb'] for r in tr):.2f}..{max(r['delta_kdb'] for r in tr):.2f}  "
          f"phone-band share min {min(r['phone_band_share'] for r in tr):.2f}")
    return summ

if __name__ == '__main__':
    a = sys.argv[1:]; build(a[0], a[a.index('--fmt') + 1] if '--fmt' in a else 'sq')
