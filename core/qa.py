"""QA for any style: format, duration (vs expected), decoded frame count, A/V length match, loudness, faststart,
frame grabs + contact sheet in out/frames/. Renders have silently truncated before, so frame count is always checked."""
import json, re, subprocess
from pathlib import Path
from .config import run


def probe(v):
    r = run(["ffprobe", "-v", "error", "-show_entries",
             "format=duration:stream=codec_type,codec_name,profile,pix_fmt,width,height,r_frame_rate,duration,nb_frames",
             "-of", "json", v], capture_output=True, text=True)
    return json.loads(r.stdout)


def count_frames(v):
    r = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets",
             "-of", "csv=p=0", v], capture_output=True, text=True)
    return int(r.stdout.strip().split(",")[0])


def assert_frames(v, n, tol=1):
    """Fail loudly when a silent render came out short (the classic silent-truncation bug)."""
    got = count_frames(v)
    if abs(got - n) > tol:
        raise SystemExit(f"[qa] {v}: {got} frames encoded, expected {n} -> render truncated, rerun it")
    print(f"[qa] {Path(v).name}: {got}/{n} frames OK")


def check_video(v, expected=None, out_dir=None, max_dur=60.0, lufs=-14.0, need_audio=True, grabs=True, label=None, size=(1080, 1920)):
    """Return (ok, result dict). expected = intended duration in seconds (None = skip that check);
    size = expected (width, height); max_dur = hard limit (None = no limit, e.g. landscape)."""
    v = Path(v)
    info = probe(v)
    vs = next(s for s in info["streams"] if s["codec_type"] == "video")
    aus = [s for s in info["streams"] if s["codec_type"] == "audio"]
    dur = float(info["format"]["duration"])
    vdur = float(vs.get("duration") or dur)
    nfr = count_frames(v)
    num, den = (int(x) for x in vs["r_frame_rate"].split("/"))
    fps = num / den
    checks = {
        f"{size[0]}x{size[1]}": (vs["width"], vs["height"]) == tuple(size),
        "h264 main yuv420p": vs["codec_name"] == "h264" and vs.get("profile") == "Main" and vs["pix_fmt"] == "yuv420p",
        "30fps": vs["r_frame_rate"] in ("30/1", "30000/1001"),
        "frame count = video duration x fps": abs(nfr - vdur * fps) <= 2,
    }
    if max_dur:
        checks[f"duration < {max_dur:g}s"] = dur < max_dur
    if expected:
        checks[f"duration ≈ expected {expected:.2f}s (±0.25s)"] = abs(dur - expected) <= 0.25
        checks[f"frames ≈ expected {round(expected * fps)}"] = abs(nfr - round(expected * fps)) <= 3
    I = TP = None
    if need_audio:
        checks["aac audio"] = bool(aus) and aus[0]["codec_name"] == "aac"
        if aus:
            adur = float(aus[0].get("duration") or dur)
            checks["audio length ≈ video length (±0.15s)"] = abs(adur - vdur) <= 0.15
            e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(v), "-af", "ebur128=peak=true", "-f", "null", "-"],
                               capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
            summ = e[e.rfind("Summary:"):]
            I = float(re.search(r"I:\s+(-?[\d.]+) LUFS", summ).group(1))
            tp = re.search(r"Peak:\s+(-?[\d.]+|-inf) dBFS", summ)
            TP = float(tp.group(1)) if tp and tp.group(1) != "-inf" else None
            checks[f"loudness {lufs:g}±1 LUFS"] = abs(I - lufs) <= 1.0
            checks["true peak < -1 dBFS"] = TP is not None and TP < -1.0
    head = open(v, "rb").read(64 * 1024)
    checks["faststart (moov first)"] = head.find(b"moov") != -1 and (head.find(b"mdat") == -1 or head.find(b"moov") < head.find(b"mdat"))
    print(f"{label or v.name}: {vs['width']}x{vs['height']} {vs['codec_name']}/{vs.get('profile')} {vs['r_frame_rate']} "
          f"dur {dur:.2f}s  frames {nfr}" + (f"  loudness {I} LUFS  true peak {TP} dBFS" if I is not None else ""))
    for k, ok in checks.items():
        print(f"  [{'OK' if ok else '!!'}] {k}")
    res = {"file": str(v), "duration": dur, "frames": nfr, "expected": expected, "lufs": I, "true_peak": TP, "checks": checks}
    if grabs and out_dir:
        res["contact"] = str(contact(v, Path(out_dir), dur))
        print("  frames ->", res["contact"], "(열어서 제목·자막 잘림/겹침 확인)")
    return all(checks.values()), res


