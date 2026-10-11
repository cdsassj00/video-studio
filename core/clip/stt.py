"""Local speech-to-text (default): faster-whisper on CPU, int8, word timestamps. Rules (tested 2026-10-11):
  - small.en   scan a long source (101-min hearing: 327 s on 7 threads), find the hook window
  - medium.en  the final window (± 10-30 s) you will subtitle: better words and boundaries
  - large-v3-turbo is BANNED with word timestamps: it merged words ("said that" -> "saidregation") and drifted
    up to 1.8 s (p90 0.38 s) against medium.en on the Reagan test
  - one long job at a time (a lock file; two whisper jobs on the box just halve each other)
  - ElevenLabs Scribe only as the fallback (`--engine scribe`, ELEVENLABS_API_KEY; costs credits)
Output JSON (Scribe-compatible): {"text", "language_code", "model", "offset", "words":[{text,start,end,type,prob}], "segments"}"""
import json, os, subprocess, sys, tempfile, time
from pathlib import Path

BANNED_WORD_TS = ("large-v3-turbo", "turbo", "distil-large-v3")
LOCK = Path(os.environ.get("CLIP_STT_LOCK", Path(tempfile.gettempdir()) / "video-studio-stt.lock"))


class Lock:
    def __enter__(self):
        if LOCK.exists():
            try:
                pid = int(LOCK.read_text().strip() or 0)
                os.kill(pid, 0)
                raise SystemExit(f"another transcription is running (pid {pid}); one long job at a time ({LOCK})")
            except (ValueError, ProcessLookupError, PermissionError, OSError) as e:
                if isinstance(e, SystemExit):
                    raise
        LOCK.write_text(str(os.getpid()))
        return self

    def __exit__(self, *a):
        try:
            LOCK.unlink()
        except OSError:
            pass


def _pcm(src, start=None, dur=None):
    import numpy as np
    cmd = ["ffmpeg", "-v", "error"] + (["-ss", str(start)] if start else []) + ["-i", str(src)] + (["-t", str(dur)] if dur else []) + \
          ["-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)


def whisper(src, out, model="small.en", lang="en", start=None, dur=None, threads=None, vad=True, log=print):
    if any(b in model for b in BANNED_WORD_TS):
        raise SystemExit(f"{model} is banned with word timestamps (merged words, up to 1.8 s drift): use small.en / medium.en")
    from faster_whisper import WhisperModel
    off = float(start or 0.0)
    with Lock():
        audio = _pcm(src, start, dur)              # system ffmpeg decode (avoids PyAV version clashes)
        t0 = time.time()
        m = WhisperModel(model, device="cpu", compute_type="int8", cpu_threads=threads or max(1, (os.cpu_count() or 4) - 1))
        segs, info = m.transcribe(audio, language=None if lang == "auto" else lang, word_timestamps=True, vad_filter=vad,
                                  beam_size=5, condition_on_previous_text=False)
        W, S, last = [], [], 0
        for s in segs:
            if s.end - last > 600:
                log(f"[stt] {(s.end + off) / 60:.0f} min"); last = s.end
            S.append({"start": round(s.start + off, 2), "end": round(s.end + off, 2), "text": s.text.strip()})
            for w in s.words or []:
                W.append({"text": w.word.strip(), "start": round(w.start + off, 2), "end": round(w.end + off, 2), "type": "word",
                          "prob": round(w.probability, 3)})
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    json.dump({"text": " ".join(x["text"] for x in S), "language_code": info.language, "model": model, "offset": off,
               "words": W, "segments": S}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    log(f"[stt] {model} {len(W)} words {len(S)} segments in {time.time() - t0:.0f}s (audio {info.duration:.0f}s) -> {out}")
    return out


def scribe(src, out, lang="en", start=None, dur=None, log=print):
    """Fallback: ElevenLabs Scribe (speech-to-text, model scribe_v1). Times are shifted by `start`."""
    import requests
    key = os.environ.get("ELEVENLABS_API_KEY") or sys.exit("ELEVENLABS_API_KEY not set")
    tmp = Path(tempfile.mkdtemp()) / "a.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y"] + (["-ss", str(start)] if start else []) + ["-i", str(src)] +
                   (["-t", str(dur)] if dur else []) + ["-vn", "-ac", "1", "-b:a", "64k", str(tmp)], check=True)
    with Lock(), open(tmp, "rb") as f:
        r = requests.post("https://api.elevenlabs.io/v1/speech-to-text", headers={"xi-api-key": key},
                          data={"model_id": "scribe_v1", "language_code": lang[:2] if lang != "auto" else "", "tag_audio_events": "true"},
                          files={"file": f}, timeout=900)
    if r.status_code != 200:
        raise SystemExit(f"Scribe error {r.status_code}: {r.text[:300]}")
    d = r.json(); off = float(start or 0.0)
    for w in d.get("words", []):
        w["start"] = round(w["start"] + off, 3); w["end"] = round(w["end"] + off, 3)
    d["model"] = "scribe_v1"; d["offset"] = off
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    json.dump(d, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    log(f"[stt] scribe {len(d.get('words', []))} tokens -> {out}")
    return out
