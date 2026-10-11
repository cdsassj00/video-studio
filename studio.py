"""video-studio CLI (layer 1 core) — one entry for every format (shorts 9:16 / landscape 16:9 / square 1:1 for pieces)
and style (story / motion / chart / whiteboard / scrapbook / footage / capture / piece3d). Same commands as shorts-studio.

  python -m studio formats                        list formats (ask the user first: shorts or landscape)
  python -m studio styles                         list styles (then ask which style)
  python -m studio new episodes/<slug> --format shorts|landscape --style <style> [--chart speedrun] [--from <narrated folder>] [--preset ainews]
  python -m studio doctor [--style X]             check tools, fonts, keys, Chromium
  python -m studio tts episodes/<slug>            ElevenLabs narration (shorts: one take; landscape: per chapter) + timings
  python -m studio excerpt <src> <dst> --words a-b  cut part of a narration into a new episode (quick style tests)
  python -m studio chapters episodes/<slug>       landscape: script '# 제목' lines -> chapters.json + YouTube chapter list
  python -m studio shots episodes/<slug> [--init] story/footage: time the shot list, write gen/PROMPTS.md
  python -m studio footage episodes/<slug> [--shots 3,5] [--refresh] [--dry]   footage: fetch stock clips (Pexels/Pixabay)
  python -m studio preview episodes/<slug> [--at 1,10,20 | --at 24]   stills / contact sheet before the long render
  python -m studio build episodes/<slug>          full render -> out/<slug>.mp4 + thumb + QA
  python -m studio qa episodes/<slug>             re-run QA (format, duration, frame count, loudness)
  python -m studio upload episodes/<slug>         YouTube upload, PRIVATE by default, channel id checked
  python -m studio crosspost episodes/<slug>      optional: write a cross-post payload (dry run unless --run)
  python -m studio tokens <screenshot> -o design-tokens.json      design tokens from one reference screenshot
  python -m studio critique <episode|piece> [--at ..] | --score N --defect ..   checkpoint critique loop (max 2 passes)
  python -m studio scenecheck <episode|scenes.js> [--strict] [-v]   anti-slideshow scan (also runs in preview / qa)
  python -m studio reference <video> [--around 1.2,3.4]   reference analysis -> REFERENCE.md (core/rules/reference-analysis.md)
  python -m studio brief <piece|episode>      copy the staged-review BRIEF.md + layout.json template
  python -m studio copyfit <piece|episode>    longest-copy check from layout.json (also runs in preview)
  python -m studio cues <episode|piece>        sound cue table: event frame, align, onset ms, audible frame
  python -m studio clip <new|license|isvp|transcribe|find|cut|voice|build|qa|meta|upload> <dir> ...   clip shorts from licensed footage (core/clip/cli.py)
  python -m studio piece <new|sync|probe|preview|render|lab|sound|qa|gif|log> pieces/<name> ...   motion pieces (core/piece/cli.py)
Run from the repo root (or `python path/to/video-studio/studio.py ...`)."""
import argparse, json, os, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from core.config import Episode, load_config, need_ffmpeg, resolve_fonts, download_fonts, expand, STUDIO_DIR  # noqa: E402
from styles import STYLES, module  # noqa: E402
from core.formats import FORMATS, DEFAULT_FORMAT  # noqa: E402

CANVAS_STYLES = ("motion", "whiteboard", "scrapbook", "capture")   # scenes.js styles: anti-slideshow scan in preview / qa
NARR_FILES = ("narration.mp3", "alignment.json", "words.json", "subtitles.json", "subtitles.srt", "script.txt", "facts.md", "metadata.json")


