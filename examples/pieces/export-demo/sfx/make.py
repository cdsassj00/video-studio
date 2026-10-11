"""Builds the two demo samples with a REAL leading quiet part, like recorded/library SFX (the onset-compensation test).
  click.wav : 25 ms room-tone pre-roll, then a short UI click (2.2 kHz + noise burst)
  reveal.wav: 60 ms pre-roll, 90 ms swell into the strongest hit (body + bell partials) at 150 ms
python examples/pieces/export-demo/sfx/make.py   (deterministic, seeded)"""
import wave, pathlib
import numpy as np
SR = 48000; R = np.random.default_rng(7); HERE = pathlib.Path(__file__).parent
def wr(name, x):
    x = x / np.max(np.abs(x)) * 0.9; y = (x * 32767).astype('<i2')
    with wave.open(str(HERE / name), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
t = np.arange(int(0.12 * SR)) / SR; pre = int(0.025 * SR)
click = R.standard_normal(len(t)) * 0.0015                                      # room tone (about -56 dB re peak)
tt = t[:len(t) - pre]
click[pre:] += np.cos(2 * np.pi * 2200 * tt) * np.exp(-tt / 0.006) + 0.5 * R.standard_normal(len(tt)) * np.exp(-tt / 0.002)
wr('click.wav', click)
t = np.arange(int(0.9 * SR)) / SR; x = R.standard_normal(len(t)) * 0.0015
sw0, pk = int(0.06 * SR), int(0.15 * SR)
s = np.arange(pk - sw0) / SR; x[sw0:pk] += R.standard_normal(len(s)) * (s / s[-1]) ** 2 * 0.25        # swell into the hit
h = t[pk:] - t[pk]
x[pk:] += (np.cos(2 * np.pi * 110 * h) * np.exp(-h / 0.12) + 0.6 * np.cos(2 * np.pi * 880 * h) * np.exp(-h / 0.25)
           + 0.35 * np.cos(2 * np.pi * 1320 * h) * np.exp(-h / 0.18) + 0.4 * R.standard_normal(len(h)) * np.exp(-h / 0.01))
wr('reveal.wav', x)
print('wrote', HERE / 'click.wav', HERE / 'reveal.wav')