def contact(v, fr, dur):
    from PIL import Image
    fr.mkdir(parents=True, exist_ok=True)
    times = [round(x, 1) for x in (1.0, dur * 0.15, dur * 0.3, dur * 0.5, dur * 0.7, dur * 0.85, max(0.1, dur - 1.5))]
    ims = []
    for t in times:
        p = fr / f"f_{t}.png"
        run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", v, "-frames:v", "1", p]); ims.append(Image.open(p))
    land = ims[0].width > ims[0].height
    tw, th = (480, 270) if land else (270, 480)
    cols = 4 if land else len(ims)
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (tw * cols, th * rows))
    for i, im in enumerate(ims):
        sheet.paste(im.resize((tw, th)), (tw * (i % cols), th * (i // cols)))
    sheet.save(fr / "contact.png")
    return fr / "contact.png"


def expected_duration(ep):
    """Intended length per style: story/footage = last word + tail_hold; motion/chart = build/web/timeline.json."""
    tl = ep.build / "web" / "timeline.json"
    if ep.style not in ("story", "footage") and tl.exists():
        return float(json.loads(tl.read_text(encoding="utf-8"))["duration"])
    if ep.p("words.json").exists() and ep.style in (None, "story", "footage"):
        return ep.total()
    return None


def qa(ep):
    """Format-specific expectations: shorts = 1080x1920 and < 60 s; landscape = 1920x1080, no max length,
    1280x720 thumbnail and (when chapters.json exists) YouTube chapter rules."""
    ok, res = check_video(ep.video_path, expected_duration(ep), ep.out / "frames", lufs=float(ep.cfg["loudness"]["I"]),
                          size=tuple(ep.fmt["size"]), max_dur=ep.fmt["max_duration"], label=f"{ep.video_path.name} [{ep.format}]")
    res["format"] = ep.format
    lo, hi = ep.fmt["target"]
    if ep.thumb_path.exists():
        from PIL import Image
        with Image.open(ep.thumb_path) as im:
            tsz = im.size
        good = tsz == tuple(ep.fmt["thumb"])
        print(f"  [{'OK' if good else '!!'}] thumbnail {tsz[0]}x{tsz[1]} {ep.thumb_path.stat().st_size // 1024} KB "
              f"(want {ep.fmt['thumb'][0]}x{ep.fmt['thumb'][1]}; upload recompresses anything over 2 MB)")
        res["checks"]["thumbnail size"] = good; ok &= good
    if ep.landscape:
        ch = ep.chapters()
        if ch:
            from .chapters import warn
            cok = warn(ch, res["duration"])
            print(f"  [{'OK' if cok else 'i '}] YouTube chapters: {len(ch)} (first 00:00, >= 3, each >= 10 s)")
            res["chapters"] = ch
        else:
            print("  [i] no chapters.json (add '# 제목' lines to script.txt, then: python -m studio chapters <ep>)")
        if ok and ep.narrated and not (lo <= res["duration"] <= hi + 30):
            print(f"  [i] 가로 영상 권장 길이 {lo // 60}~{hi // 60}분 (지금 {res['duration'] / 60:.1f}분, 테스트라면 무시)")
    elif ok and res["duration"] > 50 and ep.narrated:
        print(f"  [i] {lo}~{hi}초 권장 (속도 1.2, 쉼 줄이기)")
    (ep.out / "qa.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    return ok
