"""Anti-slideshow check for canvas styles (motion / whiteboard / scrapbook / capture): core/rules/no-slideshow.md.

A cheap static scan of scenes.js (no rendering). For every scene it looks for
  technique  a named technique: a MS.K component (`kind: 'formSubmit'`), a `tech: '...'` tag, a technique helper
             call in draw() (drawPoly, kinetic, typewriter, scramble, counter, stamp, ping, arrow, particleText,
             sweepBar, roughen, sim, K.*, WB.*, SB.*), a local helper called with `lt`, or capture highlight `marks`;
  event      something that happens on screen inside the scene: draw() uses `lt` / `S.p` / `S.t` (time-driven),
             a component (each has an entrance + impact), or a capture mark with `at`;
  text-only  draw() only writes text (txt / kinetic / typewriter / scramble / counter / stamp, no shapes/components).
Flags: no technique · no event (static page: the only motion would be the transition) · more than 1 text-only scene
in a row. Warn by default; `--strict` (preview / qa / scenecheck) makes it an error. Add `tech: 'MV-016 draw-on'`
to a hand-written scene to name what it does when the scan cannot see it."""
import re, sys
from pathlib import Path

HELPERS = ("drawPoly", "kinetic", "typewriter", "scramble", "counter", "stamp", "ping", "arrow", "particleText",
           "sweepBar", "roughen", "sim", "morph", "springAt")
TEXT_ONLY = {"txt", "kinetic", "typewriter", "scramble", "counter", "stamp", "fillText", "comma", "f"}
NOT_TECH = {"if", "for", "while", "switch", "return", "function", "draw", "prog", "lerp", "clamp", "txt", "f", "max", "min",
            "save", "restore", "fillText", "measureText", "rect", "comma", "rnd", "translate", "rotate", "scale", "beginPath",
            "fill", "stroke", "moveTo", "lineTo", "Math", "push", "map", "forEach", "at", "sent", "w", "arcPts", "hand"}
SHAPES = re.compile(r"\b(drawPoly|sweepBar|arrow|ping|particleText|roughen|sim|fillRect|strokeRect|roundRect|arc|drawImage|ellipse|bezierCurveTo)\s*\(|"
                    r"\b(K|WB|SB|CAP)\.\w+\s*\(")


def _block(s, i):
    """s[i] == '{' or '[' -> index after the matching close (skips strings, template literals and // comments)"""
    o = s[i]; c = "}" if o == "{" else "]"; d = 0; j = i
    while j < len(s):
        ch = s[j]
        if ch in "'\"`":
            q = ch; j += 1
            while j < len(s) and s[j] != q:
                j += 2 if s[j] == "\\" else 1
        elif s.startswith("//", j):
            j = s.find("\n", j)
            if j < 0:
                return len(s)
        elif ch in "{[":
            d += 1
        elif ch in "}]":
            d -= 1
            if d == 0:
                return j + 1
        j += 1
    return len(s)


def _objects_in_array(s, i):
    """top-level {...} objects inside the array that starts at s[i] == '['"""
    end = _block(s, i); j = i + 1; out = []
    while j < end:
        if s[j] == "{":
            k = _block(s, j); out.append(s[j:k]); j = k
        elif s[j] in "'\"`":
            j = _block_str(s, j)
        else:
            j += 1
    return out


def _block_str(s, j):
    q = s[j]; j += 1
    while j < len(s) and s[j] != q:
        j += 2 if s[j] == "\\" else 1
    return j + 1


def scenes(src):
    """-> list of (kind, object text). kind: plan | draw | capture"""
    out, seen = [], set()
    m = re.search(r"CAP\.scenes\(\s*M\s*,\s*\[", src)
    if m:
        for o in _objects_in_array(src, m.end() - 1):
            out.append(("capture", o))
        return out
    for m in re.finditer(r"\{\s*id\s*:", src):
        i = m.start()
        if any(a <= i < b for a, b in seen):
            continue
        k = _block(src, i); seen.add((i, k))
        o = src[i:k]
        out.append(("plan" if re.search(r"\bkind\s*:", o) and not re.search(r"\bdraw\s*\(", o.split("kind", 1)[0]) else "draw", o))
    return out


def _body(o):
    m = re.search(r"\bdraw\s*\(([^)]*)\)\s*\{", o) or re.search(r"\bkind\s*:\s*\(([^)]*)\)\s*=>\s*\{", o)
    if not m:
        return None, []
    k = _block(o, m.end() - 1)
    return o[m.end():k - 1], [x.strip() for x in m.group(1).split(",")]


