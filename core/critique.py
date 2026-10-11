"""Checkpoint critique loop (multimodal): fixed-time stills -> score 1-10 -> below 8: fix the top two defects and
re-render -> at most two passes. Every pass is logged in <target>/critique/LOG.md (+ state.json).

  python -m studio critique episodes/<slug> [--at 2,8,16,24,32,40]     render pass N checkpoints + print the review prompt
  python -m studio critique pieces/<name> [--fmt sq] [--at 0.5,2,4]     (pieces: half-size frames at those times)
  python -m studio critique <target> --score 7 --defect "most important" --defect "second" [--note ".."]
        -> ACCEPT (score >= 8) | FIX (fix only the top two, re-render, run critique again) | STOP (2 passes used, or a
           defect repeated = circuit breaker: the fix did not hold -> core/rules/critique-prompts.md #4, tell the user)
  python -m studio critique <target> --score 6 --correction "[info] f212 | headline wraps to 3 lines | font 76 -> 68 px | card rect, timing"
        4-field corrections (location | observed defect | the ONE change | what stays fixed), at most 5 per pass,
        location = global frame f212 (or f210-215) or scene-local s3+f12; sorted fix-first: [info] missing info /
        unreadable text, then [timing], then [detail] (core/rules/critique-prompts.md #8).
The agent looks at critique/pass<N>/sheet.png itself and scores it; this tool keeps the numbers honest and the loop bounded.
Rules: core/rules/critique-prompts.md #7, core/rules/harness.md."""
import datetime, json, re, shutil, subprocess, sys
from pathlib import Path

THRESHOLD, MAX_PASSES, MAX_CORRECTIONS = 8, 2, 5
ORDER = {"info": 0, "timing": 1, "detail": 2}
LOC = re.compile(r"^(f\d+(-\d+)?|s\d+\+f\d+(-\d+)?)$")


def parse_corrections(items):
    """'[kind] location | observed | change | keep' -> dicts sorted fix-first (info, timing, detail, untagged)"""
    if len(items) > MAX_CORRECTIONS:
        sys.exit(f"{len(items)} corrections: the cap is {MAX_CORRECTIONS} per pass — keep the {MAX_CORRECTIONS} that matter most")
    out = []
    for i, c in enumerate(items):
        parts = [x.strip() for x in c.split("|")]
        if len(parts) != 4 or not all(parts):
            sys.exit(f"correction {i + 1} needs 4 fields 'location | observed defect | the one change | what stays fixed': {c!r}")
        m = re.match(r"^\[(info|timing|detail)\]\s*(.*)$", parts[0]); kind = m.group(1) if m else None
        loc = m.group(2) if m else parts[0]
        if not LOC.match(loc):
            sys.exit(f"correction {i + 1}: location {loc!r} must be a labelled frame: global f212 / f210-215, or scene-local s3+f12")
        out.append({"kind": kind, "location": loc, "observed": parts[1], "change": parts[2], "keep": parts[3], "i": i})
    out.sort(key=lambda x: (ORDER.get(x["kind"], 3), x["i"]))
    for x in out:
        x.pop("i")
    return out


def fmt_corr(x):
    return f"{('[' + x['kind'] + '] ') if x['kind'] else ''}{x['location']} | {x['observed']} | change: {x['change']} | keep: {x['keep']}"
PROMPT = """Review {sheet} (checkpoints at {at} s). You are a senior motion designer looking at frames, not code.
Score 1-10 (8 = would post as is). List defects, most important first, each with the checkpoint time and the
number that causes it (font size, ease, duration, position). Check core/rules/banned-moves.md.
Then record: python -m studio critique {target} --score <n> --correction "[info|timing|detail] f<global frame> | observed |
the one change | what stays fixed" (max 5; fix order info -> timing -> detail) — or short --defect "<1st>" --defect "<2nd>"."""


def _state(d):
    p = d / "critique" / "state.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {"threshold": THRESHOLD, "max_passes": MAX_PASSES, "passes": []}


def _save(d, st):
    (d / "critique").mkdir(exist_ok=True)
    (d / "critique" / "state.json").write_text(json.dumps(st, ensure_ascii=False, indent=1), encoding="utf-8")


def _log(d, text):
    with open(d / "critique" / "LOG.md", "a", encoding="utf-8") as f:
        f.write(text + "\n")


def _times(arg, dur, n=6):
    if arg:
        return [float(x) for x in str(arg).split(",")]
    return [round((i + 0.5) * dur / n, 2) for i in range(n)]


def _render_episode(d, at, n, cfg_arg=None):
    from core.config import Episode, load_config
    from styles import module
    ep = Episode(str(d), load_config(str(d), cfg_arg))
    W = json.loads((d / "words.json").read_text(encoding="utf-8"))
    times = _times(at, W[-1]["end"] + 0.6)
    class A: pass
    a = A(); a.at = ",".join(f"{t:g}" for t in times); a.sheet = True
    module(ep.style).preview(ep, a)
    out = d / "critique" / f"pass{n}"; out.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ep.out / "frames" / "sheet.png", out / "sheet.png")
    return times, out / "sheet.png"


