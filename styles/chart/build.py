"""Chart style: one chart HTML (charts/lib.js defineChart) rendered frame by frame in headless Chromium.
Audio: synthesized beat (music.mjs). Two modes (episode.json "narration"):
  false (default) beat only, as in the original chart kit;
  true            narration + word-timed subtitles from the shared overlay, beat ducked under the voice."""
import json, re, shutil, subprocess, sys
from pathlib import Path
from core import web as W
from core.config import run
from core.mux import mux
from core.qa import qa

HERE = Path(__file__).resolve().parent


def chart_file(ep):
    f = ep.p(ep.econf.get("chart", "chart.html"))
    if not f.exists():
        sys.exit(f"[chart] {f.name} missing (python -m studio new <ep> --style chart --chart speedrun 으로 시작)")
    return f


def prepare(ep):
    sys.stdout.flush()
    ep.ensure_dirs()
    web = W.stage(ep, {"lib.js": HERE / "charts" / "lib.js"})
    html = chart_file(ep).read_text(encoding="utf-8")
    fmt = f'<script>window.STUDIO_FORMAT = "{ep.format}";</script>'
    if ep.narrated:
        if not ep.p("words.json").exists():
            sys.exit("[chart] narration: true but no words.json (python -m studio tts <ep> 먼저)")
        words = ep.json("words.json")
        total = round(words[-1]["end"] + float(ep.econf.get("tail", ep.cfg.get("tail_hold", 1.0))), 2)
        extra = {"total": total, "stretch": bool(ep.econf.get("stretch", False)),
                 "subY": ep.econf.get("subtitle_y", 968 if ep.landscape else 1480),
                 "subSize": ep.econf.get("subtitle_size", 60 if ep.landscape else 76),
                 "overlayTitle": bool(ep.econf.get("overlay_title", False)),
                 "keyColor": ep.econf.get("subtitle_key_color", "#ffd628")}
        data = W.episode_data(ep, extra)
        if not ep.econf.get("overlay_footer", False):
            data["footer"] = None
        W.write_data(web, data)
        inject = fmt + '<script src="episode.data.js"></script><script src="overlay.js"></script><script src="lib.js"></script>'
    else:
        inject = fmt + '<script src="overlay.js"></script><script src="lib.js"></script>'
    html, n = re.subn(r'<script src="lib\.js"></script>', inject, html, count=1)
    if not n:
        sys.exit('[chart] chart HTML must load <script src="lib.js"></script>')
    (web / "index.html").write_text(html, encoding="utf-8")
    W.render(ep, web, "--info")
    tl = W.timeline(web)
    print(f"[chart] {tl['duration']}s, hits {tl['hits']}, narration {'on' if ep.narrated else 'off'}")
    return web


def preview(ep, a):
    web = prepare(ep)
    (ep.out / "frames").mkdir(parents=True, exist_ok=True)
    if a.at and "," in a.at and not a.sheet:
        W.render(ep, web, ep.out / "frames" / "stills", "--stills", a.at)
        print("stills ->", ep.out / "frames" / "stills")
    else:
        W.render(ep, web, ep.out / "frames" / "sheet.png", "--sheet", a.at or "12")
        print("preview ->", ep.out / "frames" / "sheet.png")


def audio(ep, web):
    tl = W.timeline(web)
    dur = tl["duration"]; hits = ",".join(str(h) for h in tl.get("hits", []))
    bpm = ep.econf.get("bpm", ep.cfg["chart"]["bpm"]); key = ep.econf.get("key", ep.cfg["chart"]["key"])
    beat = ep.build / "beat.wav"
    cmd = [W.node(), str(HERE / "beat.mjs"), str(beat), str(dur), "--bpm", str(bpm), "--key", str(key)]
    if hits:
        cmd += ["--hits", hits]
    run(cmd)
    mix = ep.build / "mix.wav"
    if ep.narrated:
        lvl = float(ep.econf.get("bed_level", ep.cfg["chart"].get("bed_level_narrated", 0.22)))
        fc = (f"[1:a]aresample=48000,aformat=channel_layouts=stereo,volume={lvl}[b];"
              f"[0:a]aresample=48000,aformat=channel_layouts=stereo,apad,asplit=2[v][sc];"
              f"[b][sc]sidechaincompress=threshold=0.02:ratio=5:attack=15:release=350[bd];"
              f"[v][bd]amix=inputs=2:duration=shortest:normalize=0[m]")
        run(["ffmpeg", "-v", "error", "-y", "-i", ep.p("narration.mp3"), "-i", beat, "-filter_complex", fc,
             "-map", "[m]", "-t", str(dur), "-ar", "48000", mix])
    else:
        run(["ffmpeg", "-v", "error", "-y", "-i", beat, "-t", str(dur), "-ar", "48000", "-ac", "2", mix])
    print("->", mix)


def build(ep, a):
    print("[1/6] prepare"); web = prepare(ep)
    print("[2/6] contact sheet"); (ep.out / "frames").mkdir(parents=True, exist_ok=True)
    W.render(ep, web, ep.out / "frames" / "sheet.png", "--sheet", "12")
    print("[3/6] render"); W.render(ep, web, ep.build / "video_only.mp4", "--workers", a.workers or ep.cfg["render"].get("workers", 2))
    print("[4/6] audio"); audio(ep, web)
    print("[5/6] mux"); mux(ep)
    tl = W.timeline(web)
    W.grab_thumb(ep, float(ep.metadata.get("thumbnail_time", max(0.5, tl["duration"] - 2.5))))
    if (W.timeline(web).get("width"), W.timeline(web).get("height")) != tuple(ep.size):
        print(f"! chart canvas {tl.get('width')}x{tl.get('height')} != {ep.format} {ep.size[0]}x{ep.size[1]}")
    print("[6/6] qa"); return qa(ep)


def step(ep, name, a):
    raise SystemExit(f"{ep.style}: single steps are mux | qa (build runs the rest)")