def main(argv=None):
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding="utf-8")
        except Exception:
            pass
    ap = argparse.ArgumentParser(prog="studio", description="video-studio: narrated Korean videos (format shorts|landscape x style) and motion pieces (piece ...)")
    ap.add_argument("--config", help="extra config.json")
    sub = ap.add_subparsers(dest="cmd", required=True)

    def ep_cmd(name, help_):
        p = sub.add_parser(name, help=help_); p.add_argument("episode"); return p
    sub.add_parser("formats", help="list the formats (ask the user: shorts or landscape)")
    p = sub.add_parser("styles", help="list the styles (for asking the user)"); p.add_argument("--format", choices=list(FORMATS))
    p = sub.add_parser("new", help="create an episode folder"); p.add_argument("episode")
    p.add_argument("--style", required=True, choices=list(STYLES))
    p.add_argument("--format", default=DEFAULT_FORMAT, choices=list(FORMATS), help="shorts (9:16, <60 s) or landscape (16:9, 3-10 min)")
    p.add_argument("--chart", default="speedrun", help="chart style: start from styles/chart/charts/<name>.html")
    p.add_argument("--narration", action="store_true", help="chart style: narration + subtitles mode")
    p.add_argument("--from", dest="src", help="copy narration/words/subtitles/script/metadata from an existing episode")
    p.add_argument("--preset", help="style preset from templates/<style>/presets/<name> (e.g. motion: ainews); 'list' shows them")
    p = sub.add_parser("doctor", help="check the environment"); p.add_argument("--style", choices=list(STYLES))
    p.add_argument("--no-browser", action="store_true", help="skip the Chromium launch test")
    p = ep_cmd("tts", "ElevenLabs narration (one take) + words/subtitles")
    p.add_argument("--speed", type=float); p.add_argument("--voice"); p.add_argument("--words-only", action="store_true")
    p.add_argument("--trim", type=float, help="shorten pauses between sentences to this many seconds (default: config tts_trim_pauses for the format; 0 = off)")
    p.add_argument("--no-trim", action="store_true", help="keep ElevenLabs' natural pauses")
    p.add_argument("--trim-only", action="store_true", help="re-run pause trimming from narration.orig.mp3/alignment.orig.json (no API call)")
    p = sub.add_parser("excerpt", help="cut a word range of a narrated episode into a new episode (style tests)")
    p.add_argument("src"); p.add_argument("dst"); p.add_argument("--words", required=True, help="word index range a-b (words.json)")
    p.add_argument("--style", choices=list(STYLES)); p.add_argument("--format", choices=list(FORMATS))
    ep_cmd("chapters", "landscape: chapters.json from script '#' headings + chapter list in metadata description")
    p = ep_cmd("shots", "story: time shots.json to the narration, write gen/PROMPTS.md"); p.add_argument("--init", action="store_true")
    p = ep_cmd("footage", "footage: search/download stock clips per shot (cached), credits, out/stock_sheet.png")
    p.add_argument("--shots", help="comma list of shot ids to re-pick (after adding a bad pick to `skip`)")
    p.add_argument("--refresh", action="store_true", help="ignore cached searches and re-pick every shot")
    p.add_argument("--dry", action="store_true", help="only print what would be picked")
    p = ep_cmd("preview", "stills / contact sheet without the full render")
    p.add_argument("--at", help="comma list of seconds, or a number N for N evenly spaced frames")
    p.add_argument("--sheet", action="store_true", help="chart: force a contact sheet for a comma list")
    p.add_argument("--strict", action="store_true", help="canvas styles: stop before rendering when the anti-slideshow scan flags a scene")
    p.add_argument("--range", help="partial clip a-b (global frames, inclusive) around a scene boundary -> out/frames/range_a-b.mp4 (canvas styles; pieces: piece preview --range)")
    p = ep_cmd("build", "render + sound + mux + thumb + QA")
    p.add_argument("--allow-missing", action="store_true", help="story: gray placeholder for missing images")
    p.add_argument("--workers", type=int, help="motion/chart: parallel browser pages (default config render.workers=2)")
    p.add_argument("--no-music", action="store_true", help="no background music for this build (config music / episode.json music)")
    p = ep_cmd("music", "background music: ElevenLabs instrumental (cached music.mp3) or synthesized fallback")
    p.add_argument("--force", action="store_true", help="generate a new track even if music.mp3 matches")
    p.add_argument("--synth", action="store_true", help="skip the API, write the synthesized bed")
    p.add_argument("--prompt", help="one-off prompt (save it as episode.json music.prompt to keep it)")
    p = ep_cmd("step", "run one step: story audio|render|thumb, footage fetch|audio|render|thumb, any style mux|qa"); p.add_argument("name")
    p.add_argument("--allow-missing", action="store_true"); p.add_argument("--no-music", action="store_true")
    p.add_argument("--shots"); p.add_argument("--refresh", action="store_true"); p.add_argument("--dry", action="store_true")
    p = ep_cmd("qa", "check format, duration, frame count, loudness; grab frames")
    p.add_argument("--strict", action="store_true", help="canvas styles: fail on anti-slideshow flags (core/rules/no-slideshow.md)")
    p = sub.add_parser("scenecheck", help="anti-slideshow scan of scenes.js: technique + on-screen event per scene (core/rules/no-slideshow.md)")
    p.add_argument("target", nargs="+", help="episode folders or scenes.js files"); p.add_argument("--strict", action="store_true")
    p.add_argument("-v", "--verbose", action="store_true")
    p = ep_cmd("upload", "upload to YouTube (private by default)")
    p.add_argument("--privacy", choices=["private", "unlisted", "public"]); p.add_argument("--video"); p.add_argument("--thumb")
    ep_cmd("login", "Google OAuth login only (saves token)")
    p = ep_cmd("crosspost", "optional: write cross-post payload (dry run)"); p.add_argument("--run", action="store_true")
    sub.add_parser("fonts", help="download Black Han Sans + Noto Sans KR into core/web/fonts")
    p = sub.add_parser("tokens", help="design tokens (palette + roles) from one reference screenshot -> design-tokens.json")
    p.add_argument("image"); p.add_argument("-o", "--out"); p.add_argument("--k", type=int, default=8)
    p = sub.add_parser("critique", help="checkpoint critique: stills -> score 1-10 -> <8 fix top 2, max 2 passes (core/critique.py)")
    p.add_argument("target", help="episodes/<slug> or pieces/<name>"); p.add_argument("--at", help="comma list of seconds (default: 6 evenly spaced)")
    p.add_argument("--fmt", default="sq", help="pieces: sq|vt|ls"); p.add_argument("--score", type=float, help="record the score (1-10) for the latest pass")
    p.add_argument("--defect", action="append", default=[], help="a defect, most important first (repeat)"); p.add_argument("--note", default="")
    p.add_argument("--correction", action="append", default=[], help="'[info|timing|detail] f212 | observed | the one change | what stays fixed' (max 5)")
    p = sub.add_parser("copyfit", help="longest-copy check: layout.json strings vs box width / max lines (core/rules/copy-fit.md)")
    p.add_argument("target", help="episodes/<slug> (after preview) or pieces/<name>"); p.add_argument("--fmt", default="sq")
    p = sub.add_parser("reference", help="reference-video analysis: metadata, 2 fps overview sheet, --around frames, REFERENCE.md")
    p.add_argument("video"); p.add_argument("--out", help="output folder (default: <video name>_reference next to it)")
    p.add_argument("--around", help="comma list of seconds: consecutive source frames around each (entrance, landing)")
    p.add_argument("--span", type=int, default=8, help="frames before/after each --around time (default 8)")
    p = sub.add_parser("brief", help="copy templates/brief (BRIEF.md + layout.json) into a piece or episode folder")
    p.add_argument("target")
    p = sub.add_parser("cues", help="sound cue table beside the visual events (onset ms, audible frame)")
    p.add_argument("target", help="episodes/<slug> or pieces/<name>"); p.add_argument("--fmt", default="sq")
    from core.piece import cli as piece_cli
    piece_cli.add_parser(sub)
    from core.clip import cli as clip_cli
    clip_cli.add_parser(sub)
    a = ap.parse_args(argv)

    if a.cmd == "piece":
        return piece_cli.main(a)
    if a.cmd == "scenecheck":
        from core import scenecheck
        return scenecheck.main(a.target + (["--strict"] if a.strict else []) + (["-v"] if a.verbose else []))
    if a.cmd == "clip":
        return clip_cli.main(a)
    if a.cmd == "tokens":
        from core.tokens import main as tokens_main
        return tokens_main(a.image, a.out, a.k)
    if a.cmd == "copyfit":
        from core import web as W
        d = Path(a.target)
        web = d / "build" / "web" if (d / "episode.json").exists() else None
        if web is not None and not (web / "index.html").exists():
            sys.exit(f"{web}/index.html missing: run `python -m studio preview {d}` first")
        if not W.copyfit(d, web, a.fmt):
            sys.exit(1)
        return 0
    if a.cmd == "reference":
        from core.reference import main as reference_main
        return reference_main(a)
    if a.cmd == "brief":
        d = Path(a.target); d.mkdir(parents=True, exist_ok=True)
        for f in ("BRIEF.md", "layout.json"):
            src = Path(__file__).resolve().parent / "templates" / "brief" / f
            if (d / f).exists():
                print("keep", d / f)
            else:
                shutil.copy2(src, d / f); print("wrote", d / f)
        return 0
    if a.cmd == "cues":
        from core.cues import main as cues_main
        return cues_main(a)
    if a.cmd == "critique":
        from core.critique import main as critique_main
        return critique_main(a)

    if a.cmd == "formats":
        return list_formats()
    if a.cmd == "styles":
        return list_styles(a.format)
    if a.cmd == "fonts":
        return download_fonts()
    if a.cmd == "doctor":
        return doctor(a)
    if a.cmd == "new":
        return new(a)
    if a.cmd == "excerpt":
        from core.excerpt import excerpt
        return excerpt(a.src, a.dst, a.words, a.style, a.format)
    if a.cmd in ("preview", "build") and not (Path(a.episode) / "episode.json").exists() and (Path(a.episode) / "index.html").exists():
        sys.exit(f"{a.episode} is a motion piece: use `python -m studio piece {a.cmd if a.cmd == 'preview' else 'render'} {a.episode} ...`"
                 + (f" (e.g. --range {a.range})" if getattr(a, "range", None) else ""))
    ep = Episode(a.episode, load_config(a.episode, a.config))
    if a.cmd not in ("login", "upload", "crosspost", "shots", "chapters") and not ep.style:
        sys.exit(f"{ep.dir}/episode.json 에 \"style\" 이 없습니다 ({'|'.join(STYLES)})")
    if a.cmd == "chapters":
        from core.chapters import compute, describe
        ch = compute(ep)
        if ch:
            describe(ep)
        return
    if getattr(a, "no_music", False):
        ep.cfg = dict(ep.cfg); ep.cfg["_no_music"] = True
    if a.cmd in ("tts", "build", "preview", "qa", "step", "upload", "footage", "music"):
        need_ffmpeg()
    if a.cmd == "tts":
        from core import tts
        trim = 0.0 if a.no_trim else a.trim
        if a.trim_only:
            return tts.trim_pauses(ep, trim)
        return tts.words(ep) if a.words_only else tts.tts(ep, a.speed, a.voice, trim)
    if a.cmd == "music":
        from core import music
        if not music.enabled(ep):
            print("[music] note: music is off for this episode (config/episode.json); generating anyway")
        print("[music] prompt:", a.prompt or music.prompt(ep))
        return music.ensure(ep, force=a.force, synth=a.synth, prompt_override=a.prompt)
    if a.cmd == "shots":
        from styles.story import shots
        return shots.init(ep) if a.init else shots.time_shots(ep)
    if a.cmd == "footage":
        if ep.style != "footage":
            sys.exit(f"footage command is for style footage (episode style: {ep.style})")
        return module("footage").fetch(ep, a)
    if a.cmd in ("preview", "qa") and ep.style in CANVAS_STYLES:
        from core.scenecheck import check
        if not check(ep.dir, getattr(a, "strict", False)):
            sys.exit("anti-slideshow check failed (--strict): give each flagged scene a technique + an on-screen event")
    if a.cmd == "preview":
        return module(ep.style).preview(ep, a)
    if a.cmd == "build":
        ok = module(ep.style).build(ep, a)
        print("BUILD", "OK" if ok else "FINISHED WITH WARNINGS (see QA above)", "->", ep.video_path)
        sys.exit(0 if ok else 1)
    if a.cmd == "step":
        if a.name == "mux":
            from core.mux import mux; return mux(ep)
        if a.name == "qa":
            from core.qa import qa; sys.exit(0 if qa(ep) else 1)
        return module(ep.style).step(ep, a.name, a)
    if a.cmd == "qa":
        from core.qa import qa; sys.exit(0 if qa(ep) else 1)
    if a.cmd == "upload":
        from core.upload import upload; return upload(ep, a.privacy, a.video, a.thumb)
    if a.cmd == "login":
        from core.upload import login; return login(ep)
    if a.cmd == "crosspost":
        from core.crosspost import crosspost; return crosspost(ep, a.run)


