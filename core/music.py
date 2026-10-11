"""Background music (BGM): an instrumental track per episode, mixed under the narration with sidechain ducking.

music step : `python -m studio music <ep> [--force] [--synth] [--prompt "..."]` (build runs it automatically).
  ElevenLabs /v1/music (env ELEVENLABS_API_KEY), plain `prompt` + force_instrumental, length = narration + ~1 s
  (config music.extra). Cached per episode as music.mp3 + music.json (prompt, length, source). A cached ElevenLabs
  track is reused as long as prompt and length match; `--force` regenerates. If the API fails (no key, quota,
  error), a synthesized bed in the same mood/BPM is written instead (source "synth"; the next build retries the API).
prompt     : episode.json "music": {"prompt": "..."} > MOODS[episode.json "music_mood"] > MOODS[default for the style].
on / off   : config "music" = true | false | {"shorts": true, "landscape": false} (default: shorts on);
  episode.json "music": false | true | {...}; `build --no-music` wins over both. Never for chart (own beat) or
  episodes without narration.
mix        : the narration drives a sidechain ducker (10 ms frames, 60 ms look-ahead, 60 ms attack,
  250 ms release, gaps under 0.12 s bridged): music sits `duck_db` (default -22) below the voice while it speaks, rises to `gap_db` (-12) in
  pauses and before the first word, and to `end_db` (-6) after the last word, then fades with the video. Levels are
  K-weighted momentary loudness (ITU-R BS.1770) relative to the voice. SFX stay as they were (canvas styles mute
  their own musical beds — pad/drone/ostinato/... — while BGM is on; foley beds like tick/typing stay). The master
  is loudness-normalized afterwards as before (-14 LUFS / TP -1.5). Measured levels -> build/music_mix.json."""
import hashlib, json, os, subprocess, sys, time, wave
import numpy as np

SR = 48000
MOODS = {
    "ainews": {"bpm": 116, "key": "A minor", "prompt": (
        "Instrumental background music for a fast-paced tech news short. Tense modern news pulse: driving "
        "sixteenth-note synth arpeggio, tight electronic drums, deep sub bass, subtle ticking percussion, dark "
        "minor-key synth pads, 116 BPM, suspenseful and urgent but not aggressive. Steady energy from the first "
        "second, no intro build, no vocals, no lead melody that competes with a voice-over, clean mix with room for "
        "speech. Keep the groove playing at full energy right up to the very last second (no early ending, no fade-out, no silence at the end).")},
    "explainer": {"bpm": 104, "key": "C major", "prompt": (
        "Instrumental background music for an explainer video: light modern electronic pop, soft plucked synths, "
        "warm pads, gentle kick and claps, 104 BPM, curious and optimistic, no vocals, no lead melody, leaves room "
        "for a voice-over, clean ending.")},
    "story": {"bpm": 84, "key": "D minor", "prompt": (
        "Instrumental cinematic background score for a short true story: soft piano motif, warm strings, subtle "
        "pulse, 84 BPM, mysterious and emotional, slowly building, no vocals, room for a voice-over, gentle ending.")},
    "calm": {"bpm": 90, "key": "F major", "prompt": (
        "Instrumental calm lo-fi background music: mellow electric piano, soft brushed drums, round bass, 90 BPM, "
        "relaxed and focused, no vocals, no lead melody, room for a voice-over, soft ending.")},
    "documentary": {"bpm": 80, "key": "E minor", "prompt": (
        "Instrumental documentary background music: muted felt piano, cello drones, light ticking percussion, "
        "80 BPM, thoughtful, vintage and slightly mysterious, no vocals, room for a voice-over, soft ending.")},
}
STYLE_MOOD = {"motion": "explainer", "whiteboard": "calm", "scrapbook": "documentary", "story": "story",
              "footage": "story", "capture": "ainews"}
# canvas sound.py beds that are "music" and would clash with the BGM (muted while BGM is on)
MUSICAL_BEDS = ("pad", "ostinato", "drone", "warm", "plucks", "musicbox")


