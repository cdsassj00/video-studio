"""Motion style: canvas scene engine (engine/motion.js + the episode's scenes.js) rendered frame by frame in headless
Chromium (core/web/render.mjs); synthesized sound from sound.json (sound.py); shared format-aware overlay for
title/chapter/subtitles/footer. The whiteboard and scrapbook styles reuse this module with an extra theme library
(`Canvas(extra={...})`), so every engine feature and both formats work for them too."""
import os, subprocess, sys
from pathlib import Path
from core import web as W
from core.mux import mux
from core.qa import qa

HERE = Path(__file__).resolve().parent
HTML = """<!doctype html><html><head><meta charset="utf-8">
<style>html,body{{margin:0;background:#000}}canvas{{display:block;max-height:100vh;max-width:100vw}}</style></head>
<body><canvas id="c"></canvas>
<script src="episode.data.js"></script><script src="overlay.js"></script><script src="timing.js"></script><script src="motion.js"></script><script src="kit.js"></script>{extra}<script src="scenes.js"></script>
</body></html>
"""


# Canvas-engine styles whose component library can be mixed into another canvas style's episode.
# episode.json: {"style": "motion", "mix": ["capture", "whiteboard"]} -> CAP.* / WB.* components are usable in scenes.js;
# backdrop + overlay theme stay the primary style's (per-scene theme switching is not supported yet).
MIXABLE = {"whiteboard": "whiteboard.js", "scrapbook": "scrapbook.js", "capture": "capture.js"}


def mix_libs(ep, primary):
    out = {}
    for m in ep.econf.get("mix", []) or []:
        if m == primary or m == "motion":
            continue
        if m not in MIXABLE:
            sys.exit(f"[mix] {m!r} can't be mixed into a canvas episode (mixable: {', '.join(MIXABLE)}; story/footage/chart are separate renderers)")
        out[MIXABLE[m]] = HERE.parent / m / MIXABLE[m]
    return out


class Canvas:
    """A scene-engine style. extra = {file name in build/web: source path} loaded after motion.js (theme + helpers)."""

    def __init__(self, name="motion", extra=None):
        self.name = name; self.extra = extra or {}

    def prepare(self, ep):
        sys.stdout.flush()
        for f in ("scenes.js", "words.json", "subtitles.json", "narration.mp3"):
            if not ep.p(f).exists():
                sys.exit(f"[{self.name}] {f} missing in {ep.dir} (tts 먼저, scenes.js 는 templates/{self.name} 참고)")
        ep.ensure_dirs()
        files = {"timing.js": W.TIMING_JS, "motion.js": HERE / "engine" / "motion.js", "kit.js": HERE / "engine" / "kit.js", "scenes.js": ep.p("scenes.js")}
        mixed = mix_libs(ep, self.name)
        files.update(mixed); files.update(self.extra)
        web = W.stage(ep, files)
        W.write_data(web, W.episode_data(ep))
        # mixed style libraries first (their components only: the theme they set is undone), then the primary style's
        extra = ""
        if mixed:
            extra += "<script>window.__THEME0 = MS.theme;</script>" + "".join(f'<script src="{n}"></script>' for n in mixed) \
                     + "<script>MS.theme = window.__THEME0;</script>"
        extra += "".join(f'<script src="{n}"></script>' for n in self.extra)
        (web / "index.html").write_text(HTML.format(extra=extra), encoding="utf-8")
        W.render(ep, web, "--info")
        tl = W.timeline(web)
        print(f"[{self.name}] {ep.format} {tl.get('width')}x{tl.get('height')}, {len(tl['scenes'])} scenes, {tl['duration']}s, hits {tl['hits']}")
        return web

    def preview(self, ep, a):
        web = self.prepare(ep)
        (ep.out / "frames").mkdir(parents=True, exist_ok=True)
        if getattr(a, "range", None):                 # partial-range clip around a scene boundary (global frames)
            clip = ep.out / "frames" / f"range_{a.range}.mp4"
            W.render(ep, web, clip, "--range", a.range)
            mix = ep.build / "mix.wav"
            if mix.exists():                          # add the matching audio from the last build (same frames)
                fps = W.timeline(web).get("fps", 30)
                f0 = int(a.range.split("-")[0]); tmp = clip.with_suffix(".a.mp4")
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(clip), "-ss", f"{f0 / fps:.4f}", "-i", str(mix), "-map", "0:v",
                                "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", str(tmp)], check=True)
                tmp.replace(clip); print("  + audio from", mix)
            print("range preview ->", clip)
            if not a.at:
                return
        out = ep.out / "frames" / "sheet.png"
        W.render(ep, web, out, "--sheet", a.at or ("16" if ep.landscape else "24"))
        print("preview ->", out, f"(live: open {web / 'index.html'}?play in a browser)")
        if (ep.dir / "layout.json").exists():          # longest-copy check (core/rules/copy-fit.md), opt-in
            W.copyfit(ep.dir, web)

    def sound(self, ep, web):
        from core import music
        env = dict(os.environ, SHORTS_MUSIC="1" if music.enabled(ep) else "0")   # BGM on -> sound.py mutes its musical beds
        return subprocess.Popen([sys.executable, str(HERE / "sound.py"), str(ep.dir), str(ep.build / "mix.wav"), str(web / "timeline.json")], env=env)

    def build(self, ep, a):
        print("[1/6] prepare"); web = self.prepare(ep)
        print("[2/6] contact sheet"); (ep.out / "frames").mkdir(parents=True, exist_ok=True)
        W.render(ep, web, ep.out / "frames" / "sheet.png", "--sheet", "16" if ep.landscape else "24")
        print("[3/6] sound (parallel) + render")
        sp = self.sound(ep, web)
        W.render(ep, web, ep.build / "video_only.mp4", "--workers", a.workers or ep.cfg["render"].get("workers", 2))
        if sp.wait() != 0:
            sys.exit(f"[{self.name}] sound.py failed")
        print("[4/6] mux"); mux(ep)
        print("[5/6] thumb"); W.grab_thumb(ep, float(ep.metadata.get("thumbnail_time", 1.0)))
        print("[6/6] qa"); return qa(ep)

    def step(self, ep, name, a):
        raise SystemExit(f"{ep.style}: single steps are mux | qa (build runs the rest)")


STYLE = Canvas("motion")
build, preview, step, prepare = STYLE.build, STYLE.preview, STYLE.step, STYLE.prepare