def list_formats():
    for k, f in FORMATS.items():
        print(f"[{k}] {f['name']}\n    {f['one_line']}\n    어울리는 주제: {f['fits']}\n")


def list_styles(fmt=None):
    for k, s in STYLES.items():
        note = s.get("formats_note", {}).get(fmt, "") if fmt else ""
        print(f"[{k}] {s['name']}\n    {s['one_line']}\n    어울리는 주제: {s['fits']}\n    필요: {s['needs']}"
              + (f"\n    {fmt}: {note}" if note else "") + "\n")
    from styles import PIECE_LOOKS
    print("모션 피스용 룩 (내레이션 없음, python -m studio piece new pieces/<name>):")
    for k, s in PIECE_LOOKS.items():
        print(f"  [{k}] {s['name']}  예: {s['example']}")
    print("한 영상 안에서 섞기 (캔버스 스타일끼리): episode.json \"mix\": [\"capture\", \"whiteboard\"]")


def list_presets():
    for d in sorted((STUDIO_DIR / "templates").glob("*/presets/*/preset.json")):
        pj = json.loads(d.read_text(encoding="utf-8"))
        print(f"[{pj.get('name', d.parent.name)}] style {d.parent.parent.parent.name}: {pj.get('one_line', '')}")


def new(a):
    if a.preset == "list":
        return list_presets()
    dst = Path(a.episode)
    if dst.exists():
        sys.exit(f"{dst} already exists")
    T = STUDIO_DIR / "templates"
    preset = None
    if a.preset:
        pd = T / a.style / "presets" / a.preset
        if not (pd / "preset.json").exists():
            have = [p.name for p in (T / a.style / "presets").glob("*")] if (T / a.style / "presets").is_dir() else []
            sys.exit(f"no preset '{a.preset}' for style {a.style}; available: {', '.join(have) or '(none)'}")
        preset = json.loads((pd / "preset.json").read_text(encoding="utf-8"))
    shutil.copytree(T / "common", dst)
    if a.format != "shorts" and (T / a.format).is_dir():
        shutil.copytree(T / a.format, dst, dirs_exist_ok=True)       # format template: script with chapters, metadata
    shutil.copytree(T / a.style, dst, dirs_exist_ok=True, ignore=shutil.ignore_patterns("presets"))
    if preset:                                                        # preset files override the style template
        shutil.copytree(pd, dst, dirs_exist_ok=True, ignore=shutil.ignore_patterns("preset.json"))
    econf = {"style": a.style, "format": a.format}
    if a.style in ("motion", "whiteboard", "scrapbook", "capture"):
        econf["keywords"] = []
    if a.style == "chart":
        src = STUDIO_DIR / "styles" / "chart" / "charts" / f"{a.chart}.html"
        if a.format == "landscape" and not a.chart.endswith("_wide"):
            wide = src.with_name(f"{a.chart}_wide.html")
            if wide.exists():
                src = wide
            else:
                print(f"! {a.chart}.html is a 9:16 design; landscape charts available: "
                      + ", ".join(p.stem for p in src.parent.glob("*_wide.html")) + " (or redesign chart.html for 1920x1080)")
        if not src.exists():
            sys.exit(f"no chart template {src.name}; available: " + ", ".join(p.stem for p in src.parent.glob("*.html")))
        shutil.copy2(src, dst / "chart.html")
        econf.update({"chart": "chart.html", "narration": bool(a.narration), "bpm": 118, "key": 0, "punchline": ""})
        if a.narration:
            econf.update({"stretch": False, "subtitle_y": 968 if a.format == "landscape" else 1480})
    if a.src:
        s = Path(a.src)
        for f in NARR_FILES + ("chapters.json",):
            if (s / f).exists():
                shutil.copy2(s / f, dst / f)
        if a.format == "landscape" and not (dst / "chapters.json").exists():
            print("! landscape: add '# 장 제목' lines to script.txt, then run: python -m studio chapters", dst)
        if a.style == "chart":
            econf["narration"] = True
    if preset:
        econf.update(preset.get("episode", {}))
    (dst / "episode.json").write_text(json.dumps(econf, ensure_ascii=False, indent=1), encoding="utf-8")
    nxt = {"story": "facts.md, script.txt, metadata.json -> tts -> shots --init -> shots.json -> shots -> gen/ 이미지 -> build",
           "motion": "facts.md, script.txt, metadata.json -> tts -> scenes.js, sound.json -> preview -> build",
           "whiteboard": "facts.md, script.txt, metadata.json -> tts -> scenes.js (WB.* 손그림), sound.json -> preview -> build",
           "scrapbook": "facts.md, script.txt, metadata.json -> tts -> scenes.js (SB.* 컷아웃·타자), sound.json -> preview -> build",
           "capture": "facts.md(출처 원문 문장 그대로), script.txt, metadata.json -> tts -> scenes.js (CAP 카드: 원문 그대로 + kr 번역), sound.json -> preview -> build",
           "chart": "data.csv (날짜·값·출처) 를 사용자에게 먼저 확인 -> chart.html 수정 -> preview --at 1,6,13 -> build",
           "footage": "facts.md, script.txt, metadata.json -> tts -> shots --init -> shots.json (query/alt_queries/fallback_image) -> shots -> footage (out/stock_sheet.png 확인) -> build"}[a.style]
    if a.format == "landscape":
        nxt = nxt.replace("script.txt", "script.txt('# 장 제목' 줄로 챕터)")
    if preset and preset.get("next"):
        nxt = preset["next"]
    print(f"created {dst} (format={a.format}, style={a.style}{', preset=' + a.preset if preset else ''})\nnext: {nxt}")


