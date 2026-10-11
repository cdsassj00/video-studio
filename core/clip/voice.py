"""Closing comment voice: one line spoken by Bin (ElevenLabs, config voice_id / tts_model, speed 1.2) -> build/closing.mp3
(+ closing.align.json) -> trimmed (-40 dB edges, 10 ms kept), 48 kHz stereo, gained to closing.level_lufs (default
-20 LUFS: under the -14 LUFS speech so the comment sits as a voice-over, then the whole mix is normalized)
-> build/closing.wav. `--from file` processes an existing take instead of calling the API (cache / Supertonic test)."""
import base64, json, re, subprocess, sys
from pathlib import Path


def _lufs(p):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(p), "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True, errors="replace").stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])


def process(src, out, level=-20.0, thresh_db=-40.0, keep=0.01):
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(src), "-ac", "2", "-ar", "48000", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2)
    th = 10 ** (thresh_db / 20); idx = np.where(np.abs(x).max(1) > th)[0]
    a = max(0, idx[0] - int(keep * 48000)); b = min(len(x), idx[-1] + int(keep * 48000))
    tmp = Path(out).with_suffix(".trim.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", "48000", "-ac", "2", "-i", "-", "-c:a", "pcm_s16le", str(tmp)],
                   input=x[a:b].tobytes(), check=True)
    g = level - _lufs(tmp)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", f"volume={g:.2f}dB", "-c:a", "pcm_s16le", str(out)], check=True)
    tmp.unlink()
    return a / 48000, (b - a) / 48000, g


def word_starts(align, lead):
    """ElevenLabs character alignment -> [(word, start seconds in the trimmed take)]"""
    ch, st = align["characters"], align["character_start_times_seconds"]
    out, cur, t = [], "", None
    for c, s in zip(ch, st):
        if c.isspace():
            if cur:
                out.append((cur, round(t - lead, 2))); cur = ""
            continue
        if not cur:
            t = s
        cur += c
    if cur:
        out.append((cur, round(t - lead, 2)))
    return out


def make(c, src=None, log=print):
    k = c.closing or {}
    if not k:
        raise SystemExit("clip.json has no closing")
    c.build.mkdir(parents=True, exist_ok=True)
    out = c.closing_audio(); out.parent.mkdir(parents=True, exist_ok=True)
    align = None
    if src is None:
        import os
        from core.config import load_config
        from core.tts import _call
        cfg = load_config()
        v = k.get("voice", {})
        cfg = {**cfg, "tts_model": v.get("model", cfg["tts_model"])}
        key = os.environ.get("ELEVENLABS_API_KEY") or sys.exit("ELEVENLABS_API_KEY not set")
        d, _ = _call(key, v.get("voice_id", cfg["voice_id"]), cfg, v.get("speed", cfg["tts_speed"]), k["text"])
        src = c.build / "closing.mp3"
        src.write_bytes(base64.b64decode(d["audio_base64"]))
        align = d.get("alignment"); (c.build / "closing.align.json").write_text(json.dumps(align, ensure_ascii=False), encoding="utf-8")
    elif (c.build / "closing.align.json").exists() and Path(src).resolve() == (c.build / "closing.mp3").resolve():
        align = json.loads((c.build / "closing.align.json").read_text(encoding="utf-8"))
    lead, dur, g = process(src, out, k.get("level_lufs", -20.0))
    log(f"[voice] {out}  {dur:.2f}s (trimmed {lead:.3f}s lead, gain {g:+.1f} dB -> {k.get('level_lufs', -20.0)} LUFS)")
    room = k["duration"] - k["voice_at"] - dur
    log(f"[voice] closing card {k['duration']}s, voice at +{k['voice_at']}s -> {room:.2f}s left after the voice" +
        ("  !! make closing.duration longer (>= 0.4 s after the voice)" if room < 0.4 else ""))
    if align:
        ws = word_starts(align, lead)
        log("[voice] word starts: " + "  ".join(f"{w}@{t:.2f}" for w, t in ws))
        first2 = k["lines"][1].split()[0] if k.get("lines") else None
        hit = next((t for w, t in ws if first2 and w.startswith(first2[:2])), None)
        if hit is not None:
            log(f"[voice] suggest closing.line2_at = {max(0, hit - 0.06):.2f} (line 2 pops just before '{first2}' is spoken)")
    else:
        log("[voice] no alignment for this take: set closing.line2_at by ear (start of line 2's first word - 0.06 s), or "
            "`clip transcribe <dir> --file build/closing.wav --model small --lang ko`")
    return out
