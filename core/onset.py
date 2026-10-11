"""Sound-event alignment: put the AUDIBLE start (or the peak) of a sound on its event frame, not the file's sample 0.

Samples often begin with a few ms of near-silence (pre-roll, a soft attack, a riser into the hit). Placed at sample
0 they sound late by that much. `onset()` measures it from the envelope; the cue is moved earlier by that amount.

  align "onset" (default for "sample" cues): first sample where the causal 1 ms envelope reaches thresh_db (-20)
               relative to its maximum
  align "peak": the strongest sample (a reveal's hit after a swell, a riser's impact)
  align "start": sample 0 (old behaviour, no compensation)

Used by styles/motion/sound.py (narrated sound.json) and core/piece/sound.py (piece META.cues). Rule:
core/rules/sfx-sync.md ("Onset compensation"). Measure a file: python -m core.onset file.wav"""
import subprocess, sys
import numpy as np

SR = 48000


def envelope(x, sr=SR, win_ms=1.0):
    x = np.abs(np.asarray(x, dtype=float))
    if x.ndim > 1:
        x = x.max(axis=1)
    n = max(1, int(sr * win_ms / 1000))
    c = np.cumsum(np.concatenate([np.zeros(n), x]))
    return (c[n:] - c[:-n]) / n                      # causal mean: e[i] covers x[i-n+1 : i+1] (never fires early)


def onset(x, sr=SR, align="onset", thresh_db=-20.0):
    """sample index inside x that should land on the event time"""
    if align in (None, "start") or len(x) == 0:
        return 0
    if align == "peak":                              # the strongest sample (a reveal's hit, a riser's impact)
        return int(np.argmax(np.abs(x if np.ndim(x) == 1 else np.max(np.abs(x), axis=1))))
    e = envelope(x, sr)
    lim = e.max() * 10 ** (thresh_db / 20)
    return int(np.argmax(e >= lim))


def load(path, sr=SR):
    """any audio file -> mono float32 at sr (ffmpeg)"""
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"],
                       capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype="<f4").astype(float)


if __name__ == "__main__":
    for p in sys.argv[1:]:
        x = load(p)
        print(f"{p}: {len(x) / SR * 1000:.1f} ms, onset {onset(x) / SR * 1000:.2f} ms, peak {onset(x, align='peak') / SR * 1000:.2f} ms")