def opts(ep):
    o = {"model": "music_v1", "extra": 1.0, "duck_db": -22.0, "gap_db": -12.0, "end_db": -6.0,
         "retry_early_end": 1, "attack": 0.06, "release": 0.25, "hold": 0.12, "lookahead": 0.06, "fade_out": 0.5}
    c = ep.cfg.get("music_options") or {}
    o.update(c)
    e = ep.econf.get("music")
    if isinstance(e, dict):
        o.update({k: v for k, v in e.items() if k in o})
    return o


def enabled(ep):
    if ep.cfg.get("_no_music"):
        return False
    if ep.style == "chart" or not ep.p("narration.mp3").exists():
        return False
    e = ep.econf.get("music")
    if isinstance(e, bool):
        return e
    if isinstance(e, dict) and "enabled" in e:
        return bool(e["enabled"])
    c = ep.cfg.get("music", {"shorts": True, "landscape": False})
    if isinstance(c, dict):
        return bool(c.get(ep.format, False))
    return bool(c)


def mood(ep):
    m = ep.econf.get("music_mood") or STYLE_MOOD.get(ep.style, "explainer")
    return m if m in MOODS else "explainer"


def prompt(ep):
    e = ep.econf.get("music")
    if isinstance(e, dict) and e.get("prompt"):
        return e["prompt"]
    return MOODS[mood(ep)]["prompt"]


def _dur(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def length_ms(ep):
    return max(3000, int(round((_dur(ep.p("narration.mp3")) + opts(ep)["extra"]) * 1000)))


def _call(key, body, model):
    import requests
    url = "https://api.elevenlabs.io/v1/music?output_format=mp3_48000_192"
    body = dict(body, model_id=model)
    for attempt in range(3):
        r = requests.post(url, headers={"xi-api-key": key, "Content-Type": "application/json"}, json=body, timeout=600)
        if r.status_code == 200 and len(r.content) > 1000:
            return r.content, r.headers.get("song-id") or r.headers.get("request-id")
        if r.status_code in (429, 500, 502, 503) and attempt < 2:
            time.sleep(6 * (attempt + 1)); continue
        raise RuntimeError(f"ElevenLabs music {r.status_code}: {r.text[:300]}")


def audible_end(p, thr_db=-40.0):
    """seconds until the track's last audible 50 ms frame"""
    m = _decode(p, 2); fr = int(0.05 * SR); n = len(m) // fr
    lv = 20 * np.log10(np.sqrt((m[:n * fr] ** 2).mean(1).reshape(n, fr).mean(1)) + 1e-9)
    loud = np.nonzero(lv > thr_db)[0]
    return (loud[-1] + 1) * 0.05 if len(loud) else 0.0


def ensure(ep, force=False, synth=False, prompt_override=None):
    """music.mp3 for the episode (cached). Returns the music.json dict."""
    p = prompt_override or prompt(ep); L = length_ms(ep); o = opts(ep)
    meta_p, mp3 = ep.p("music.json"), ep.p("music.mp3")
    meta = json.loads(meta_p.read_text(encoding="utf-8")) if meta_p.exists() else {}
    want = {"prompt": p, "length_ms": L}
    if not force and mp3.exists() and meta.get("prompt") == p and abs(meta.get("length_ms", 0) - L) <= 500 \
            and (meta.get("source") == "elevenlabs" or synth):
        print(f"[music] cached {mp3.name} ({meta.get('source')}, {meta.get('length_ms')} ms)")
        return meta
    key = os.environ.get("ELEVENLABS_API_KEY")
    err = None
    if not synth and key:
        try:
            print(f"[music] ElevenLabs /v1/music {L} ms, instrumental ...")
            data, sid = _call(key, {"prompt": p, "music_length_ms": L, "force_instrumental": True}, o["model"])
            mp3.write_bytes(data)
            for _ in range(int(o["retry_early_end"])):            # tracks sometimes stop early: one more take
                end = audible_end(mp3)
                if end >= L / 1000 - 2.0: break
                print(f"[music] take goes silent at {end:.1f} s of {L / 1000:.1f} s -> one more take")
                d2, s2 = _call(key, {"prompt": p, "music_length_ms": L, "force_instrumental": True}, o["model"])
                tmp = ep.p("music.try.mp3"); tmp.write_bytes(d2)
                if audible_end(tmp) > end: data, sid = d2, s2; mp3.write_bytes(data)
                tmp.unlink()
            meta = dict(want, source="elevenlabs", model=o["model"], mood=mood(ep), song_id=sid,
                        sha1=hashlib.sha1(data).hexdigest()[:12], created=time.strftime("%Y-%m-%d %H:%M:%S %z"),
                        duration=round(_dur(mp3), 2))
            meta_p.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"[music] -> {mp3.name} {meta['duration']} s")
            return meta
        except Exception as e:                       # noqa: BLE001 — any failure falls back to the synth bed
            err = str(e)
    elif not synth:
        err = "ELEVENLABS_API_KEY not set"
    if err:
        print(f"[music] ! API failed ({err}) -> synthesized bed instead")
    synth_bed(ep, mp3, L / 1000)
    meta = dict(want, source="synth", mood=mood(ep), error=err, created=time.strftime("%Y-%m-%d %H:%M:%S %z"))
    meta_p.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    return meta


