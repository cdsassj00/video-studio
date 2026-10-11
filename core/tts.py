"""ElevenLabs narration + word timings + subtitle chunks.

shorts    : the WHOLE script in ONE /with-timestamps call (never stitched) — one breath, one tone.
landscape : one call per chapter (script '# 제목' lines), long chapters split at sentence ends
            (config tts_chunk_chars). Same voice, model, settings and seed for every chunk; each call gets the
            previous request ids + the next text for continuity. Chunks are joined with short silences and the
            character timings are offset by the exact decoded length of everything before them, so words.json /
            subtitles stay in sync. Then chapters.json + the YouTube chapter list are written.
pause trim: (config tts_trim_pauses, default shorts 0.3 s) every silence between words longer than the target is
            cut down to it (0.16 s kept after the last word, rest before the next, 8 ms crossfades), and all character
            timings are shifted by exactly the removed time. The untrimmed take is kept as narration.orig.mp3 +
            alignment.orig.json; `tts --trim-only [--trim S]` re-trims from them without a new API call."""
import base64, json, os, re, subprocess, sys, tempfile, wave


def _call(key, voice, cfg, speed, text, prev_ids=None, next_text=None, prev_text=None):
    import requests
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128"
    vs = dict(cfg["voice_settings"]); vs["speed"] = speed
    body = {"text": text, "model_id": cfg["tts_model"], "voice_settings": vs}
    if cfg.get("tts_seed") is not None:
        body["seed"] = int(cfg["tts_seed"])
    if prev_ids:
        body["previous_request_ids"] = prev_ids[-3:]
    elif prev_text:
        body["previous_text"] = prev_text[-300:]
    if next_text:
        body["next_text"] = next_text[:300]
    for attempt in range(3):
        r = requests.post(url, headers={"xi-api-key": key, "Content-Type": "application/json"}, json=body, timeout=300)
        if r.status_code == 200:
            return r.json(), r.headers.get("request-id")
        if r.status_code in (429, 500, 502, 503) and attempt < 2:
            import time; time.sleep(5 * (attempt + 1)); continue
        sys.exit(f"ElevenLabs error {r.status_code}: {r.text[:500]}")


def split_sentences(text, limit):
    """Split text into chunks <= limit chars at sentence ends (. ? ! 다.) keeping order."""
    sents = [x for x in re.split(r"(?<=[.?!])\s+", text.strip()) if x]
    out, cur = [], ""
    for s_ in sents:
        if cur and len(cur) + 1 + len(s_) > limit:
            out.append(cur); cur = s_
        else:
            cur = f"{cur} {s_}".strip()
    if cur:
        out.append(cur)
    return out


def plan_chunks(ep):
    """-> list of (text, gap_after_seconds). One chunk for shorts; per chapter (and split) for landscape."""
    from .chapters import parse, spoken_text
    raw = ep.p("script.txt").read_text(encoding="utf-8")
    cfg = ep.cfg
    if not ep.landscape:
        return [(spoken_text(raw).replace("\n", " ").strip(), 0.0)]
    limit = int(cfg.get("tts_chunk_chars", 1800))
    out = []
    parts = [b for _, b in parse(raw) if b]
    for pi, body in enumerate(parts):
        ch = split_sentences(body, limit)
        for ci, c in enumerate(ch):
            last_in_part = ci == len(ch) - 1
            gap = float(cfg.get("tts_chapter_gap", 0.7)) if last_in_part else float(cfg.get("tts_chunk_gap", 0.35))
            out.append((c, gap))
    if out:
        out[-1] = (out[-1][0], 0.0)
    return out


def _decode(mp3, wav):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ac", "1", "-ar", "44100", "-c:a", "pcm_s16le", str(wav)], check=True)
    with wave.open(str(wav)) as w:
        return w.getnframes() / w.getframerate()


