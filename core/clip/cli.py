"""`python -m studio clip ...` — vertical clip shorts from licensed real footage (skills/clip-shorts/SKILL.md).

  clip new <dir> [--like hearing|classic] [--source file]   clip folder with clip.json (from templates/clip or an example)
  clip license <dir> [--check]          source + license gate -> license.json + licenses.md (build refuses unless ALLOWED)
  clip isvp <comm> <filename> [--download out.mp4]   Senate committee hearing stream (official feed) -> URL / file
  clip transcribe <dir> [--scan | --window a-b] [--model ..] [--engine whisper|scribe] [--file f --lang ko]
                                        faster-whisper: --scan = whole source small.en, --window = medium.en (+-margin)
  clip find <dir> "phrase" | --at a-b   search the transcript / print the words of a window (pick the hook)
  clip cut <dir> [--stills]             lint (hook window, first line <= 2 s, zoom jump per cut, closing, metadata)
                                        + quotes vs transcript + timeline; --stills = crop boxes on source frames
  clip voice <dir> [--from take.mp3]    closing comment by Bin (ElevenLabs) -> build/closing.wav (+ line2_at hint)
  clip build <dir> [--force]            gate + lint + render out/<slug>.mp4 + QA + out/metadata.json
  clip qa <dir>                         QA again (1080x1920, 30 fps, <60 s, -14 LUFS, TP <= -1.5) + contact sheet
  clip meta <dir>                       write out/metadata.json (private) from clip.json
  clip upload <dir> --confirm           YouTube upload, PRIVATE, only after the user said OK"""
import argparse, json, shutil, sys
from pathlib import Path
from core.config import STUDIO_DIR, need_ffmpeg

from .spec import Clip, lint, verify_quotes, words

ACTIONS = ["new", "license", "isvp", "transcribe", "find", "cut", "voice", "build", "qa", "meta", "upload"]


def add_parser(sub):
    p = sub.add_parser("clip", help="clip shorts from licensed footage: " + "|".join(ACTIONS))
    p.add_argument("action", choices=ACTIONS)
    p.add_argument("rest", nargs=argparse.REMAINDER)
    return p


def _ap(prog):
    return argparse.ArgumentParser(prog=f"studio clip {prog}")


def main(a):
    need_ffmpeg()
    return globals()["do_" + a.action](a.rest)