# ------------------------------------------------------------------ fallback: synthesized bed
def synth_bed(ep, out, dur):
    m = MOODS[mood(ep)]; bpm = m["bpm"]; minor = "minor" in m["key"]
    n = int(dur * SR); t = np.arange(n) / SR; beat = 60 / bpm; rng = np.random.default_rng(5)
    root = 57 if minor else 60                                  # A3 / C4
    prog = [0, -4, 3, -2] if minor else [0, 5, -3, 7]           # i-VI-III-VII / I-IV-vi-V
    nf = lambda mm: 440 * 2 ** ((mm - 69) / 12)
    out_l = np.zeros(n); bar = 4 * beat
    for k in range(int(dur / bar) + 1):                         # pads + bass per bar
        a = int(k * bar * SR); z = min(n, int((k + 1) * bar * SR))
        if a >= n: break
        tt = t[a:z] - k * bar; r = root + prog[k % 4]
        chord = [r, r + (3 if minor else 4), r + 7]
        env = np.minimum(1, tt / 0.3) * np.minimum(1, (bar - tt) / 0.3)
        out_l[a:z] += sum(np.sin(2 * np.pi * nf(c) * tt) for c in chord) * 0.05 * env
        for b in range(8):                                      # eighth-note bass
            s = int((k * bar + b * beat / 2) * SR); e2 = min(n, s + int(beat / 2 * SR))
            if s >= n: break
            u = t[s:e2] - t[s]; out_l[s:e2] += np.sin(2 * np.pi * nf(r - 24) * u) * np.exp(-u * 7) * 0.22
    for b in range(int(dur / beat) + 1):                        # kick on beats, hats on 16ths, arp on 8ths
        s = int(b * beat * SR)
        if s >= n: break
        e2 = min(n, s + int(0.25 * SR)); u = t[s:e2] - t[s]
        out_l[s:e2] += np.sin(2 * np.pi * (50 + 80 * np.exp(-u * 30)) * u) * np.exp(-u * 12) * 0.35
        for h in range(4):
            hs = s + int(h * beat / 4 * SR); he = min(n, hs + int(0.03 * SR))
            if hs >= n: break
            out_l[hs:he] += rng.standard_normal(he - hs) * np.exp(-np.arange(he - hs) / SR * 150) * (0.05 if h % 2 else 0.03)
        k = int(b * beat / bar); r = root + prog[k % 4]; arp = [r + 12, r + 15 if minor else r + 16, r + 19, r + 24]
        for h in range(2):
            hs = s + int(h * beat / 2 * SR); he = min(n, hs + int(0.18 * SR))
            if hs >= n: break
            u = t[hs:he] - t[hs]; out_l[hs:he] += np.sign(np.sin(2 * np.pi * nf(arp[(2 * b + h) % 4]) * u)) * np.exp(-u * 18) * 0.035
    out_l *= np.minimum(1, (dur - t) / 1.0).clip(0, 1)
    x = np.stack([out_l, np.roll(out_l, int(0.012 * SR))], 1); x /= max(1e-6, np.abs(x).max() / 0.8)
    wav = str(out) + ".wav"
    with wave.open(wav, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-b:a", "192k", str(out)], check=True); os.remove(wav)
    print(f"[music] synthesized {mood(ep)} bed {bpm} BPM -> {out}")


# ------------------------------------------------------------------ loudness helpers (BS.1770 K-weighting)
def _decode(p, ch):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "s16le", "-ac", str(ch), "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float64) / 32768
    return x.reshape(-1, ch) if ch > 1 else x


def kweight(x):
    from scipy.signal import lfilter
    # BS.1770 pre-filter (high shelf) + RLB high-pass, coefficients for 48 kHz
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)


