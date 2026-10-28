# round-2 music production on real samples (lemo-opuscar sampler): drums, bass, chords, sidechain, reverb, master
import sys, numpy as np, soundfile as sf
import os; sys.path.insert(0, os.environ.get('LEMO_HOME', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'vendor', 'lemo-opuscar')))
from core.audio import sampler as S
from core.audio.sfx import SR
S.seed(7)
class Song:
    def __init__(s, dur, bpm): s.dur, s.bpm, s.B = dur, bpm, 60 / bpm; n = int((dur + 4) * SR); s.bus = {k: np.zeros((n, 2), np.float32) for k in ('drums', 'bass', 'music', 'fx')}; s.kicks = []
    def put(s, bus, x, t, g=1., pan=0.):
        if x is None or t < 0: return
        x = np.asarray(x, np.float32);
        if x.ndim == 1: x = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1)
        i = int(t * SR); b = s.bus[bus]; m = min(len(x), len(b) - i)
        if m > 0: b[i:i + m] += x[:m] * g
    def hit(s, var, t, vel=.8, g=1., pan=0.):
        s.put('drums', S.hit('drum_kit', var, vel), t, g, pan)
        if var.startswith('kick'): s.kicks.append(t)
    def note(s, inst, p, t, d, vel=.7, g=1., pan=0., bus='music', **k): s.put(bus, S.note(inst, p, d, vel=vel, **k), t, g, pan)
    def chord(s, inst, ps, t, d, vel=.6, g=1., spread=.5, bus='music', **k):
        for i, p in enumerate(ps): s.note(inst, p, t, d, vel, g / len(ps) ** .5, (i / max(1, len(ps) - 1) - .5) * spread, bus, **k)
    def sfx(s, x, t, g=1., pan=0.): s.put('fx', x, t, g, pan)
    def beat(s, n): return n * s.B
    def master(s, path, duck=.55, verb=.18, silence=()):
        n = int(s.dur * SR); env = np.ones(len(s.bus['bass']), np.float32)
        for k in s.kicks:  # sidechain: duck bass+music after each kick
            i = int(k * SR); L = int(.22 * SR); m = min(L, len(env) - i)
            if m > 0: env[i:i + m] = np.minimum(env[i:i + m], 1 - duck * np.exp(-np.arange(m) / SR / .07))
        mus = S.room(s.bus['music'], size=.55, mix=verb); dr = S.room(s.bus['drums'], size=.3, mix=.08)
        mix = dr + (s.bus['bass'] + mus) * env[:, None] + S.room(s.bus['fx'], size=.4, mix=.12)
        for a, b in silence: mix[int(a * SR):int(b * SR)] *= 0
        mix = mix[:n]; mix = np.tanh(mix / max(1e-6, np.abs(mix).max()) * 1.6) * .8
        sf.write(path, mix, SR)
# simple foley from real samples
def whoosh(d=.4, seed=0):
    r = np.random.default_rng(seed); x = r.uniform(-1, 1, int(d * SR)); from scipy.signal import butter, sosfilt
    t = np.arange(len(x)) / SR; y = sosfilt(butter(2, [300, 5000], 'band', fs=SR, output='sos'), x); return (y * np.sin(np.pi * t / d) ** 3).astype(np.float32)
