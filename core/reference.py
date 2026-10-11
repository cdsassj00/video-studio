"""Reference-video analysis -> REFERENCE.md (core/rules/reference-analysis.md).

  python -m studio reference ref.mp4 [--out dir] [--around 1.2,3.4] [--span 8]

Measured (by tools, written as facts): dimensions, fps, duration, frame count; a 2 fps overview at width 960 + a
labelled contact sheet; per-frame motion (mean absolute difference of consecutive frames at 160 px) -> motion
segments (first / last changed frame = entrance / landing candidates), hard cuts, and the changed-pixel bounding
box of each segment (start and landing). --around: every source frame t±span at width 960 + a sheet, for exact
entrance / landing frames. REFERENCE.md leaves visual estimates (direction, easing, overshoot, scale/opacity) and the
creative proposal for the agent to fill in, each field labelled measured | visual estimate | creative proposal.
Frame numbers are source frames at the SOURCE fps (0-based) and are labelled that way."""
import json, subprocess, sys
from fractions import Fraction
from pathlib import Path
import numpy as np


def _run(cmd):
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode:
        sys.exit(r.stderr.decode(errors="replace")[-600:])
    return r.stdout


def probe(video):
    j = json.loads(_run(["ffprobe", "-v", "error", "-count_packets", "-show_entries",
                         "stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_packets,sample_rate,channels:format=duration",
                         "-of", "json", str(video)]))
    v = next(s for s in j["streams"] if s["codec_type"] == "video")
    a = next((s for s in j["streams"] if s["codec_type"] == "audio"), None)
    fps = float(Fraction(v.get("avg_frame_rate") if v.get("avg_frame_rate", "0/0") != "0/0" else v["r_frame_rate"]))
    return {"width": v["width"], "height": v["height"], "fps": round(fps, 3), "r_frame_rate": v["r_frame_rate"],
            "duration": round(float(j["format"]["duration"]), 3), "frames": int(v.get("nb_read_packets", 0)), "codec": v["codec_name"],
            "audio": f"{a['codec_name']} {a.get('sample_rate')} Hz {a.get('channels')} ch" if a else "none"}


def _font(sz):
    from PIL import ImageFont
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        if Path(f).exists():
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def sheet(files, labels, out, cols=6, tw=320):
    from PIL import Image, ImageDraw
    ims = [Image.open(f).convert("RGB") for f in files]
    th = round(ims[0].height * tw / ims[0].width)
    rows = (len(ims) + cols - 1) // cols
    S = Image.new("RGB", (cols * tw, rows * (th + 30)), (20, 20, 22)); d = ImageDraw.Draw(S); fnt = _font(17)
    for i, (im, lab) in enumerate(zip(ims, labels)):
        x, y = (i % cols) * tw, (i // cols) * (th + 30)
        S.paste(im.resize((tw, th)), (x, y + 30)); d.text((x + 6, y + 6), lab, fill=(255, 220, 120), font=fnt)
    S.save(out); return out


def motion(video, info, w=160):
    h = round(info["height"] * w / info["width"] / 2) * 2
    raw = _run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "gray", "-"])
    F = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32)
    d = np.zeros(len(F)); d[1:] = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2))
    med = float(np.median(d[1:])) if len(d) > 1 else 0.0
    cut_t = max(18.0, 6 * med)
    cuts = [int(i) for i in range(1, len(d)) if d[i] > cut_t]
    mv = (d > max(0.35, 2 * med)) & ~np.isin(np.arange(len(d)), cuts)
    segs, i = [], 1
    while i < len(d):
        if mv[i]:
            j = i
            while j + 1 < len(d) and (mv[j + 1] or (j + 2 < len(d) and mv[j + 2]) or (j + 3 < len(d) and mv[j + 3])):
                j += 1
            while not mv[j]:
                j -= 1
            if j - i + 1 >= 3:
                segs.append((i, j))
            i = j + 1
        else:
            i += 1
    sx, sy = info["width"] / w, info["height"] / h
    def bbox(a, b, thr=16):
        m = np.abs(F[b] - F[a]) > thr
        if not m.any():
            return None
        ys, xs = np.where(m)
        return [int(xs.min() * sx), int(ys.min() * sy), int((xs.max() + 1) * sx), int((ys.max() + 1) * sy)]
    out = []
    for s, e in segs:
        pk = int(s + np.argmax(d[s:e + 1]))
        out.append({"first_changed": s, "last_changed": e, "frames": e - s + 1, "seconds": round((e - s + 1) / info["fps"], 3),
                    "peak_motion_frame": pk, "bbox_first_change": bbox(s - 1, s), "bbox_start_to_landing": bbox(s - 1, e),
                    "bbox_landing_step": bbox(e - 1, e)})
    return {"diff": [round(float(x), 3) for x in d], "median": round(med, 3), "cuts": cuts, "segments": out}


