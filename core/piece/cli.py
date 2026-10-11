"""`python -m studio piece ...` — motion pieces (no narration; logo stings, 3D product loops, explainer loops) on the
shared core. Method: core/rules/ (numeric prompt, render contract, critique loop, 1-frame SFX sync, banned moves).

  piece new <dir>                       pieces/<name>/ with prompt.md (numeric template), LOG.md, starter index.html
  piece sync [<index.html> ...]         inline core/web/timing.js, core/web/copyfit.js, core/piece/motion.js between their /*<name>*/ markers (default: pieces/* + examples/pieces/*)
  piece probe <dir> [--fmt sq]          planned-vs-actual audit + per-frame probe values (no pixels)
  piece preview <dir> [--fmt sq] [--scale 0.5] [--tag r1] [--workers 4] [--frames a-b] [--step 1]   draft render + contact sheet
        [--list 0,18,42,60,119]   named stills only (staged review, templates/brief/BRIEF.md)
        [--range 180-249]         partial clip around a scene boundary (+ audio slice when out/audio exists)
        (+ longest-copy check when the piece has layout.json)
  piece render <dir> [--fmt sq] [--blur 4] [--workers 4] [--tag final]                              final render (resumable)
  piece lab <stills|sheet|onion|speed|pair> ...   lab views (see core/piece/lab.py)
  piece sound <dir> [--fmt sq]          synthesized sound, hits exactly 1 frame after the visual event (needs probe)
  piece qa <dir> [--fmt sq] [--tag final]   mux + measure the delivered file (frames, -14 LUFS, TP, hit offsets, loop seams)
  piece gif <dir> [--fmt sq]            single-palette GIF < 15 MB
  piece log <dir> "weak spot" ...       append final QA receipts + weak spots to LOG.md
Formats: sq | vt | ls (aliases square | shorts | landscape). CPU raymarch is slow (~1 s per 1080 subframe): preview at --scale 0.25-0.5."""
import argparse, re, shutil, subprocess, sys
from pathlib import Path
from core.config import STUDIO_DIR, need_ffmpeg
from core.formats import piece_format

HERE = Path(__file__).resolve().parent
RENDER = STUDIO_DIR / "core" / "web" / "render.mjs"


def add_parser(sub):
    p = sub.add_parser("piece", help="motion pieces (no narration): new|sync|probe|preview|render|lab|sound|qa|gif|log")
    p.add_argument("action", choices=["new", "sync", "probe", "preview", "render", "lab", "sound", "qa", "gif", "log"])
    p.add_argument("rest", nargs=argparse.REMAINDER)
    return p


def _node(*args):
    from core.web import node
    sys.stdout.flush()
    r = subprocess.run([node(), str(RENDER), *[str(a) for a in args]], cwd=str(STUDIO_DIR))
    if r.returncode:
        sys.exit(r.returncode)


def _py(tool, *args):
    sys.stdout.flush()
    r = subprocess.run([sys.executable, str(HERE / tool), *[str(a) for a in args]])
    if r.returncode:
        sys.exit(r.returncode)


def _opt(rest, key, default=None):
    return rest[rest.index(key) + 1] if key in rest else default


def _fmt_args(rest):
    """normalize --fmt aliases (square/shorts/landscape -> sq/vt/ls) in place"""
    out = list(rest)
    if "--fmt" in out:
        i = out.index("--fmt"); out[i + 1] = piece_format(out[i + 1])
    return out


def sync(targets):
    """Inline core/web/timing.js and core/piece/motion.js between their markers (pieces stay one self-contained file).
    Only markers present in the page are filled, so old pieces without a timing.js marker are left as they were."""
    libs = {"timing.js": STUDIO_DIR / "core" / "web" / "timing.js", "copyfit.js": STUDIO_DIR / "core" / "web" / "copyfit.js",
            "motion.js": HERE / "motion.js"}
    files = [Path(t) for t in targets] or sorted(list(STUDIO_DIR.glob("pieces/*/index.html")) + list(STUDIO_DIR.glob("examples/pieces/*/index.html")))
    for p in files:
        s0 = s = p.read_text(encoding="utf-8")
        for name, src in libs.items():
            body = src.read_text(encoding="utf-8"); q = re.escape(name)
            s = re.sub(r"/\*<" + q + r">\*/.*?/\*</" + q + r">\*/", lambda m: f"/*<{name}>*/\n" + body + f"\n/*</{name}>*/", s, flags=re.S)
        if s != s0:
            p.write_text(s, encoding="utf-8"); print("synced", p)


def new(d):
    d = Path(d)
    if d.exists():
        sys.exit(f"{d} already exists")
    d.mkdir(parents=True)
    shutil.copy2(STUDIO_DIR / "core" / "rules" / "prompt-template.md", d / "prompt.md")
    shutil.copy2(STUDIO_DIR / "templates" / "piece" / "index.html", d / "index.html")
    (d / "LOG.md").write_text(f"# {d.name} — lab log\n\nEvery prompt and follow-up verbatim, every number changed, every QA result.\n\n## Prompt v1\n(see prompt.md)\n", encoding="utf-8")
    sync([d / "index.html"])
    print(f"-> {d}: fill EVERY number in prompt.md first (core/rules/numeric-prompt.md), then build index.html to core/rules/render-contract.md")


def main(a):
    rest = _fmt_args(a.rest)
    act = a.action
    if act == "new":
        return new(rest[0])
    if act == "sync":
        return sync(rest)
    need_ffmpeg()
    if act == "probe":
        return _node("--probe", *rest)
    if act in ("preview", "render"):
        d = rest[0]; extra = rest[1:]
        if "--fmt" not in extra:
            extra += ["--fmt", "sq"]
        if act == "preview":
            if "--scale" not in extra:
                extra += ["--scale", "0.5"]
            if "--tag" not in extra:
                extra += ["--tag", "preview"]
        elif "--tag" not in extra:
            extra += ["--tag", "final"]
        if "--range" in extra:                                   # boundary clip: own folder, never resume stale frames
            extra[extra.index("--tag") + 1] = f"range_{_opt(extra, '--range')}"
            shutil.rmtree(Path(d) / "out" / f"{_opt(extra, '--fmt')}_{_opt(extra, '--tag')}", ignore_errors=True)
        _node("--piece", d, *extra)
        outdir = Path(d) / "out" / f"{_opt(extra, '--fmt')}_{_opt(extra, '--tag')}"
        if act == "preview" and (outdir / "frames").is_dir() and "--range" not in extra:
            _py("lab.py", "sheet", outdir, "--every", _opt(extra, "--every", "1" if "--list" in extra else "12"))
        if act == "preview" and (Path(d) / "layout.json").exists():   # longest-copy check, opt-in (core/rules/copy-fit.md)
            from core.web import copyfit
            copyfit(d, fmt=_opt(extra, "--fmt"))
        return
    if act == "lab":
        return _py("lab.py", *rest)
    if act == "sound":
        return _py("sound.py", *rest)
    if act == "qa":
        d = rest[0]; fmt = _opt(rest, "--fmt", "sq"); tag = _opt(rest, "--tag", "final")
        _py("qa.py", "mux", d, fmt, "--tag", tag)
        return _py("qa.py", "check", d, fmt, "--tag", tag)
    if act == "gif":
        return _py("qa.py", "gif", *rest)
    if act == "log":
        return _py("log_qa.py", *rest)