def analyze(src):
    rows = []
    for kind, o in scenes(src):
        sid = (re.search(r"\bid\s*:\s*([\w'\"-]+)", o) or [None, "?"])[1]
        label = (re.search(r"\blabel\s*:\s*(['\"`])(.*?)\1", o) or [None, None, ""])[2]
        tr = (re.search(r"\btr\s*:\s*['\"](\w+)", o) or [None, "cut"])[1]
        tag = (re.search(r"\btech\s*:\s*(['\"`])(.*?)\1", o) or [None, None, None])[2]
        tech, event, text_only = [], False, False
        if tag:
            tech.append(tag)
        if kind == "capture":
            sid = sid if sid != "?" else str(len(rows) + 1)
            marks = re.findall(r"\bat\s*:", o)
            if marks:
                tech.append(f"capture highlight x{len(marks)}"); event = True
            if re.search(r"\bfan\s*:", o):
                tech.append("capture fan"); event = True
            label = label or (re.search(r"\bkr\s*:\s*(['\"`])(.*?)\1", o) or [None, None, ""])[2]
        else:
            km = re.search(r"\bkind\s*:\s*(\[[^\]]*\]|['\"]\w+['\"])", o)
            if km:
                comps = re.findall(r"['\"](\w+)['\"]", km.group(1))
                tech += [f"K.{c}" for c in comps]; event = True
            body, params = _body(o)
            if body is not None:
                lt = params[1] if len(params) > 1 else "lt"
                calls = set(re.findall(r"(?<![\w.])(\w+)\s*\(", body))
                ns = set(re.findall(r"\b((?:K|WB|SB|M|MS)\.\w+)\s*\(", body))
                found = [h for h in HELPERS if h in calls] + sorted(x for x in ns if not x.endswith((".hand", ".prog", ".lerp", ".clamp", ".txt", ".f", ".comma", ".polyLen", ".rnd", ".rect", ".arcPts", ".at", ".w")))
                timed = bool(re.search(r"\b%s\b" % re.escape(lt), body)) or bool(re.search(r"\b[sS]\.(p|t)\b", body))
                local = sorted(c for c in calls if c not in NOT_TECH and c not in HELPERS and c not in TEXT_ONLY
                               and re.search(r"\b%s\s*\([^)]*(\b%s\b|\b[sS]\.[tp]\b)" % (c, re.escape(lt)), body))
                tech += found + [f"custom:{c}" for c in local]
                event = event or timed
                text_only = not km and not SHAPES.search(body) and not local and bool(calls & TEXT_ONLY)
        rows.append({"id": sid, "label": label, "tr": tr, "tech": tech, "event": event, "text_only": text_only})
    return rows


def check(path, strict=False, log=print):
    """path = episode dir or scenes.js. Returns True when nothing is flagged (or not strict)."""
    p = Path(path)
    if p.is_dir():
        p = p / "scenes.js"
    if not p.exists():
        return True
    rows = analyze(p.read_text(encoding="utf-8"))
    flags, run = [], 0
    for r in rows:
        why = []
        if not r["tech"]:
            why.append("no named technique (use a MS.K component or add tech: '...')")
        if not r["event"]:
            why.append(f"no on-screen event: a static page whose only motion is the '{r['tr']}' transition")
        run = run + 1 if r["text_only"] else 0
        if run > 1:
            why.append(f"{run} text-only scenes in a row (max 1)")
        if why:
            flags.append((r, why))
    log(f"[scenes] {p}: {len(rows)} scenes, {len(flags)} flagged (core/rules/no-slideshow.md)")
    for r, why in flags:
        log(f"  [{'!!' if strict else 'i '}] scene {r['id']} {r['label']!r}: " + "; ".join(why))
    if not flags and rows:
        log("  every scene has a technique + an on-screen event")
    return not (flags and strict)


def main(argv=None):
    import argparse
    ap = argparse.ArgumentParser(prog="studio scenecheck"); ap.add_argument("target", nargs="+"); ap.add_argument("--strict", action="store_true")
    ap.add_argument("-v", "--verbose", action="store_true", help="print every scene's techniques")
    a = ap.parse_args(argv); ok = True
    for t in a.target:
        ok &= check(t, a.strict)
        if a.verbose:
            p = Path(t) / "scenes.js" if Path(t).is_dir() else Path(t)
            for r in analyze(p.read_text(encoding="utf-8")):
                print(f"    {r['id']:>3} {r['tr']:<5} event={'y' if r['event'] else 'n'} text_only={'y' if r['text_only'] else 'n'}  {', '.join(r['tech'])}")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
