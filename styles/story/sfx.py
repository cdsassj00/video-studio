"""Synthesized sound-design building blocks (no samples, no licenses needed)."""
import numpy as np
from scipy.signal import lfilter, butter

SR = 48000


def nf(m):
    return 440 * 2 ** ((m - 69) / 12)


def lp(x, a):
    return lfilter([a], [1, -(1 - a)], x)


def bp(x, lo, hi, o=2):
    b, a = butter(o, [lo / (SR / 2), hi / (SR / 2)], "band")
    return lfilter(b, a, x)


def movavg(x, k):
    """centered moving average, same length (O(N) equivalent of np.convolve(x, ones(k)/k, 'same'))"""
    c = np.concatenate([[0.0], np.cumsum(x)])
    i = np.arange(len(x)) - k // 2
    lo = np.clip(i, 0, len(x)); hi = np.clip(i + k, 0, len(x))
    return (c[hi] - c[lo]) / k


class Synth:
    def __init__(self, total, seed=1):
        self.total = total
        self.N = int(total * SR)
        self.t = np.arange(self.N) / SR
        self.rng = np.random.default_rng(seed)
        self.st = np.zeros((self.N, 2))     # beds / music (ducked under voice)
        self.hits = np.zeros((self.N, 2))   # one-shots (lightly ducked)
        self.keep = []                      # (start, dur, level) windows where hits stay loud
        self.gates = []                     # (start, end) short silences before a reveal

    # -- primitives
    def win(self, a, b, fi=0.5, fo=0.5):
        return np.clip((self.t - a) / fi, 0, 1) * np.clip((b - self.t) / fo, 0, 1)

    def seg(self, d):
        n = int(d * SR); return n, np.arange(n) / SR

    def noise(self, n):
        return self.rng.standard_normal(n)

    def add(self, dst, c, s, pan=0.0, g=1.0):
        i = int(c * SR); m = max(0, min(len(s), self.N - i))
        if m <= 0 or i < 0:
            return
        dst[i:i + m, 0] += s[:m] * (1 - pan) * g; dst[i:i + m, 1] += s[:m] * (1 + pan) * g

    def bed(self, mono, g=1.0):
        self.st += (mono * g)[:, None]

    def pluck(self, f, g=1.0):
        n, tt = self.seg(0.7)
        s = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (6 + 4 * k)) / k for k in range(1, 6))
        return s * np.minimum(1, tt / 0.002) * g

    def piano(self, f, d, g):
        n, tt = self.seg(d)
        s = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (1.5 + 1.2 * k)) / k ** 1.3 for k in range(1, 6))
        return s * np.minimum(1, tt / 0.004) * g

    def bell(self, f, g, d=2.5):
        n, tt = self.seg(d)
        s = sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / dd)
                for r, a, dd in [(1, 1, 1.1), (2.76, .3, .3), (5.4, .12, .08), (2.0, .2, .7)])
        return s * np.minimum(1, tt / 0.002) * g

    def boom(self, g=1.0, bellm=74):
        n, tt = self.seg(3.0)
        s = np.sin(2 * np.pi * (42 + 60 * np.exp(-tt / 0.06)) * tt) * np.exp(-tt / 0.9)
        s += lp(self.noise(n), 0.05) * np.exp(-tt / 0.3) * 0.6
        if bellm:
            s += sum(a * np.sin(2 * np.pi * nf(bellm) * r * tt) * np.exp(-tt / d)
                     for r, a, d in [(1, .25, 1.6), (2.76, .1, .4), (2.0, .08, .9)])
        return s * np.minimum(1, tt / 0.003) * g

    def riser(self, d, g=0.35):
        n, tt = self.seg(d); x = tt / tt[-1]
        return bp(self.noise(n), 400, 5000) * x ** 2.5 * g + np.sin(2 * np.pi * np.cumsum(200 + 700 * x ** 2) / SR) * x ** 2 * 0.08

    def chordpad(self, notes, a, b, g, fi=1.0, fo=1.0):
        x = np.zeros(self.N); t = self.t
        for m in notes:
            for det in (-0.08, 0.08):
                f = nf(m) * 2 ** (det / 12); x += np.sin(2 * np.pi * f * t + 0.2 * np.sin(2 * np.pi * 0.2 * t))
        return lp(x, 0.1) * g * self.win(a, b, fi, fo)

    def drone(self, notes, a, b, g):
        return sum(gg * np.sin(2 * np.pi * nf(m) * self.t) for m, gg in notes) * g * self.win(a, b, 0.8, 0.8)

    def musicbox(self, start, mel, g=0.04):
        N = self.N; L = np.zeros(N); R = np.zeros(N); c = start
        for k2, (mm, bt) in enumerate(mel):
            if c > self.total - 1.0:
                break
            n, tt = self.seg(2.2); f = nf(mm)
            s = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt / 0.12)
                 + 0.15 * np.sin(2 * np.pi * f * 5.4 * tt) * np.exp(-tt / 0.05))
            s *= np.exp(-tt / 0.8) * np.minimum(1, tt / 0.002) * g
            i = int(c * SR); m2 = max(0, min(n, N - i)); pan = 0.35 * np.sin(1.3 * k2)
            L[i:i + m2] += s[:m2] * (1 - pan); R[i:i + m2] += s[:m2] * (1 + pan); c += bt * 0.5
        for d, gg in [(0.29, 0.3), (0.58, 0.15)]:
            k = int(d * SR); L2 = L.copy(); R2 = R.copy(); L[k:] += gg * R2[:-k]; R[k:] += gg * L2[:-k]
        return np.stack([L, R], 1) * 2.0

    # -- final mix with the narration
    def mix(self, voice):
        N, t = self.N, self.t
        fade = np.clip((self.total - t) / 1.0, 0, 1)[:, None]
        st = self.st * fade; hits = self.hits * fade
        for a, b in self.gates:
            g = 1 - self.win(a, b, 0.02, 0.02); st *= g[:, None]
        v = np.zeros(N); v[:min(N, len(voice))] = voice[:N]
        env = movavg(np.abs(v), int(0.15 * SR))
        duck = movavg((env > 0.01).astype(float), int(0.3 * SR))
        g = 1 - 0.5 * duck; gh = 1 - 0.15 * duck
        mask = np.zeros(N)
        for a, d, l in self.keep:
            i0, i1 = int(a * SR), int((a + d) * SR); mask[i0:i1] = np.maximum(mask[i0:i1], l)
        gh = np.maximum(gh, mask)
        mix = v[:, None] + st * 0.30 * g[:, None] + hits * 0.45 * gh[:, None]
        return mix * 0.9 / max(1e-9, np.max(np.abs(mix)))
