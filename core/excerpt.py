"""Cut a word range out of a narrated episode into a new folder (for quick style tests / teasers).

  python -m studio excerpt episodes/<src> episodes/<dst> --words 47-71 [--style whiteboard] [--format shorts]

Copies metadata/facts, trims narration.mp3 at a pause before the first word (and after the last word),
shifts words.json / subtitles.json / alignment-free (words only), writes script.txt with those words."""
import json, shutil, subprocess, sys
from pathlib import Path


def excerpt(src, dst, words_range, style=None, fmt=None):
    src, dst = Path(src), Path(dst)
    if dst.exists():
        sys.exit(f"{dst} already exists")
    W = json.loads((src / "words.json").read_text(encoding="utf-8"))
    S = json.loads((src / "subtitles.json").read_text(encoding="utf-8"))
    a, b = (int(x) for x in words_range.split("-"))
    b = min(b, len(W) - 1)
    t0 = 0.0 if a == 0 else max(0.0, (W[a - 1]["end"] + W[a]["start"]) / 2)
    t1 = W[b]["end"] + 0.15 if b == len(W) - 1 else (W[b]["end"] + W[b + 1]["start"]) / 2
    dst.mkdir(parents=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-to", f"{t1:.3f}", "-i", str(src / "narration.mp3"),
                    "-af", "afade=t=in:d=0.03", "-c:a", "libmp3lame", "-b:a", "160k", str(dst / "narration.mp3")], check=True)
    nw = [{"word": w["word"], "start": round(w["start"] - t0, 3), "end": round(w["end"] - t0, 3)} for w in W[a:b + 1]]
    # subtitles: rebuild chunks over the kept words (keep original chunk boundaries where they fall inside)
    toks, i, subs = [w["word"] for w in W], 0, []
    for s in S:
        n = len(s["text"].split()); lo, hi = i, i + n - 1; i += n
        keep = [k for k in range(lo, hi + 1) if a <= k <= b]
        if keep:
            subs.append({"text": " ".join(toks[k] for k in keep), "start": round(W[keep[0]]["start"] - t0, 3),
                         "end": round(min(s["end"], t1) - t0, 3)})
    (dst / "words.json").write_text(json.dumps(nw, ensure_ascii=False, indent=1), encoding="utf-8")
    (dst / "subtitles.json").write_text(json.dumps(subs, ensure_ascii=False, indent=1), encoding="utf-8")
    (dst / "script.txt").write_text(" ".join(w["word"] for w in nw) + "\n", encoding="utf-8")
    for f in ("metadata.json", "facts.md", "config.json"):
        if (src / f).exists():
            shutil.copy2(src / f, dst / f)
    ej = json.loads((src / "episode.json").read_text(encoding="utf-8")) if (src / "episode.json").exists() else {}
    ej = {k: v for k, v in ej.items() if k in ("keywords", "footer")}
    ej["style"] = style or json.loads((src / "episode.json").read_text(encoding="utf-8")).get("style", "motion")
    ej["format"] = fmt or "shorts"
    (dst / "episode.json").write_text(json.dumps(ej, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"excerpt {dst}: words {a}-{b}, {t1 - t0:.2f}s of narration ({t0:.2f}-{t1:.2f}s of {src.name})")