def _render_piece(d, at, n, fmt):
    from core.config import STUDIO_DIR
    from core.web import node
    from core.formats import piece_format
    fmt = piece_format(fmt)
    pj = d / "out" / f"probe_{fmt}.json"
    if not pj.exists():
        subprocess.run([node(), str(STUDIO_DIR / "core/web/render.mjs"), "--probe", str(d), "--fmt", fmt], check=True)
    meta = json.loads(pj.read_text())["meta"]
    times = _times(at, meta["duration"])
    frames = [min(round(t * meta["fps"]), round(meta["duration"] * meta["fps"]) - 1) for t in times]
    tag = f"crit{n}"; od = d / "out" / f"{fmt}_{tag}"
    if od.exists():
        shutil.rmtree(od)                                   # a new pass always re-renders (never reuse old frames)
    subprocess.run([node(), str(STUDIO_DIR / "core/web/render.mjs"), "--piece", str(d), "--fmt", fmt, "--scale", "0.5",
                    "--list", ",".join(map(str, frames)), "--no-encode", "--tag", tag, "--workers", "2"], check=True)
    subprocess.run([sys.executable, str(STUDIO_DIR / "core/piece/lab.py"), "sheet", str(od), "--every", "1"], check=True)
    sheets = sorted((od / "sheets").glob("*.png"))
    out = d / "critique" / f"pass{n}"; out.mkdir(parents=True, exist_ok=True)
    for i, s in enumerate(sheets):
        shutil.copy2(s, out / ("sheet.png" if i == 0 else f"sheet_{i + 1}.png"))
    return times, out / "sheet.png"


def main(a):
    d = Path(a.target)
    if not d.is_dir():
        sys.exit(f"{d}: no such episode/piece folder")
    st = _state(d); P = st["passes"]
    if a.score is not None:
        if not P or P[-1].get("score") is not None:
            sys.exit("no unscored pass: run `python -m studio critique <target>` first")
        corr = parse_corrections(getattr(a, "correction", []) or [])
        if corr:
            a.defect = [x["observed"] for x in corr] + [d for d in a.defect if d not in [x["observed"] for x in corr]]
        cur = P[-1]; cur["score"] = a.score; cur["defects"] = a.defect; cur["note"] = a.note
        if corr:
            cur["corrections"] = corr
        prev = {x.strip().lower() for p in P[:-1] for x in p.get("defects", [])}
        repeated = [x for x in a.defect[:2] if x.strip().lower() in prev]
        if a.score >= st["threshold"]:
            cur["decision"] = "ACCEPT"
        elif repeated:
            cur["decision"] = "STOP"; cur["why"] = f"circuit breaker: same defect again ({'; '.join(repeated)}) — the fix did not hold"
        elif cur["n"] >= st["max_passes"]:
            cur["decision"] = "STOP"; cur["why"] = f"{st['max_passes']} passes used"
        else:
            cur["decision"] = "FIX"; cur["fix"] = [fmt_corr(x) for x in corr[:2]] if corr else a.defect[:2]
        _save(d, st)
        _log(d, f"- score {a.score:g}/10 → **{cur['decision']}**" + (f" ({cur.get('why')})" if cur.get("why") else "")
             + ("".join(f"\n  - correction {i + 1}{' (fix)' if cur['decision'] == 'FIX' and i < 2 else ''}: {fmt_corr(x)}" for i, x in enumerate(corr)) if corr else
                "".join(f"\n  - defect {i + 1}{' (fix)' if cur['decision'] == 'FIX' and i < 2 else ''}: {x}" for i, x in enumerate(a.defect)))
             + (f"\n  - note: {a.note}" if a.note else "") + "\n")
        print(f"pass {cur['n']}: {a.score:g}/10 -> {cur['decision']}")
        if cur["decision"] == "FIX":
            print("fix ONLY these two, re-render the affected stills + a --range preview across the boundary, then run critique again:\n  1. "
                  + "\n  2. ".join(cur["fix"]))
        elif cur["decision"] == "STOP":
            print("stop iterating:", cur["why"], "— ship with the weak spots logged, or ask the user.")
        return 0
    if P and P[-1].get("score") is None:
        sys.exit(f"pass {P[-1]['n']} is not scored yet: look at {P[-1]['sheet']} and record --score/--defect")
    if P and P[-1]["decision"] in ("ACCEPT", "STOP"):
        print(f"critique finished: pass {P[-1]['n']} {P[-1]['decision']} ({P[-1]['score']:g}/10). Delete {d}/critique to start over.")
        return 0
    n = len(P) + 1
    is_ep = (d / "episode.json").exists()
    times, sheet = _render_episode(d, a.at, n) if is_ep else _render_piece(d, a.at, n, a.fmt)
    P.append({"n": n, "at": times, "sheet": str(sheet), "time": datetime.datetime.now().isoformat(timespec="seconds"),
              "score": None})
    _save(d, st)
    if n == 1:
        _log(d, f"# Critique log — {d.name}\nThreshold {st['threshold']}/10, max {st['max_passes']} passes, fix the top two defects per pass.\n")
    _log(d, f"## Pass {n} — {P[-1]['time']}\ncheckpoints {', '.join(f'{t:g}s' for t in times)} → `{sheet}`")
    print(PROMPT.format(sheet=sheet, at=", ".join(f"{t:g}" for t in times), target=d))