def do_new(rest):
    ap = _ap("new"); ap.add_argument("dir"); ap.add_argument("--like", choices=["hearing", "classic"]); ap.add_argument("--source")
    o = ap.parse_args(rest); d = Path(o.dir)
    if (d / "clip.json").exists():
        sys.exit(f"{d}/clip.json already exists")
    d.mkdir(parents=True, exist_ok=True)
    src = STUDIO_DIR / ("examples/clip-" + o.like if o.like else "templates/clip") / "clip.json"
    j = json.loads(src.read_text(encoding="utf-8"))
    j["slug"] = d.name.replace("-", "_")
    if o.source:
        j["source"]["file"] = str(Path(o.source).resolve())
    (d / "clip.json").write_text(json.dumps(j, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for x in ("media", "stt", "build", "out"):
        (d / x).mkdir(exist_ok=True)
    if o.like:                                   # the example's transcript window comes along (small JSON)
        for f in (src.parent / "stt").glob("*.json"):
            shutil.copy2(f, d / "stt" / f.name)
    print(f"{d}/clip.json (from {src.relative_to(STUDIO_DIR)}). Next: fill source, then `clip license {d} --check`")


def do_license(rest):
    from . import license as L
    ap = _ap("license"); ap.add_argument("dir"); ap.add_argument("--check", action="store_true", help="fetch evidence (network)")
    o = ap.parse_args(rest); c = Clip(o.dir)
    if o.check:
        st = L.check(c)
    else:
        st, why = L.gate(c); print(f"[license] {st}: " + "; ".join(why) + "  (cached; --check to refresh + rewrite licenses.md)")
    sys.exit(0 if st == "ALLOWED" else 1)


def do_isvp(rest):
    from . import isvp
    ap = _ap("isvp"); ap.add_argument("comm", help="committee code, e.g. help, govtaff (HSGAC), commerce, judiciary")
    ap.add_argument("filename", help="e.g. help072926 (from the hearing page's ISVP iframe)"); ap.add_argument("--download")
    o = ap.parse_args(rest)
    u = isvp.resolve(o.comm, o.filename); print(u)
    if o.download:
        Path(o.download).parent.mkdir(parents=True, exist_ok=True); isvp.download(u, o.download); print("->", o.download)


def do_transcribe(rest):
    from . import stt
    ap = _ap("transcribe"); ap.add_argument("dir"); ap.add_argument("--scan", action="store_true", help="whole source, small.en")
    ap.add_argument("--window", help="a-b source seconds (medium.en)"); ap.add_argument("--margin", type=float, default=10.0)
    ap.add_argument("--model"); ap.add_argument("--engine", choices=["whisper", "scribe"], default="whisper")
    ap.add_argument("--file", help="transcribe this file instead of the source (e.g. build/closing.wav)"); ap.add_argument("--lang", default="en")
    ap.add_argument("--threads", type=int)
    o = ap.parse_args(rest); c = Clip(o.dir)
    src = Path(o.file) if o.file else c.src()
    if not src.is_absolute() and not src.exists():
        src = c.dir / src
    start = dur = None
    if o.window:
        a, b = (float(x) for x in o.window.split("-")); start = max(0.0, a - o.margin); dur = b + o.margin - start
    model = o.model or ("small.en" if (o.scan or not o.window) and o.lang == "en" else "medium.en" if o.lang == "en" else "small")
    tag = f"{src.stem}_{int(start)}-{int(start + dur)}" if o.window else src.stem
    out = c.dir / "stt" / f"{tag}.{model if o.engine == 'whisper' else 'scribe'}.json"
    if o.engine == "scribe":
        stt.scribe(src, out, o.lang, start, dur)
    else:
        stt.whisper(src, out, model, o.lang, start, dur, o.threads)
    if o.window and not o.file:
        c.j["transcript"] = str(out.relative_to(c.dir))
        c.path.write_text(json.dumps(c.j, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"clip.json transcript -> {c.j['transcript']}")


def do_find(rest):
    ap = _ap("find"); ap.add_argument("dir"); ap.add_argument("phrase", nargs="?"); ap.add_argument("--at", help="a-b source seconds")
    ap.add_argument("--stt", help="transcript json (default: clip.json transcript, else the newest in stt/)")
    o = ap.parse_args(rest); c = Clip(o.dir)
    p = Path(o.stt) if o.stt else (c.dir / c.j["transcript"] if c.j.get("transcript") else max((c.dir / "stt").glob("*.json"), key=lambda q: q.stat().st_mtime))
    W = words(p)
    if o.at:
        a, b = (float(x) for x in o.at.split("-"))
        line, t0 = [], None
        for s, e, w in W:
            if a <= s <= b:
                t0 = s if t0 is None else t0; line.append(w)
                if w.endswith((".", "?", "!")):
                    print(f"{t0:8.2f}  {' '.join(line)}"); line, t0 = [], None
        if line:
            print(f"{t0:8.2f}  {' '.join(line)}")
        return
    q = [x.lower().strip(".,?!") for x in (o.phrase or "").split()]
    toks = [w.lower().strip(".,?!\"'") for _, _, w in W]
    n = 0
    for i in range(len(toks) - len(q) + 1):
        if toks[i:i + len(q)] == q:
            ctx = " ".join(w for _, _, w in W[max(0, i - 8):i + len(q) + 12])
            h = int(W[i][0] // 3600); m = int(W[i][0] % 3600 // 60); s = W[i][0] % 60
            print(f"{W[i][0]:9.2f}s ({h}:{m:02d}:{s:05.2f})  …{ctx}…"); n += 1
    print(f"{n} hit(s) in {p.name}")


def do_cut(rest):
    ap = _ap("cut"); ap.add_argument("dir"); ap.add_argument("--stills", action="store_true")
    o = ap.parse_args(rest); c = Clip(o.dir)
    ok = report(c)
    if o.stills:
        crop_stills(c)
    sys.exit(0 if ok else 1)


def report(c):
    E, W = lint(c)
    print(f"{c.slug}: body {c.body:.2f}s + closing {c.total - c.body:.2f}s = {c.total:.2f}s")
    for i, s in enumerate(c.segments):
        print(f"  seg {i + 1}: src {s['in']:.2f}-{s['out']:.2f} -> out {c.offsets[i]:.2f}-{c.offsets[i] + s['out'] - s['in']:.2f}  "
              f"crop {s['crop'][0]}x{s['crop'][1]}+{s['crop'][2]}+{s['crop'][3]} (zoom {c.zoom(i):.3f})" + (f"  cut: {s['why']}" if s.get("why") else ""))
    rows = verify_quotes(c)
    if rows is None:
        W.append("no transcript: quotes not verified (clip transcribe --window a-b)")
    else:
        bad = [r for r in rows if not r[0]]
        print(f"  quotes vs transcript: {len(rows) - len(bad)}/{len(rows)} match (>= 0.8)")
        for ok, sc, en, heard in bad:
            W.append(f"quote {sc:.2f}: {en!r} vs heard {heard!r}")
    for e in E:
        print("  [!!]", e)
    for w in W:
        print("  [i ]", w)
    if not E:
        print("  lint OK")
    return not E


def crop_stills(c):
    """One frame per segment (1 s in) with the crop box drawn: check the face sits in the upper third, nothing cut."""
    import subprocess
    from PIL import Image, ImageDraw
    c.build.mkdir(parents=True, exist_ok=True); ims = []
    for i, s in enumerate(c.segments):
        p = c.build / f"crop_{i + 1}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(s["in"] + 1.0), "-i", str(c.src()), "-frames:v", "1", str(p)], check=True)
        im = Image.open(p).convert("RGB"); d = ImageDraw.Draw(im)
        w, h, x, y = s["crop"]
        d.rectangle([x, y, x + w, y + h], outline=(255, 215, 0), width=4)
        d.text((x + 8, y + 8), f"seg {i + 1} {w}x{h}", fill=(255, 215, 0))
        ims.append(im)
    W = sum(i.width for i in ims); H = max(i.height for i in ims)
    sheet = Image.new("RGB", (W, H)); x = 0
    for im in ims:
        sheet.paste(im, (x, 0)); x += im.width
    sheet.save(c.build / "crops.jpg", quality=85); print("  crops ->", c.build / "crops.jpg")


def do_voice(rest):
    from . import voice
    ap = _ap("voice"); ap.add_argument("dir"); ap.add_argument("--from", dest="src", help="process this take instead of calling ElevenLabs")
    o = ap.parse_args(rest); voice.make(Clip(o.dir), o.src)


def do_build(rest):
    from . import license as L, render
    ap = _ap("build"); ap.add_argument("dir"); ap.add_argument("--force", action="store_true", help="build despite lint errors (drafts)")
    o = ap.parse_args(rest); c = Clip(o.dir)
    st, why = L.gate(c)
    if st != "ALLOWED":
        sys.exit(f"[license] {st}: {'; '.join(why)} -> fix the source (clip license {o.dir} --check); nothing rendered")
    if not report(c) and not o.force:
        sys.exit("lint errors (see above); --force renders a draft anyway")
    render.build(c)
    ok = qa(c)
    meta(c)
    sys.exit(0 if ok else 1)


def do_qa(rest):
    ap = _ap("qa"); ap.add_argument("dir"); o = ap.parse_args(rest)
    sys.exit(0 if qa(Clip(o.dir)) else 1)


def qa(c):
    from core.qa import check_video
    from core.formats import FORMATS
    f = FORMATS["shorts"]
    ok, res = check_video(c.video, c.total, c.out / "frames", lufs=c.audio["lufs"], size=f["size"], max_dur=f["max_duration"],
                          label=f"{c.video.name} [clip]")
    tp_ok = res["true_peak"] is not None and res["true_peak"] <= c.audio["tp"] + 0.05
    print(f"  [{'OK' if tp_ok else '!!'}] true peak <= {c.audio['tp']} dBFS (clip rule, AAC decoded)")
    res["checks"][f"true peak <= {c.audio['tp']}"] = tp_ok
    ok &= tp_ok
    (c.out / "qa.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    print("[qa]", "PASS" if ok else "FAIL")
    return ok


def meta(c):
    m = dict(c.j.get("metadata", {}))
    m["privacyStatus"] = "private"
    m["file"] = str(c.video)
    s = c.j["source"]
    m["source"] = {k: s[k] for k in ("title", "publisher", "date", "page", "url", "youtube", "license") if s.get(k)}
    m["source"]["segments_sec"] = [[g["in"], g["out"]] for g in c.segments]
    if c.closing:
        k = c.closing
        v = k.get("voice", {})
        m["closing_commentary"] = {"text": k["text"], "voice": f"ElevenLabs {v.get('name', '')} {v.get('voice_id', '')}, {v.get('model', '')}, speed {v.get('speed', '')}".strip(),
                                   "start_sec": round(c.body, 3), "duration_sec": k["duration"], "label": "channel's interpretation (not the speaker's words)"}
    c.out.mkdir(parents=True, exist_ok=True)
    (c.out / "metadata.json").write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8")
    print("[meta]", c.out / "metadata.json", "(privacyStatus private)")
    return m


def do_meta(rest):
    ap = _ap("meta"); ap.add_argument("dir"); o = ap.parse_args(rest); meta(Clip(o.dir))


def do_upload(rest):
    ap = _ap("upload"); ap.add_argument("dir"); ap.add_argument("--confirm", action="store_true", help="the user said OK to upload (private)")
    o = ap.parse_args(rest); c = Clip(o.dir)
    if not o.confirm:
        sys.exit("upload needs --confirm: show the user the video + out/metadata.json first and upload only after they say OK")
    from types import SimpleNamespace
    from core.config import load_config
    from core.upload import upload
    m = json.loads((c.out / "metadata.json").read_text(encoding="utf-8")) if (c.out / "metadata.json").exists() else meta(c)
    ep = SimpleNamespace(cfg=load_config(), metadata=m, video_path=c.video, thumb_path=c.out / "_no_thumb", out=c.out,
                         landscape=False, chapters=lambda: [])
    upload(ep, privacy="private")