def main(a):
    video = Path(a.video).resolve()
    if not video.exists():
        sys.exit(f"{video}: not found")
    out = Path(a.out) if a.out else video.parent / f"{video.stem}_reference"
    (out / "overview").mkdir(parents=True, exist_ok=True)
    info = probe(video); fps = info["fps"]
    for f in (out / "overview").glob("*.jpg"):
        f.unlink()
    _run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", "fps=2,scale=960:-2", "-q:v", "3", str(out / "overview" / "ov_%04d.jpg")])
    ov = sorted((out / "overview").glob("ov_*.jpg")); times = [i / 2 for i in range(len(ov))]
    sheet(ov, [f"{t:.1f}s  f{round(t * fps)}" for t in times], out / "overview_sheet.jpg")
    M = motion(video, info)
    (out / "motion.json").write_text(json.dumps({k: v for k, v in M.items()}, indent=1))
    around = []
    if a.around:
        for t in [float(x) for x in a.around.split(",")]:
            n0 = round(t * fps); lo, hi = max(0, n0 - a.span), n0 + a.span
            dd = out / f"around_{t:g}s"; dd.mkdir(exist_ok=True)
            for f in dd.glob("*.jpg"):
                f.unlink()
            _run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"select='between(n\\,{lo}\\,{hi})',scale=960:-2", "-vsync", "0",
                  "-q:v", "3", "-start_number", str(lo), str(dd / "f_%05d.jpg")])
            fs = sorted(dd.glob("f_*.jpg"))
            sheet(fs, [f"f{int(f.stem[2:])}  {int(f.stem[2:]) / fps:.3f}s" for f in fs], out / f"around_{t:g}s_sheet.jpg", cols=6)
            around.append((t, lo, hi, out / f"around_{t:g}s_sheet.jpg"))
    rel = lambda p: Path(p).relative_to(out).as_posix()
    L = [f"# REFERENCE — {video.name}", "",
         "Labels: **measured** = read by a tool from the file · **visual estimate** = judged from frames (name the frames) · "
         "**creative proposal** = ours, not in the reference. Frame numbers are 0-based source frames at "
         f"**{fps:g} fps (source)**; seconds = frame / {fps:g}.", "",
         "## Measured (python -m studio reference)",
         f"- File: `{video}`", f"- Size {info['width']}x{info['height']}, {fps:g} fps ({info['r_frame_rate']}), duration {info['duration']} s, "
         f"{info['frames']} frames, video {info['codec']}, audio {info['audio']}",
         f"- Overview: 2 fps at width 960 → `{rel(out / 'overview')}/` ({len(ov)} frames), sheet `{rel(out / 'overview_sheet.jpg')}`",
         f"- Motion: mean abs difference of consecutive frames (160 px gray), median {M['median']}; per-frame values in `motion.json`",
         f"- Hard cuts (difference spike): {', '.join(f'f{c} ({c / fps:.2f} s)' for c in M['cuts']) or 'none'}", "",
         "| # | first changed (entrance cand.) | last changed (landing cand.) | duration | peak motion | bbox start step [x0,y0,x1,y1] | bbox start→landing | bbox last step |",
         "|---|---|---|---|---|---|---|---|"]
    for i, s in enumerate(M["segments"], 1):
        L.append(f"| {i} | f{s['first_changed']} ({s['first_changed'] / fps:.2f} s) | f{s['last_changed']} ({s['last_changed'] / fps:.2f} s) | "
                 f"{s['frames']} f / {s['seconds']} s | f{s['peak_motion_frame']} | {s['bbox_first_change']} | {s['bbox_start_to_landing']} | {s['bbox_landing_step']} |")
    if not M["segments"]:
        L.append("| - | no motion segment found | | | | | | |")
    L += ["", "Holds = gaps between segments (no change); support motion (slow push, shimmer) can sit under the threshold — check the frames."]
    if around:
        L += ["", "Consecutive frames:"] + [f"- around {t:g} s: f{lo}-f{hi} → `{rel(p)}`" for t, lo, hi, p in around]
    L += ["", "## Shots (fill in: event timestamps + frame numbers)",
          "| Event | Frame (source fps) | Time | Label | Frames checked |", "|---|---|---|---|---|",
          "| entrance starts | | | measured / visual estimate | |", "| landing (settled) | | | | |",
          "| readable hold | f.. – f.. | | | |", "| cut / exit | | | | |", "",
          "## Movement (per element)",
          "| Element | Start bbox → landing bbox | Direction | Duration | Scale / opacity change | Overshoot | Label |",
          "|---|---|---|---|---|---|---|", "| | | | | | | |", "",
          "## Appearance order, readable hold, carried state",
          "- Order: (element → element, with frame numbers)", "- Readable hold: (counted from the first legible frame)",
          "- Carried state: (what stays on screen into the next shot, exact position / size)", "",
          "## Uncertain values — frames to check",
          "- (value) → check f.., f.. (render with --around <t> or step through)", "",
          "## Original shot plan (creative proposal — before any implementation)",
          "- One original plan that keeps the measured rhythm but not the content, logo, copy or exact look. Get it approved first.", ""]
    (out / "REFERENCE.md").write_text("\n".join(L), encoding="utf-8")
    print(f"{info['width']}x{info['height']} {fps:g} fps {info['duration']} s {info['frames']} frames; {len(M['segments'])} motion segments, {len(M['cuts'])} cuts")
    print("->", out / "REFERENCE.md")
    return 0