def doctor(a):
    import importlib, subprocess, shutil as sh
    ok = True
    def line(name, good, info=""):
        nonlocal ok
        ok &= bool(good)
        print(f"  [{'OK' if good else '!!'}] {name} {info}")
    print("video-studio doctor —", STUDIO_DIR)
    line("python 3.10+", sys.version_info >= (3, 10), sys.version.split()[0])
    for b in ("ffmpeg", "ffprobe"):
        line(b, sh.which(b), sh.which(b) or "MISSING (winget install Gyan.FFmpeg / brew install ffmpeg / apt install ffmpeg)")
    for m in ("numpy", "scipy", "PIL", "requests", "googleapiclient", "google_auth_oauthlib"):
        try:
            importlib.import_module(m); line(f"pkg {m}", True)
        except Exception:
            line(f"pkg {m}", False, "-> pip install -r requirements.txt")
    cfg = load_config(None, a.config)
    try:
        line("fonts", True, json.dumps(resolve_fonts(cfg), ensure_ascii=False))
    except SystemExit as e:
        line("fonts", False, str(e))
    for f in ("pretendard.woff2", "BlackHanSans-Regular.ttf"):
        line(f"web font {f}", (STUDIO_DIR / "core/web/fonts" / f).exists())
    canvas = a.style not in ("story", "footage")
    if canvas:
        n = sh.which("node")
        v = subprocess.run([n, "-v"], capture_output=True, text=True).stdout.strip() if n else ""
        line("node 18+", n and int(v.lstrip("v").split(".")[0]) >= 18, v or "MISSING (https://nodejs.org)")
        line("node_modules/playwright", (STUDIO_DIR / "node_modules" / "playwright").exists(), "(npm install in video-studio)")
        if n and not a.no_browser and (STUDIO_DIR / "node_modules" / "playwright").exists():
            env = dict(os.environ)
            cp = cfg.get("render", {}).get("chromium_path")
            if cp:
                env["CHROMIUM_PATH"] = os.path.expanduser(cp)
            js = ("import('playwright').then(async ({chromium}) => { const b = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});"
                  " console.log(b.version()); await b.close(); }).catch(e => { console.error(e.message.split('\\n')[0]); process.exit(1); })")
            r = subprocess.run([n, "-e", js], capture_output=True, text=True, cwd=str(STUDIO_DIR), env=env, timeout=120)
            line("chromium launch", r.returncode == 0, (r.stdout or r.stderr).strip()[:200] + ("" if r.returncode == 0 else " -> npx playwright install chromium (or set CHROMIUM_PATH)"))
    if a.style in (None, "footage"):
        for k in ("PEXELS_API_KEY", "PIXABAY_API_KEY"):
            print(f"  [{'OK' if os.environ.get(k) else 'i '}] {k} {'set' if os.environ.get(k) else 'not set (footage style only)'}")
    try:                                           # clip shorts only: optional, never fails the doctor
        importlib.import_module("faster_whisper"); print("  [OK] pkg faster_whisper (clip shorts transcription)")
    except Exception:
        print("  [i ] pkg faster_whisper not installed (clip shorts only: pip install faster-whisper)")
    line("ELEVENLABS_API_KEY", os.environ.get("ELEVENLABS_API_KEY"), "set" if os.environ.get("ELEVENLABS_API_KEY") else "not set (needed for tts)")
    print("  voice:", cfg.get("voice_id"), "model:", cfg.get("tts_model"), "speed:", cfg.get("tts_speed"))
    yc = cfg["youtube"]
    print("  youtube client_secret:", expand(yc["client_secret"]), "exists" if expand(yc["client_secret"]).exists() else "missing (upload only)")
    print("  youtube token:", expand(yc["token"]), "exists" if expand(yc["token"]).exists() else "missing (run login)")
    print("  youtube channel_id:", yc.get("channel_id") or "(not set: upload will not verify the channel)")
    print("  footer:", repr(cfg.get("channel_footer")), " crosspost hook:", "on" if cfg.get("crosspost", {}).get("enabled") else "off")
    print("READY" if ok else "SOME CHECKS FAILED (see !! above)")
    return ok


if __name__ == "__main__":
    main()