def merge(chunks, out_mp3, workdir):
    """chunks: [(mp3_bytes, alignment_dict, gap_after)] -> writes out_mp3, returns merged alignment.
    Offsets use the decoded PCM length of each chunk, so timings stay exact after concatenation."""
    import numpy as np
    pcm, chars, st, en = [], [], [], []
    off = 0.0
    for k, (mp3, al, gap) in enumerate(chunks):
        a = os.path.join(workdir, f"c{k}.mp3"); w = os.path.join(workdir, f"c{k}.wav")
        open(a, "wb").write(mp3)
        dur = _decode(a, w)
        with wave.open(w) as wf:
            pcm.append(np.frombuffer(wf.readframes(wf.getnframes()), np.int16))
        al = al.get("alignment") or al.get("normalized_alignment") or al
        if chars:
            chars.append(" "); st.append(off); en.append(off)
        chars += list(al["characters"])
        st += [round(x + off, 3) for x in al["character_start_times_seconds"]]
        en += [round(x + off, 3) for x in al["character_end_times_seconds"]]
        if gap > 0:
            pcm.append(np.zeros(int(round(gap * 44100)), np.int16))
        off += dur + gap
    full = os.path.join(workdir, "full.wav")
    with wave.open(full, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(44100); wf.writeframes(np.concatenate(pcm).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", full, "-c:a", "libmp3lame", "-b:a", "160k", "-ar", "44100", str(out_mp3)], check=True)
    return {"characters": chars, "character_start_times_seconds": st, "character_end_times_seconds": en,
            "chunks": len(chunks), "duration": round(off, 3)}


def trim_target(ep, trim=None):
    if trim is not None:
        return float(trim)
    v = ep.cfg.get("tts_trim_pauses", 0)
    if isinstance(v, dict):
        v = v.get(ep.format, 0)
    return float(v or 0)


def trim_pauses(ep, trim=None, min_gap=None):
    """Shorten pauses longer than `trim`+0.1 s to `trim` seconds; keep originals; re-sync timings; rewrite words."""
    import numpy as np
    target = trim_target(ep, trim)
    src_mp3, src_al = ep.p("narration.orig.mp3"), ep.p("alignment.orig.json")
    if not src_mp3.exists() or not src_al.exists():              # first trim: keep the untrimmed take
        src_mp3.write_bytes(ep.p("narration.mp3").read_bytes())
        src_al.write_text(ep.p("alignment.json").read_text(encoding="utf-8"), encoding="utf-8")
    A = json.loads(src_al.read_text(encoding="utf-8"))
    if target <= 0:
        ep.p("narration.mp3").write_bytes(src_mp3.read_bytes()); ep.save_json("alignment.json", A)
        print("pause trim off (original take restored)"); return words(ep)
    SR = 44100
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(src_mp3), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).copy()
    al = A.get("alignment") or A.get("normalized_alignment") or A
    ch, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    idx = [i for i, c in enumerate(ch) if c.strip()]
    keep_after = min(0.16, target * 0.55); keep_before = target - keep_after
    min_gap = target + 0.1 if min_gap is None else min_gap
    cuts = []
    for a, b in zip(idx, idx[1:]):
        g0, g1 = en[a], st[b]
        if g1 - g0 > min_gap:
            c0, c1 = g0 + keep_after, g1 - keep_before
            seg = x[int(c0 * SR):int(c1 * SR)]
            if len(seg) and float(np.sqrt(np.mean(seg ** 2))) < 0.02:   # only cut real silence
                cuts.append((c0, c1))
    parts, prev = [], 0.0
    for c0, c1 in cuts:
        parts.append(x[int(prev * SR):int(c0 * SR)]); prev = c1
    parts.append(x[int(prev * SR):])
    fade = int(0.008 * SR); y = parts[0]
    for seg in parts[1:]:
        if len(y) < fade or len(seg) < fade:
            y = np.concatenate([y, seg]); continue
        r = np.linspace(1, 0, fade, dtype=np.float32)
        y = np.concatenate([y[:-fade], y[-fade:] * r + seg[:fade] * (1 - r), seg[fade:]])

    def remap(t):
        s_ = 0.0
        for c0, c1 in cuts:
            if t >= c1: s_ += c1 - c0
            elif t > c0: return round(c0 - s_, 3)
            else: break
        return round(t - s_, 3)
    for key in ("alignment", "normalized_alignment"):
        if isinstance(A.get(key), dict):
            for k in ("character_start_times_seconds", "character_end_times_seconds"):
                A[key][k] = [remap(t) for t in A[key][k]]
    if "character_start_times_seconds" in A:                      # merged (landscape) alignment is flat
        for k in ("character_start_times_seconds", "character_end_times_seconds"):
            A[k] = [remap(t) for t in A[k]]
    ep.save_json("alignment.json", A)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame",
                    "-b:a", "192k", str(ep.p("narration.mp3"))], input=y.tobytes(), check=True)
    removed = sum(c1 - c0 for c0, c1 in cuts)
    print(f"pause trim: {len(cuts)} pauses -> {target:.2f}s, removed {removed:.2f}s ({len(x) / SR:.2f}s -> {len(y) / SR:.2f}s);"
          " originals: narration.orig.mp3, alignment.orig.json")
    return words(ep)


