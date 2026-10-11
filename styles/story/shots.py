"""Time the shot list to the narration.

shots.json (authoring form) lists shots in order; each shot's `line` must be the exact consecutive words of
script.txt it covers. This command fills start/end (cut at the middle of the pause between sentences),
speech_start/speech_end, file/clip names, and writes gen/PROMPTS.md for your image tool.
`--init` creates a skeleton with one shot per sentence from words.json.
"""
import json, re, sys

STYLE_DEFAULT = ("Cinematic, photorealistic, period-accurate film look, anamorphic lighting, shallow depth of field, "
                 "no text, no letters, no logos, no brand names, no identifiable real people, 16:9.")


def _sentences(words):
    out, cur = [], []
    for w in words:
        cur.append(w["word"])
        if w["word"][-1] in ".?!":
            out.append(" ".join(cur)); cur = []
    if cur:
        out.append(" ".join(cur))
    return out


def init(ep):
    words = ep.json("words.json")
    if ep.p("shots.json").exists():
        sys.exit("shots.json already exists (delete it to re-init)")
    if ep.style == "footage":
        shots = [{"id": i + 1, "line": s, "overlay": "", "query": "", "alt_queries": [], "require": [],
                  "orientation": "landscape", "source": "auto", "fallback_image": "", "prompt": "", "move": ""}
                 for i, s in enumerate(_sentences(words))]
        ep.save_json("shots.json", {"style_suffix": STYLE_DEFAULT, "shots": shots, "sound": {}})
        print(f"shots.json skeleton: {len(shots)} shots. Fill query (English stock keywords), alt_queries, overlay; "
              "fallback_image/prompt for scenes stock cannot show (past eras). Then `shots`, then `footage`.")
        return
    shots = [{"id": i + 1, "type": "video" if i == 0 else "image", "line": s, "overlay": "",
              "prompt": "", "motion_prompt": "", "move": ""} for i, s in enumerate(_sentences(words))]
    ep.save_json("shots.json", {"style_suffix": STYLE_DEFAULT, "shots": shots, "sound": {}})
    print(f"shots.json skeleton: {len(shots)} shots (one per sentence). Fill overlay/prompt, split/merge lines, then run `shots` again.")


def time_shots(ep):
    words = ep.json("words.json")
    data = ep.json("shots.json")
    S = data["shots"]
    suffix = data.get("style_suffix", STYLE_DEFAULT)
    total = ep.total()
    i, ranges = 0, []
    for s in S:
        toks = s["line"].split()
        got = [w["word"] for w in words[i:i + len(toks)]]
        if got != toks:
            sys.exit(f"shot {s.get('id')} line does not match narration words.\n  line : {toks}\n  words: {got}\n"
                     "(each shot line must be the exact next words of script.txt, punctuation included)")
        ranges.append((i, i + len(toks) - 1)); i += len(toks)
    if i != len(words):
        sys.exit(f"shots cover {i} of {len(words)} words; remaining: {' '.join(w['word'] for w in words[i:])}")
    for k, (s, (a, b)) in enumerate(zip(S, ranges)):
        ss, se = words[a]["start"], words[b]["end"]
        s["id"] = k + 1
        s["start"] = 0.0 if k == 0 else round((words[a - 1]["end"] + ss) / 2, 2)
        s["end"] = total if k == len(S) - 1 else round((se + words[b + 1]["start"]) / 2, 2)
        s["speech_start"], s["speech_end"], s["first_word"] = ss, se, a
        s.setdefault("type", "image"); s.setdefault("overlay", ""); s.setdefault("motion_prompt", "")
        if ep.style == "footage":          # file/clip/type are filled by `footage` (stock pick or AI fallback)
            continue
        s.setdefault("file", f"gen/{k + 1:02d}.jpg")
        if s["type"] == "video":
            s.setdefault("clip", re.sub(r"\.\w+$", ".mp4", s["file"]))
    data["duration"] = total
    ep.save_json("shots.json", data)
    L = ["# Image / video generation list",
         "16:9 stills -> the `file` path. Video shots: image-to-video (5s) from that still -> the `clip` path (optional; "
         "missing clips fall back to an eased push-in).",
         "Rules: no gore, no bodies, no identifiable real people, no text/letters, no logos/brands. "
         "Regenerate any image with text artifacts or the wrong era.", ""]
    if ep.style == "footage":
        L = ["# Stock search list (footage style)",
             "`footage` searches Pexels videos -> Pixabay videos -> photos per query, then uses fallback_image (AI still).",
             "Write AI stills only for shots marked source=ai or that have no stock match.", ""]
        for s in S:
            L.append(f"## shot {s['id']}  {s['start']}-{s['end']}s  \"{s['line']}\"\nQUERY: {s.get('query') or '(TODO)'}"
                     f"  ALT: {s.get('alt_queries') or []}  SOURCE: {s.get('source', 'auto')}  FALLBACK: {s.get('fallback_image') or '-'}")
            if s.get("prompt"):
                L.append(f"AI PROMPT (fallback): {s['prompt']}")
            L.append("")
        S_iter = []
    else:
        S_iter = S
    for s in S_iter:
        p = s.get("prompt", "").strip()
        if p and suffix and suffix not in p:
            p = p.rstrip(". ") + ". " + suffix
        L.append(f"## {s['file']}  [{s['type']}]  {s['start']}-{s['end']}s  \"{s['line']}\"\nPROMPT: {p or '(TODO)'}")
        if s["type"] == "video":
            L.append(f"MOTION -> {s.get('clip')}: {s.get('motion_prompt') or '(TODO)'}")
        L.append("")
    ep.p("gen").mkdir(exist_ok=True)
    ep.p("gen", "PROMPTS.md").write_text("\n".join(L), encoding="utf-8")
    for s in S:
        d = s["end"] - s["start"]
        warn = "  <- long, consider splitting" if d > 5.5 else ""
        print(f"{s['id']:2d} {s.get('type', ''):5s} {s['start']:6.2f}-{s['end']:6.2f} ({d:4.1f}s) {s.get('overlay', '')}{warn}")
    print(f"total {total}s, {len(S)} shots -> gen/PROMPTS.md")