def momentary(x, hop=0.1, win=0.4):
    """momentary loudness (LUFS) every `hop` s over `win` s windows; x mono or (n, ch)."""
    y = kweight(x); p = (y ** 2) if y.ndim == 1 else (y ** 2).sum(1)
    c = np.concatenate([[0], np.cumsum(p)]); W = int(win * SR); H = int(hop * SR)
    idx = np.arange(0, max(1, len(p) - W), H)
    ms = (c[idx + W] - c[idx]) / W
    return -0.691 + 10 * np.log10(np.maximum(ms, 1e-12)), idx / SR + win / 2


def integrated(x):
    l, _ = momentary(x); l = l[l > -70]
    if not len(l): return -70.0
    g = l[l > 10 * np.log10(np.mean(10 ** (l / 10))) - 10]
    return float(10 * np.log10(np.mean(10 ** (g / 10)))) if len(g) else -70.0


# ------------------------------------------------------------------ mix
def fill_tail(m, N, thr_db=-40.0, xf=0.5):
    """Generated tracks sometimes stop early (silence at the end). Extend the audible part by crossfading in a
    copy of the material just before its end, so the music plays until the video's end. Returns (music, seconds filled)."""
    fr = int(0.05 * SR); n = len(m) // fr
    if n < 10: return m, 0.0
    lv = 20 * np.log10(np.sqrt((m[:n * fr] ** 2).mean(1).reshape(n, fr).mean(1)) + 1e-9)
    loud = np.nonzero(lv > thr_db)[0]
    if not len(loud): return m, 0.0
    end = (loud[-1] + 1) * fr; need = N - end
    if need < int(0.6 * SR): return m, 0.0
    out = np.zeros((max(N, len(m)), 2)); out[:end] = m[:end]; X = int(xf * SR); pos = end
    while pos < N:
        L = min(int(8 * SR), end - X)                 # take up to 8 s ending at the audible end
        seg = m[end - L - X:end - X] if end - L - X >= 0 else m[:end - X]
        L = len(seg); ramp = np.linspace(0, 1, X)[:, None]
        out[pos - X:pos] = out[pos - X:pos] * (1 - ramp) + seg[:X] * ramp
        k = min(L - X, len(out) - pos); out[pos:pos + k] = seg[X:X + k]; pos += k
        if k <= 0: break
    print(f"[music] ! track went silent at {end / SR:.1f} s; extended {need / SR:.1f} s by crossfading earlier bars")
    return out, need / SR