def tts(ep, speed=None, voice=None, trim=None):
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        sys.exit("ELEVENLABS_API_KEY 환경변수가 없습니다.")
    cfg = ep.cfg
    voice = voice or cfg["voice_id"]
    speed = float(speed or cfg["tts_speed"])
    plan = plan_chunks(ep)
    if len(plan) == 1:
        d, _ = _call(key, voice, cfg, speed, plan[0][0])
        ep.p("narration.mp3").write_bytes(base64.b64decode(d["audio_base64"]))
        ep.save_json("alignment.json", {k: v for k, v in d.items() if k != "audio_base64"})
        print(f"narration.mp3 saved (one take, voice {voice}, speed {speed})")
    else:
        print(f"narration in {len(plan)} chunks (voice {voice}, speed {speed}, seed {cfg.get('tts_seed')})")
        got, ids = [], []
        for k, (text, gap) in enumerate(plan):
            nxt = plan[k + 1][0] if k + 1 < len(plan) else None
            prev = plan[k - 1][0] if k else None
            d, rid = _call(key, voice, cfg, speed, text, prev_ids=ids or None, next_text=nxt, prev_text=prev)
            if rid:
                ids.append(rid)
            got.append((base64.b64decode(d["audio_base64"]), {kk: v for kk, v in d.items() if kk != "audio_base64"}, gap))
            print(f"  chunk {k + 1}/{len(plan)}: {len(text)} chars")
        with tempfile.TemporaryDirectory() as tmp:
            al = merge(got, ep.p("narration.mp3"), tmp)
        ep.save_json("alignment.json", al)
        print(f"narration.mp3 saved ({al['duration']:.2f}s from {len(plan)} chunks)")
    for f in ("narration.orig.mp3", "alignment.orig.json"):      # a new take replaces old originals
        if ep.p(f).exists():
            ep.p(f).unlink()
    if trim_target(ep, trim) > 0:
        return trim_pauses(ep, trim)
    words(ep)


def words(ep):
    """alignment.json -> words.json, subtitles.json, subtitles.srt"""
    d = ep.json("alignment.json")
    d = d.get("alignment") or d.get("normalized_alignment") or d
    ch, s, e = d["characters"], d["character_start_times_seconds"], d["character_end_times_seconds"]
    W = []; cur = ""; st = en = None
    for c, a, b in zip(ch, s, e):
        if c.isspace():
            if cur:
                W.append({"word": cur, "start": round(st, 3), "end": round(en, 3)}); cur = ""
            continue
        if not cur:
            st = a
        cur += c; en = b
    if cur:
        W.append({"word": cur, "start": round(st, 3), "end": round(en, 3)})
    ep.save_json("words.json", W)

    # subtitle chunks: break after sentence end, after a comma if chunk>=6 chars, or when ~13+ chars
    subs, chunk = [], []

    def flush(nextstart=None):
        nonlocal chunk
        if not chunk:
            return
        end = chunk[-1]["end"] + 0.4
        if nextstart is not None:
            end = min(end, nextstart)
        subs.append({"text": " ".join(w["word"] for w in chunk), "start": chunk[0]["start"], "end": round(end, 3)})
        chunk = []

    for i, w in enumerate(W):
        chunk.append(w)
        txt = " ".join(x["word"] for x in chunk)
        nxt = W[i + 1]["start"] if i + 1 < len(W) else None
        last = w["word"][-1]
        joinable = i + 1 < len(W) and W[i + 1]["word"][-1] in ",.?!" and len(txt) + 1 + len(W[i + 1]["word"]) <= 20
        if last in ".?!" or (last == "," and len(txt) >= 6) or (len(txt) >= 13 and not joinable):
            flush(nxt)
    flush()
    for a, b in zip(subs, subs[1:]):
        if b["start"] - a["end"] < 0.3:
            a["end"] = b["start"]
    ep.save_json("subtitles.json", subs)

    def t(x):
        ms = int(round(x * 1000))
        return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"
    ep.p("subtitles.srt").write_text("\n".join(f"{i + 1}\n{t(x['start'])} --> {t(x['end'])}\n{x['text']}\n"
                                               for i, x in enumerate(subs)), encoding="utf-8")
    dur = W[-1]["end"]
    print(f"{len(W)} words, {len(subs)} subtitle chunks, narration {dur:.2f}s")
    lo, hi = ep.fmt["target"]
    if ep.landscape:
        if not (lo <= dur <= hi):
            print(f"  ! 가로 영상 권장 길이 {lo // 60}~{hi // 60}분 밖입니다 ({dur / 60:.1f}분)")
        from .chapters import compute, describe
        if compute(ep):
            describe(ep)
    elif dur > 50:
        print(f"  ! 50초 초과: 문장을 줄이거나 --speed 를 올리세요 (권장 {lo}-{hi}초)")
    elif dur < 38:
        print("  ! 38초 미만: 이야기가 너무 짧을 수 있어요")
    # sentence timing report (useful for writing shots.json)
    line, st = "", None
    for w in W:
        st = w["start"] if st is None else st
        line += w["word"] + " "
        if w["word"][-1] in ".?!":
            print(f"  {st:6.2f}-{w['end']:6.2f}  {line.strip()}"); line, st = "", None
