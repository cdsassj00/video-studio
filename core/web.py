"""Helpers for the canvas styles (motion, chart): stage a self-contained web folder in <episode>/build/web
(index.html + engine js + shared overlay.js + fonts + episode.data.js), then drive core/web/render.mjs."""
import json, os, shutil, subprocess, sys
from pathlib import Path
from .config import WEB_DIR, FONT_DIR, STUDIO_DIR

TIMING_JS = WEB_DIR / "timing.js"   # shared springs + beat grid (also inlined into pieces)


def stage(ep, files):
    """Copy shared assets + given {dest_name: src_path} into build/web. Returns the web dir."""
    web = ep.build / "web"
    web.mkdir(parents=True, exist_ok=True)
    (web / "fonts").mkdir(exist_ok=True)
    for f in FONT_DIR.iterdir():
        if f.suffix in (".woff2", ".ttf", ".otf") and not (web / "fonts" / f.name).exists():
            shutil.copy2(f, web / "fonts" / f.name)
    shutil.copy2(WEB_DIR / "overlay.js", web / "overlay.js")
    for name, src in files.items():
        shutil.copy2(src, web / name)
    if ep.p("narration.mp3").exists():
        shutil.copy2(ep.p("narration.mp3"), web / "narration.mp3")   # for ?play preview in a browser
    return web


def keywords(ep):
    """Subtitle keywords (yellow): episode.json keywords > metadata.subtitle_keywords > shots.json subtitle_keywords."""
    if ep.econf.get("keywords"):
        return ep.econf["keywords"]
    if ep.metadata.get("subtitle_keywords"):
        return ep.metadata["subtitle_keywords"]
    if ep.p("shots.json").exists():
        return ep.json("shots.json").get("subtitle_keywords", [])
    return []


def episode_data(ep, extra=None):
    """window.EPISODE_DATA for the overlay: words, subtitle chunks, title lines, keywords, footer."""
    words = ep.json("words.json"); subs = ep.json("subtitles.json")
    toks = [t for s in subs for t in s["text"].split()]
    if toks != [w["word"] for w in words]:
        sys.exit("subtitles.json tokens do not match words.json (rerun: python -m studio tts <ep> --words-only)")
    title = ep.econf.get("titleLines") or ep.metadata.get("video_title_lines")
    if not title or len(title) != 2:
        sys.exit("need 2 title lines: metadata.json video_title_lines (or episode.json titleLines)")
    d = {"titleLines": title, "words": words, "subtitles": subs, "keywords": keywords(ep), "footer": ep.footer_lines(),
         "format": ep.format, "chapters": ep.chapters() if ep.landscape else [],
         "titleCard": bool(ep.econf.get("title_card", True)), "titleCardDur": float(ep.econf.get("title_card_dur", 3.6))}
    if ep.econf.get("beat"):                 # opt-in beat grid (core/rules/beat-grid.md)
        d["beat"] = ep.econf["beat"]
    if ep.econf.get("tokens"):               # opt-in design tokens (core/rules/design-tokens.md)
        tp = ep.p(ep.econf["tokens"])
        if not tp.exists():
            sys.exit(f"episode.json tokens: {tp} not found (python -m studio tokens <screenshot> -o {tp})")
        d["tokens"] = json.loads(tp.read_text(encoding="utf-8"))
    d.update(extra or {})
    return d


def write_data(web, data):
    (web / "episode.data.js").write_text("window.EPISODE_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")


def node():
    n = shutil.which("node")
    if not n:
        sys.exit("node (18+) 가 PATH 에 없습니다: https://nodejs.org 설치 후 video-studio 폴더에서 npm install")
    return n


def render(ep, web, *args):
    """node core/web/render.mjs <web> ...args  (CHROMIUM_PATH from config/env if set)."""
    env = dict(os.environ)
    env["SIZE"] = "%dx%d" % tuple(ep.size)
    cp = ep.cfg.get("render", {}).get("chromium_path")
    if cp:
        env["CHROMIUM_PATH"] = os.path.expanduser(cp)
    if ep.cfg.get("render", {}).get("format") == "jpeg":
        env.setdefault("FORMAT", "jpeg")
    cmd = [node(), str(WEB_DIR / "render.mjs"), str(web), *[str(a) for a in args]]
    sys.stdout.flush()
    r = subprocess.run(cmd, env=env, cwd=str(STUDIO_DIR), stdout=subprocess.DEVNULL if "--info" in args else None)
    if r.returncode != 0:
        sys.exit(f"render failed (exit {r.returncode}): {' '.join(cmd)}")


def timeline(web):
    return json.loads((Path(web) / "timeline.json").read_text(encoding="utf-8"))


def grab_thumb(ep, t):
    """Thumbnail for canvas styles = one frame of the final video at time t, at the format's thumbnail size
    (shorts 1080x1920 PNG, landscape 1280x720 JPG to stay well under YouTube's 2 MB limit)."""
    from .config import run
    tw, th = ep.fmt["thumb"]
    out = ep.out / ("thumb.jpg" if ep.landscape else "thumb.png")
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", ep.video_path, "-frames:v", "1",
         "-vf", f"scale={tw}:{th}:flags=lanczos", *(["-q:v", "2"] if ep.landscape else []), out])
    print("->", out)


def copyfit(target, web=None, fmt="sq", strict=False):
    """longest-copy check (core/rules/copy-fit.md): <target>/layout.json strings wrapped with the page's own fonts.
    Returns True when every string fits; prints PASS/FAIL rows and writes <target>/out/copyfit.png/.json."""
    cmd = [node(), str(WEB_DIR / "copyfit.mjs"), str(target), "--fmt", fmt] + (["--web", str(web)] if web else [])
    sys.stdout.flush()
    r = subprocess.run(cmd, cwd=str(STUDIO_DIR))
    if r.returncode and strict:
        sys.exit("copy fit failed: shorten the copy, widen the box or move it (core/rules/copy-fit.md)")
    if r.returncode:
        print("  [!!] copy fit failed (see above): shorten / widen / move before going further")
    return r.returncode == 0