def mix(ep, wav_in, wav_out):
    """wav_in (narration + SFX, 48 kHz stereo) + music.mp3 ducked by the narration -> wav_out. Returns stats."""
    o = opts(ep)
    with wave.open(str(wav_in)) as w:
        ch, sr, nfr = w.getnchannels(), w.getframerate(), w.getnframes()
        base = np.frombuffer(w.readframes(nfr), np.int16).astype(np.float64).reshape(-1, ch) / 32768
    if sr != SR:
        sys.exit(f"[music] {wav_in} must be {SR} Hz")
    if ch == 1:
        base = np.repeat(base, 2, 1)
    N = len(base)
    voice = np.zeros(N); v = _decode(ep.p("narration.mp3"), 1); voice[:min(N, len(v))] = v[:N]
    m = _decode(ep.p("music.mp3"), 2)
    m, filled = fill_tail(m, N)
    mus = np.zeros((N, 2)); mus[:min(N, len(m))] = m[:N]
    # level calibration: music integrated loudness -> voice integrated + duck_db (both K-weighted)
    Iv, Im = integrated(voice), integrated(m)
    g0 = Iv + o["duck_db"] - Im                                   # dB gain that puts music at duck level
    # sidechain: voice activity from the narration's RMS (10 ms frames)
    fr = int(0.01 * SR); nfrm = N // fr + 1
    pv = np.pad(voice, (0, nfrm * fr - N)).reshape(nfrm, fr)
    rms_db = 20 * np.log10(np.sqrt((pv ** 2).mean(1)) + 1e-9)
    peak = np.percentile(rms_db[rms_db > -60], 95) if (rms_db > -60).any() else -20
    act = (rms_db > peak - 30).astype(float)
    hold = int(o["hold"] / 0.01); la = int(o["lookahead"] / 0.01)
    if hold > 0:                                                  # bridge short gaps between words
        c = np.convolve(act, np.ones(hold), "full")[:nfrm]; act = (c > 0).astype(float)
    act = np.concatenate([act[la:], np.zeros(la)])                # look-ahead: duck before the word starts
    last = np.nonzero(act)[0]; last_t = (last[-1] + 1) * 0.01 if len(last) else 0
    first_t = last[0] * 0.01 if len(last) else 0
    target = np.where(act > 0, o["duck_db"], o["gap_db"]) - o["duck_db"]   # dB relative to duck level
    tt = np.arange(nfrm) * 0.01
    target = np.where(tt > last_t + 0.05, o["end_db"] - o["duck_db"], target)
    g = np.empty(nfrm); cur = target[0]
    aa = np.exp(-0.01 / o["attack"]); ar = np.exp(-0.01 / o["release"])
    for i in range(nfrm):                                         # one-pole attack (down) / release (up)
        k = aa if target[i] < cur else ar; cur = k * cur + (1 - k) * target[i]; g[i] = cur
    gs = np.interp(np.arange(N) / SR, tt, g)
    total = N / SR; fo = o["fade_out"]
    fade = np.clip((total - np.arange(N) / SR) / fo, 0, 1) * np.clip(np.arange(N) / SR / 0.05, 0, 1)
    gain = 10 ** ((g0 + gs) / 20) * fade
    md = mus * gain[:, None]
    out = base + md
    pk = np.abs(out).max()
    if pk > 0.99:                                                 # headroom only; the master loudnorm sets the level
        out *= 0.99 / pk
    with wave.open(str(wav_out), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
    # measurement: momentary loudness of ducked music vs voice
    lv, ts = momentary(voice); lm, _ = momentary(md)
    speak = (lv > Iv - 10) & (ts < last_t)
    lm2, ts2 = momentary(md, hop=0.05, win=0.2)                   # short windows for the (short) pauses
    win_act = np.array([act[max(0, int((x - 0.1) / 0.01)):int((x + 0.1) / 0.01) + 1].max(initial=0) for x in ts2])
    gap = (win_act == 0) & (ts2 > first_t + 0.2) & (ts2 < last_t)
    end = (ts2 > last_t + 0.1) & (ts2 < total - 0.1)
    diff = lm - lv
    stats = {"voice_I": round(Iv, 1), "music_raw_I": round(Im, 1), "music_gain_db": round(g0, 1),
             "music_under_voice_db": round(float(np.median(diff[speak])), 1) if speak.any() else None,
             "music_in_gaps_vs_voice_db": round(float(np.median(lm2[gap] - Iv)), 1) if gap.any() else None,
             "music_at_end_vs_voice_db": round(float(np.max(lm2[end] - Iv)), 1) if end.any() else None,
             "gap_seconds": round(float(gap.sum()) * 0.05, 2), "tail_filled_s": round(filled, 2), "settings": {k: o[k] for k in ("duck_db", "gap_db", "end_db", "attack", "release", "hold")}}
    (ep.build / "music_mix.json").write_text(json.dumps(stats, indent=1), encoding="utf-8")
    print(f"[music] mix: under voice {stats['music_under_voice_db']} dB, gaps {stats['music_in_gaps_vs_voice_db']} dB, "
          f"end {stats['music_at_end_vs_voice_db']} dB (vs voice, momentary LUFS) -> build/music_mix.json")
    return stats
